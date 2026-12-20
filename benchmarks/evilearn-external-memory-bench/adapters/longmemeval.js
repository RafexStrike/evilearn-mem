import { makeEpisode, makeQuery, stableId } from '../lib/normalize.js';

// Handles LongMemEval question objects with question_id, question, answer, question_type,
// haystack_sessions (session lists), and answer_session_ids (official evidence labels).
export function convertLongMemEval(rows) {
  const episodes = [], queries = [];
  for (let i = 0; i < rows.length; i++) {
    const row = rows[i];
    const learnerId = `longmemeval-${row.question_id ?? i}`;
    const sessions = row.haystack_sessions ?? row.sessions ?? [];
    const sessionIdToEpisodes = new Map();
    for (let si = 0; si < sessions.length; si++) {
      const session = sessions[si];
      const sid = String(session.session_id ?? session.id ?? `session-${si}`);
      const turns = Array.isArray(session) ? session : (session.dialogue ?? session.turns ?? session.messages ?? []);
      for (let ti = 0; ti < turns.length; ti++) {
        const turn = turns[ti];
        const text = typeof turn === 'string' ? turn : `${turn.role ?? turn.speaker ?? 'speaker'}: ${turn.content ?? turn.text ?? ''}`;
        const id = stableId('lme', learnerId, sid, ti);
        episodes.push(makeEpisode({ learnerId, id, text, timestamp: turn.timestamp ?? session.date ?? session.timestamp ?? `2020-01-${String(Math.min(28, si+1)).padStart(2,'0')}T00:00:00Z`, sessionId: sid, source: 'LongMemEval', metadata: { session_id: sid, turn_index: ti } }));
        if (!sessionIdToEpisodes.has(sid)) sessionIdToEpisodes.set(sid, []);
        sessionIdToEpisodes.get(sid).push(id);
      }
    }
    const evidenceSessions = row.answer_session_ids ?? row.evidence_session_ids ?? row.relevant_session_ids ?? [];
    const relevant = evidenceSessions.flatMap(sid => sessionIdToEpisodes.get(String(sid)) ?? []);
    if (!relevant.length) continue;
    queries.push(makeQuery({ id: row.question_id ?? stableId('lme-q', i), learnerId, text: row.question, relevantIds: relevant, timestamp: '2026-12-31T23:59:59Z', category: row.question_type ?? 'longmemeval', answer: row.answer, metadata: { evidence_session_ids: evidenceSessions, question_type: row.question_type, question_date: row.question_date } }));
  }
  return { benchmark: 'LongMemEval', episodes, queries, conversionNotes: ['Each question is treated as a separate learner corpus to preserve its provided haystack.', 'Evidence session IDs label all turns in those sessions as relevant; this is session-level evidence retrieval, not exact-turn relevance.', 'Questions without matching evidence session IDs are skipped.'] };
}
