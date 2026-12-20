import { randomUUID } from 'node:crypto';
import { buildLearnerGraph, personalizedPageRank } from '../core/graph.js';
import { clamp, cosineSimilarity, daysBetween, exponentialRetention, minMaxNormalize } from '../core/math.js';
import { bm25Scores, denseScores, hashedEmbedding, tokenEstimate } from '../core/text.js';

function overlapRatio(a = [], b = []) {
  if (!a.length || !b.length) return 0;
  const set = new Set(a);
  return b.filter(x => set.has(x)).length / Math.max(1, new Set([...a, ...b]).size);
}

function selectMmr(candidates, limit, lambda) {
  const selected = [];
  const remaining = [...candidates];
  while (remaining.length && selected.length < limit) {
    let bestIndex = 0, bestScore = -Infinity;
    for (let i = 0; i < remaining.length; i++) {
      const candidate = remaining[i];
      const redundancy = selected.length
        ? Math.max(...selected.map(s => Math.max(0, cosineSimilarity(candidate.embedding ?? [], s.embedding ?? []))))
        : 0;
      const mmr = lambda * candidate.score - (1 - lambda) * redundancy;
      if (mmr > bestScore) { bestScore = mmr; bestIndex = i; }
    }
    selected.push({ ...remaining.splice(bestIndex, 1)[0], mmrScore: bestScore });
  }
  return selected;
}

export class RetrievalService {
  constructor({ store, config, gemini }) {
    this.store = store;
    this.config = config;
    this.gemini = gemini;
  }

  async retrieve(input) {
    if (!input?.learnerId) throw new Error('learnerId is required.');
    const now = input.timestamp ?? new Date().toISOString();
    const state = this.store.read();
    const learnerEpisodes = state.episodes.filter(e =>
      e.learnerId === input.learnerId && e.status === 'active' && e.id !== input.excludeEpisodeId && new Date(e.updatedAt).getTime() <= new Date(now).getTime()
    );
    if (!learnerEpisodes.length) return { learnerId: input.learnerId, query: input.query ?? '', results: [], signals: { bm25: 0, dense: 0, graph: 0 }, tokenCount: 0 };

    const conceptIds = [...new Set([...(input.conceptIds ?? []), ...(input.conceptId ? [input.conceptId] : [])])];
    const activeMisconceptions = state.misconceptions.filter(m => m.learnerId === input.learnerId && m.status !== 'rejected' && m.probability >= 0.35);
    const queryText = [input.query ?? '', ...conceptIds.map(id => state.concepts.find(c => c.id === id)?.name ?? id), ...activeMisconceptions.map(m => m.label)].filter(Boolean).join(' ');

    let queryEmbedding = hashedEmbedding(queryText);
    if (this.config.useGeminiEmbeddings && this.gemini.enabled) {
      try { queryEmbedding = await this.gemini.embed(queryText, 'RETRIEVAL_QUERY') ?? queryEmbedding; }
      catch { /* deterministic fallback */ }
    }

    const docs = learnerEpisodes.map(e => ({ id: e.id, text: e.text ?? e.summary ?? '', embedding: e.embedding ?? [] }));
    const lexical = bm25Scores(queryText, docs);
    const dense = denseScores(queryEmbedding, docs);
    const graph = buildLearnerGraph(state, input.learnerId, now, this.config.retrievalHalfLifeDays);
    const seeds = {};
    for (const id of conceptIds) seeds[`concept:${id}`] = 1;
    for (const misconception of activeMisconceptions) if (misconception.conceptId) seeds[`concept:${misconception.conceptId}`] = Math.max(seeds[`concept:${misconception.conceptId}`] ?? 0, misconception.probability);
    const ppr = personalizedPageRank({
      ...graph,
      seeds,
      damping: this.config.pprDamping,
      iterations: this.config.pprIterations,
      tolerance: this.config.pprTolerance
    });

    const lexicalNorm = minMaxNormalize(lexical.map(x => x.score));
    const denseNorm = minMaxNormalize(dense.map(x => x.score));
    const graphRaw = learnerEpisodes.map(e => ppr.get(`episode:${e.id}`) ?? 0);
    const graphNorm = minMaxNormalize(graphRaw);
    const featureRows = learnerEpisodes.map((episode, i) => {
      const episodeEvents = state.events.filter(ev => episode.eventIds.includes(ev.id));
      const episodeConceptOverlap = overlapRatio(conceptIds, episode.conceptIds ?? []);
      const episodeMisconceptionIds = new Set(episode.misconceptionIds ?? episodeEvents.flatMap(ev => ev.misconceptionIds ?? []));
      const mismatch = activeMisconceptions.some(m => episodeMisconceptionIds.has(m.misconceptionId)) ? 1 : 0;
      const age = daysBetween(episode.updatedAt, now);
      const recency = exponentialRetention(age, this.config.retrievalHalfLifeDays);
      const provenance = episode.eventIds.length > 0 && episodeEvents.length === episode.eventIds.length ? 1 : 0.5;
      const features = {
        lexical: lexicalNorm[i],
        dense: denseNorm[i],
        graph: graphNorm[i],
        concept: episodeConceptOverlap,
        misconception: mismatch,
        recency,
        provenance
      };
      const score = 0.18 * features.lexical + 0.22 * features.dense + 0.24 * features.graph +
        0.16 * features.concept + 0.12 * features.misconception + 0.06 * features.recency + 0.02 * features.provenance;
      return { ...episode, features, score, embedding: episode.embedding?.length ? episode.embedding : hashedEmbedding(episode.text ?? '') };
    });
    featureRows.sort((a, b) => b.score - a.score);
    const candidateLimit = Math.max(this.config.retrievalTopK, input.candidateLimit ?? this.config.retrievalCandidates);
    const candidates = featureRows.slice(0, candidateLimit);
    const selected = selectMmr(candidates, input.topK ?? this.config.retrievalTopK, input.mmrLambda ?? this.config.mmrLambda);

    const tokenBudget = input.tokenBudget ?? this.config.retrievalTokenBudget;
    let tokenCount = 0;
    const packed = [];
    for (const item of selected) {
      const events = state.events.filter(ev => item.eventIds.includes(ev.id));
      const evidence = {
        episodeId: item.id,
        learnerId: item.learnerId,
        summary: item.summary || item.text?.slice(0, 600) || 'No summary available.',
        text: item.text ?? '',
        conceptIds: item.conceptIds,
        misconceptionIds: item.misconceptionIds ?? [],
        eventIds: item.eventIds,
        timestamps: { start: item.createdAt, end: item.updatedAt },
        events: events.map(ev => ({ id: ev.id, timestamp: ev.timestamp, correct: ev.correct, itemId: ev.itemId, question: ev.question, answerText: ev.answerText, explanation: ev.explanation, source: ev.source })),
        scores: { combined: item.score, mmr: item.mmrScore, ...item.features }
      };
      const cost = tokenEstimate(JSON.stringify(evidence));
      if (tokenCount + cost > tokenBudget && packed.length > 0) continue;
      if (cost > tokenBudget && packed.length === 0) {
        evidence.text = evidence.text.slice(0, Math.max(100, Math.floor(tokenBudget * 3.2)));
        evidence.summary = evidence.summary.slice(0, 300);
      }
      tokenCount += Math.min(cost, tokenBudget);
      packed.push(evidence);
      if (tokenCount >= tokenBudget) break;
    }

    if (packed.length) {
      const ids = new Set(packed.map(x => x.episodeId));
      await this.store.transact(draft => {
        for (const episode of draft.episodes) if (ids.has(episode.id)) episode.retrievalCount = (episode.retrievalCount ?? 0) + 1;
      });
    }
    return {
      learnerId: input.learnerId,
      query: queryText,
      targetConceptIds: conceptIds,
      results: packed,
      tokenCount,
      candidateCount: candidates.length,
      retrievalMode: this.config.useGeminiEmbeddings && this.gemini.enabled ? 'gemini-embedding-2 + BM25 + PPR' : 'local-feature-hash + BM25 + PPR',
      signals: { lexicalCandidates: lexical.filter(x => x.score > 0).length, denseCandidates: dense.length, graphSeeds: Object.keys(seeds).length }
    };
  }
}
