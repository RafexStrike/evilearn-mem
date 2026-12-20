import { randomUUID } from 'node:crypto';
import { predictBeliefBeforeEvidence, updateMasteryBelief, updateMisconceptionBelief } from '../core/bayes.js';
import { normalizedConfidence } from '../core/math.js';
import { hashedEmbedding, makeEpisodeText } from '../core/text.js';
import { addInteractionToEpisode } from './episode-builder.js';

function normalizeConcepts(input) {
  const byId = new Map();
  for (const c of input.concepts ?? []) {
    if (typeof c === 'string') byId.set(c, { id: c, name: c });
    else if (c?.id) byId.set(String(c.id), { id: String(c.id), name: String(c.name ?? c.id), description: c.description ?? '' });
  }
  for (const id of input.conceptIds ?? []) if (id) byId.set(String(id), byId.get(String(id)) ?? { id: String(id), name: String(id) });
  return [...byId.values()];
}

function upsertConcept(state, concept, now) {
  const existing = state.concepts.find(c => c.id === concept.id);
  if (existing) {
    if (concept.name) existing.name = concept.name;
    if (concept.description) existing.description = concept.description;
    existing.updatedAt = now;
    return existing;
  }
  const created = { id: concept.id, name: concept.name ?? concept.id, description: concept.description ?? '', createdAt: now, updatedAt: now };
  state.concepts.push(created);
  return created;
}

export class MemoryService {
  constructor({ store, config, gemini }) {
    this.store = store;
    this.config = config;
    this.gemini = gemini;
  }

  async registerConcept(concept) {
    if (!concept?.id || !concept?.name) throw new Error('Curriculum node requires id and name.');
    const validTypes = new Set(['concept', 'skill', 'exercise', 'misconception', 'strategy', 'intervention']);
    const type = concept.type ?? 'concept';
    if (!validTypes.has(type)) throw new Error(`Unsupported curriculum node type: ${type}`);
    const now = new Date().toISOString();
    return this.store.transact(state => upsertConcept(state, { ...concept, type, id: String(concept.id) }, now));
  }

  async registerConceptEdge(edge) {
    if (!edge?.source || !edge?.target || !edge?.type) throw new Error('Edge requires source, target and type.');
    const valid = new Set(['prerequisite_of', 'part_of', 'related_to', 'tests', 'corrected_by', 'uses_strategy']);
    if (!valid.has(edge.type)) throw new Error(`Unsupported curriculum edge type: ${edge.type}`);
    const now = new Date().toISOString();
    return this.store.transact(state => {
      if (!state.concepts.some(c => c.id === edge.source) || !state.concepts.some(c => c.id === edge.target)) {
        throw new Error('Both edge endpoints must be registered concepts.');
      }
      const existing = state.conceptEdges.find(e => e.source === edge.source && e.target === edge.target && e.type === edge.type);
      if (existing) {
        Object.assign(existing, { weight: Number(edge.weight ?? existing.weight ?? 1), bidirectional: Boolean(edge.bidirectional), updatedAt: now });
        return existing;
      }
      const created = { id: randomUUID(), source: edge.source, target: edge.target, type: edge.type, weight: Number(edge.weight ?? 1), bidirectional: Boolean(edge.bidirectional), provenance: edge.provenance ?? 'curriculum', createdAt: now, updatedAt: now };
      state.conceptEdges.push(created);
      return created;
    });
  }

  async ingestInteraction(input) {
    if (!input?.learnerId) throw new Error('learnerId is required.');
    if (typeof input.correct !== 'boolean') throw new Error('correct must be a boolean.');
    const timestamp = input.timestamp ?? new Date().toISOString();
    if (!Number.isFinite(new Date(timestamp).getTime())) throw new Error('timestamp must be a valid ISO date.');
    const concepts = normalizeConcepts(input);
    if (!concepts.length) throw new Error('Provide at least one conceptId or concept.');

    let aiAnalysis = null;
    try { aiAnalysis = await this.gemini.analyzeInteraction({ ...input, concepts }); }
    catch (error) { aiAnalysis = { warning: `Gemini extraction skipped: ${error.message}` }; }

    const eventId = randomUUID();
    const candidates = [ ...(input.misconceptionCandidates ?? []), ...(aiAnalysis?.misconceptionCandidates ?? []) ];
    const normalizedCandidates = candidates.filter(c => c?.misconceptionId || c?.id).map(c => ({
      misconceptionId: String(c.misconceptionId ?? c.id),
      conceptId: c.conceptId ?? concepts[0].id,
      label: c.label ?? c.misconceptionId ?? c.id,
      evidence: c.evidence ?? input.explanation ?? input.answerText ?? 'Structured observation',
      strength: Number(c.strength ?? 0.3),
      supportsHypothesis: c.supportsHypothesis !== false
    }));

    const event = {
      id: eventId,
      learnerId: String(input.learnerId),
      timestamp,
      sessionId: input.sessionId ?? null,
      taskId: input.taskId ?? input.itemId ?? null,
      taskTitle: input.taskTitle ?? null,
      itemId: input.itemId ?? null,
      conceptIds: concepts.map(c => c.id),
      concepts,
      question: input.question ?? null,
      answerText: input.answerText ?? null,
      expectedAnswer: input.expectedAnswer ?? null,
      explanation: input.explanation ?? null,
      feedback: input.feedback ?? null,
      correct: input.correct,
      latencyMs: Number.isFinite(Number(input.latencyMs)) ? Number(input.latencyMs) : null,
      hintCount: Math.max(0, Number(input.hintCount ?? 0)),
      attemptNo: Math.max(1, Number(input.attemptNo ?? 1)),
      evidenceQuality: Number(input.evidenceQuality ?? (Number(input.hintCount ?? 0) > 0 ? 0.65 : 1)),
      confidenceSelfReport: Number.isFinite(Number(input.confidenceSelfReport)) ? Number(input.confidenceSelfReport) : null,
      source: input.source ?? 'quiz',
      misconceptionIds: normalizedCandidates.map(c => c.misconceptionId),
      aiSummary: aiAnalysis?.summary ?? null,
      aiStrategy: aiAnalysis?.strategy ?? null,
      metadata: input.metadata ?? {}
    };

    const result = await this.store.transact(state => {
      for (const concept of concepts) upsertConcept(state, concept, timestamp);
      state.events.push(event); // Immutable observation: subsequent code never edits this record.

      const updatedBeliefs = [];
      for (const conceptId of event.conceptIds) {
        const idx = state.beliefs.findIndex(b => b.learnerId === event.learnerId && b.conceptId === conceptId);
        const existing = idx >= 0 ? state.beliefs[idx] : null;
        const updated = updateMasteryBelief(existing, {
          learnerId: event.learnerId,
          conceptId,
          correct: event.correct,
          hintCount: event.hintCount,
          evidenceQuality: event.evidenceQuality,
          timestamp,
          itemId: event.itemId,
          source: event.source
        }, { halfLifeDays: this.config.beliefHalfLifeDays });
        if (idx >= 0) state.beliefs[idx] = updated;
        else state.beliefs.push(updated);
        updatedBeliefs.push(updated);
      }

      for (const candidate of normalizedCandidates) {
        const idx = state.misconceptions.findIndex(m => m.learnerId === event.learnerId && m.misconceptionId === candidate.misconceptionId);
        const existing = idx >= 0 ? state.misconceptions[idx] : null;
        const updated = updateMisconceptionBelief(existing, { ...candidate, learnerId: event.learnerId, eventId, timestamp });
        if (idx >= 0) state.misconceptions[idx] = updated;
        else state.misconceptions.push(updated);
      }

      const episode = addInteractionToEpisode(state, event, this.config, event.aiSummary, event.aiStrategy);
      episode.misconceptionIds = [...new Set([...(episode.misconceptionIds ?? []), ...event.misconceptionIds])];
      episode.importance = Math.max(episode.instructionalImportance ?? 0.5, event.correct === false ? 0.7 : 0.5);
      return { event, episode, beliefs: updatedBeliefs };
    });

    // Embedding calls happen outside the database transaction so a slow network request cannot block writes.
    if (this.config.useGeminiEmbeddings && this.gemini.enabled) {
      try {
        const vector = await this.gemini.embed(result.episode.text || makeEpisodeText(result.episode, [event]), 'RETRIEVAL_DOCUMENT');
        if (vector) await this.store.transact(state => {
          const episode = state.episodes.find(e => e.id === result.episode.id);
          if (episode) episode.embedding = vector;
        });
      } catch (error) {
        result.embeddingWarning = `Gemini embedding failed; local feature-hash vector retained: ${error.message}`;
      }
    }

    return result;
  }

  getLearnerState(learnerId) {
    const state = this.store.read();
    const now = new Date().toISOString();
    const beliefs = state.beliefs.filter(b => b.learnerId === learnerId).map(b => {
      const predicted = predictBeliefBeforeEvidence(b, now, this.config.beliefHalfLifeDays);
      return { ...b, masteryProbability: predicted, confidence: normalizedConfidence(predicted), uncertainty: 1 - normalizedConfidence(predicted), predictedAsOf: now };
    });
    const misconceptions = state.misconceptions.filter(m => m.learnerId === learnerId && m.status !== 'rejected');
    const episodes = state.episodes.filter(e => e.learnerId === learnerId && e.status !== 'deleted');
    return { learnerId, beliefs, misconceptions, episodeCount: episodes.length, eventCount: state.events.filter(e => e.learnerId === learnerId).length };
  }

  async deleteLearnerData(learnerId) {
    return this.store.transact(state => {
      const owns = item => item.learnerId === learnerId;
      const eventIds = new Set(state.events.filter(owns).map(e => e.id));
      const episodeIds = new Set(state.episodes.filter(owns).map(e => e.id));
      state.events = state.events.filter(e => !owns(e));
      state.episodes = state.episodes.filter(e => !owns(e));
      state.beliefs = state.beliefs.filter(b => !owns(b));
      state.misconceptions = state.misconceptions.filter(m => !owns(m));
      state.interventions = state.interventions.filter(i => !owns(i));
      state.interventionOutcomes = state.interventionOutcomes.filter(o => !owns(o));
      // The global bandit may encode this learner's outcomes. Reset it to avoid retaining derived personal data.
      state.policyBandit = null;
      // Remove links to deleted episodes and learner-specific edges.
      for (const episode of state.episodes) {
        episode.eventIds = episode.eventIds.filter(id => !eventIds.has(id));
        if (episode.previousEpisodeId && episodeIds.has(episode.previousEpisodeId)) delete episode.previousEpisodeId;
      }
      return { learnerId, deletedEvents: eventIds.size, deletedEpisodes: episodeIds.size };
    });
  }
}
