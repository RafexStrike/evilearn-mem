import { first, asText } from '../lib/jsonl.js';

// LongTutor's released files are JSONL. This adapter intentionally preserves raw fields
// and only normalizes fields needed by the EviLearn bridge. Unknown schema is not guessed.
export function keyOf(row) { return first(row, ['_key', 'key', 'sample_id', 'id']); }
export function getHistory(row) {
  const history = first(row, ['history_info', 'history', 'sequence', 'interactions', 'history_records', 'records'], []);
  if (!Array.isArray(history)) throw new Error(`History for ${keyOf(row) ?? '<unknown>'} is not an array. Inspect the upstream row schema.`);
  return history;
}
export function getCurrent(row) {
  return first(row, ['question_info', 'current_question', 'current', 'target_question', 'question', 'last_question'], {});
}
export function getQuestionText(item) {
  return asText(first(item, ['question', 'problem', 'stem', 'content', 'text', 'question_text'], ''));
}
export function getAnswerText(item) { return asText(first(item, ['answer', 'response', 'student_answer', 'answer_text'], '')); }
export function getCorrect(item) {
  const v = first(item, ['correct', 'is_correct', 'label', 'result']);
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v > 0;
  if (typeof v === 'string') return ['1','true','correct','yes','right'].includes(v.toLowerCase());
  return null;
}
export function getConcept(item) {
  const c = first(item, ['concept', 'knowledge_component', 'kc', 'skill', 'concept_name', 'knowledge_point'], 'unmapped-concept');
  if (typeof c === 'object') return asText(first(c, ['name','id','label'], 'unmapped-concept'));
  return asText(c);
}
export function getTimestamp(item, index) {
  const raw = first(item, ['timestamp', 'time', 'created_at', 'date']);
  const parsed = raw ? new Date(raw) : new Date(Date.UTC(2020,0,1,index));
  return Number.isNaN(parsed.getTime()) ? new Date(Date.UTC(2020,0,1,index)).toISOString() : parsed.toISOString();
}
export function normalizeInteraction(item, learnerId, index) {
  const correct = getCorrect(item);
  if (correct === null) return null;
  const concept = getConcept(item);
  return {
    learnerId, sessionId: String(first(item, ['session_id','sessionId'], 'longtutor-history')),
    taskId: String(first(item, ['question_id','item_id','id'], `${learnerId}-${index}`)),
    concepts: [{ id: concept.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'') || 'unmapped-concept', name: concept }],
    question: getQuestionText(item), answerText: getAnswerText(item),
    expectedAnswer: asText(first(item, ['correct_answer','answer_key','standard_answer'], '')),
    correct, timestamp: getTimestamp(item,index), hintCount: Number(first(item,['hint_count','hints'],0)) || 0,
    source: 'LongTutor', metadata: { sourceIndex:index }
  };
}
export function getGoldMemory(gold) { return Array.isArray(gold?.memory) ? gold.memory : []; }
export function getGoldDiagnosis(gold) { return asText(gold?.diagnosis); }
export function getGoldContent(gold) { return asText(gold?.content); }
