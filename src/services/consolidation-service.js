import { randomUUID } from 'node:crypto';
import { daysBetween, exponentialRetention, clamp } from '../core/math.js';

function lexicalSet(text = '') {
  return new Set(String(text).toLowerCase().split(/[^\p{L}\p{N}_+#.-]+/u).filter(Boolean));
}
function redundancyScore(episode, others) {
  if (!others.length) return 0;
  const a = lexicalSet(episode.text ?? episode.summary ?? '');
  if (!a.size) return 0;
  let best = 0;
  for (const other of others) {
    const b = lexicalSet(other.text ?? other.summary ?? '');
    if (!b.size) continue;
    let intersection = 0;
    for (const token of a) if (b.has(token)) intersection++;
    const union = a.size + b.size - intersection;
    best = Math.max(best, union ? intersection / union : 0);
  }
  return best;
}

export class ConsolidationService {
  constructor({ store, config }) { this.store = store; this.config = config; }

  async run(input = {}) {
    const now = input.timestamp ?? new Date().toISOString();
    return this.store.transact(state => {
      const learnerFilter = input.learnerId ? e => e.learnerId === input.learnerId : () => true;
      const candidates = state.episodes.filter(e => learnerFilter(e) && e.status !== 'deleted');
      const archived = [], retained = [];
      for (const episode of candidates) {
        const ageDays = daysBetween(episode.updatedAt, now);
        const retrievalUtility = Math.log1p(episode.retrievalCount ?? 0) / 5;
        const importance = clamp(episode.instructionalImportance ?? episode.importance ?? 0.5);
        const novelty = clamp(episode.novelty ?? 0.5);
        const transfer = clamp(episode.transferEvidence ?? 0);
        const others = candidates.filter(other => other.learnerId === episode.learnerId && other.id !== episode.id && other.status === 'active');
        const redundancy = redundancyScore(episode, others);
        const ageRetention = exponentialRetention(ageDays, this.config.retrievalHalfLifeDays);
        const utility = clamp(0.30 * retrievalUtility + 0.25 * importance + 0.20 * novelty + 0.25 * transfer - 0.25 * redundancy);
        episode.consolidation = { utility, redundancy, ageRetention, lastEvaluatedAt: now };
        episode.redundancy = redundancy;
        // Archiving removes an episode from active retrieval, but never destroys its source events.
        if (utility < this.config.consolidationArchiveThreshold && ageDays > 30 && ageRetention < 0.8) {
          episode.status = 'archived';
          archived.push(episode.id);
        } else {
          if (episode.status === 'archived' && utility >= this.config.consolidationArchiveThreshold * 1.5) episode.status = 'active';
          retained.push(episode.id);
        }
      }

      // Recompute concept summaries from event-grounded learner evidence.
      const summaryUpdates = [];
      for (const belief of state.beliefs.filter(b => !input.learnerId || b.learnerId === input.learnerId)) {
        const concept = state.concepts.find(c => c.id === belief.conceptId);
        const events = state.events.filter(e => e.learnerId === belief.learnerId && e.conceptIds.includes(belief.conceptId));
        belief.summary = {
          conceptName: concept?.name ?? belief.conceptId,
          observedEvents: events.length,
          correct: events.filter(e => e.correct).length,
          incorrect: events.filter(e => !e.correct).length,
          lastObservedAt: events.map(e => e.timestamp).sort().at(-1) ?? null,
          masteryProbability: belief.masteryProbability,
          confidence: belief.confidence
        };
        summaryUpdates.push({ learnerId: belief.learnerId, conceptId: belief.conceptId });
      }

      const run = {
        id: randomUUID(), timestamp: now, learnerId: input.learnerId ?? null,
        evaluatedEpisodes: candidates.length, archivedEpisodeIds: archived,
        retainedEpisodeIds: retained, beliefSummariesUpdated: summaryUpdates.length
      };
      state.consolidationRuns.push(run);
      return run;
    });
  }
}
