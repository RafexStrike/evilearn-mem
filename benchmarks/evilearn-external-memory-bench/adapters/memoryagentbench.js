import { makeEpisode, makeQuery, stableId } from '../lib/normalize.js';

// Explicit adapter contract for a normalized JSON/JSONL export. Native MemoryAgentBench
// task files differ by task; map them into this documented shape before conversion.
// { learner_id?, memories:[{id?,text,timestamp?,session_id?}], queries:[{id?,question, relevant_memory_ids, category?, timestamp?}] }
export function convertMemoryAgentBench(rows) {
  const episodes = [], queries = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const learnerId = String(row.learner_id ?? row.user_id ?? `mab-${i}`);
    const idMap = new Map();
    for (let j = 0; j < (row.memories ?? row.episodes ?? []).length; j++) {
      const m = (row.memories ?? row.episodes)[j];
      const id = String(m.id ?? stableId('mab', learnerId, j));
      episodes.push(makeEpisode({ learnerId, id, text: m.text ?? m.content ?? m.memory, timestamp: m.timestamp ?? m.created_at, sessionId: m.session_id, source: 'MemoryAgentBench', metadata: m.metadata ?? {} }));
      idMap.set(id, id);
    }
    for (let j = 0; j < (row.queries ?? []).length; j++) {
      const q = row.queries[j];
      const relevant = (q.relevant_memory_ids ?? q.relevant_episode_ids ?? q.evidence_ids ?? []).map(String).filter(id => idMap.has(id));
      if (!relevant.length) continue;
      queries.push(makeQuery({ id: q.id ?? stableId('mab-q', learnerId, j), learnerId, text: q.question ?? q.query, relevantIds: relevant, timestamp: q.timestamp, category: q.category ?? q.task_type, answer: q.answer, metadata: q.metadata ?? {} }));
    }
  }
  return { benchmark: 'MemoryAgentBench (normalized adapter input)', episodes, queries, conversionNotes: ['Native task-specific MemoryAgentBench files are not assumed to share one schema.', 'Convert the selected task into the normalized input contract in schemas/memoryagentbench-input.schema.json first.', 'This adapter evaluates retrieval evidence IDs, not the original benchmark answer-generation score.'] };
}
