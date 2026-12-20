import { makeEpisode, makeQuery, stableId, iso } from '../lib/normalize.js';

// Supports the public LoCoMo JSON conversation shape: {conversation:{speaker_a,speaker_b,session_1:[{speaker,text, dia_id, ...}],...}, qa:[...] }.
// Evidence is mapped by dia_id when QA evidence is present. Questions without usable evidence are skipped, not guessed.
export function convertLoCoMo(raw) {
  const conversations = Array.isArray(raw) ? raw : [raw];
  const episodes = [], queries = [];
  for (let ci = 0; ci < conversations.length; ci++) {
    const item = conversations[ci];
    const c = item.conversation ?? item;
    const learnerId = `locomo-${item.sample_id ?? ci}`;
    const sessions = Object.keys(c).filter(k => /^session_\d+$/.test(k)).sort((a,b) => Number(a.split('_')[1])-Number(b.split('_')[1]));
    const diaToEpisode = new Map();
    for (const sessionKey of sessions) {
      const turns = Array.isArray(c[sessionKey]) ? c[sessionKey] : [];
      for (let ti = 0; ti < turns.length; ti++) {
        const turn = turns[ti];
        const dia = turn.dia_id ?? `${sessionKey}-${ti}`;
        const id = stableId('locomo', learnerId, dia);
        const date = turn.timestamp ?? c[`${sessionKey}_date`] ?? c[`${sessionKey}_date_time`] ?? `2020-01-${String(Math.min(28, ti+1)).padStart(2,'0')}T00:00:00Z`;
        const text = `${turn.speaker ?? 'speaker'}: ${turn.text ?? ''}`;
        episodes.push(makeEpisode({ learnerId, id, text, timestamp: date, sessionId: `${learnerId}-${sessionKey}`, title: `${sessionKey} ${turn.speaker ?? ''}`, source: 'LoCoMo', metadata: { dia_id: dia, session: sessionKey, speaker: turn.speaker } }));
        diaToEpisode.set(String(dia), id);
      }
    }
    for (let qi = 0; qi < (item.qa ?? c.qa ?? []).length; qi++) {
      const qa = (item.qa ?? c.qa)[qi];
      const evidence = qa.evidence ?? qa.evidence_ids ?? qa.dia_id ?? [];
      const refs = (Array.isArray(evidence) ? evidence : [evidence]).flatMap(x => {
        if (typeof x === 'string' || typeof x === 'number') return [String(x)];
        if (x && typeof x === 'object') return Object.values(x).map(String);
        return [];
      });
      const relevant = refs.map(x => diaToEpisode.get(x)).filter(Boolean);
      if (!relevant.length) continue;
      queries.push(makeQuery({ id: stableId('locomo-q', learnerId, qi), learnerId, text: qa.question, relevantIds: relevant, timestamp: qa.timestamp ?? '2026-12-31T23:59:59Z', category: qa.category ?? qa.question_type ?? 'locomo', answer: qa.answer, metadata: { originalIndex: qi, evidence: refs } }));
    }
  }
  return { benchmark: 'LoCoMo', episodes, queries, conversionNotes: ['One conversational turn becomes one memory episode.', 'Questions lacking explicit resolvable evidence IDs are skipped.', 'No LLM extraction or generation is used.'] };
}
