import crypto from 'node:crypto';

export const stableId = (...parts) => crypto.createHash('sha1').update(parts.map(x => String(x ?? '')).join('|')).digest('hex').slice(0, 16);
export const iso = value => {
  if (typeof value === 'number') return new Date(value < 1e12 ? value * 1000 : value).toISOString();
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? '2020-01-01T00:00:00.000Z' : d.toISOString();
};
export const cleanText = value => typeof value === 'string' ? value.trim() : value == null ? '' : JSON.stringify(value);

export function makeEpisode({ learnerId, id, text, timestamp, sessionId, title, source, metadata = {} }) {
  const body = cleanText(text);
  return {
    id: String(id), learnerId: String(learnerId), sessionId: sessionId ?? null,
    taskId: String(id), title: title || body.slice(0, 90) || 'Conversation memory',
    summary: body, strategy: null, text: body, content: body,
    conceptIds: [], conceptNames: [], eventIds: [], misconceptionIds: [],
    createdAt: iso(timestamp), updatedAt: iso(timestamp), status: 'active',
    retrievalCount: 0, instructionalImportance: 0.5, novelty: 0.5,
    source: source ?? null, externalMetadata: metadata
  };
}

export function makeQuery({ id, learnerId, text, relevantIds, timestamp, category, answer, metadata = {} }) {
  return { id: String(id), learnerId: String(learnerId), text: cleanText(text), relevant: [...new Set((relevantIds ?? []).map(String))], timestamp: iso(timestamp), category: category ?? 'unspecified', answer: answer ?? null, metadata };
}

export function validateCanonical(data) {
  const errors = [];
  if (!Array.isArray(data.episodes) || !data.episodes.length) errors.push('episodes must be a non-empty array');
  if (!Array.isArray(data.queries) || !data.queries.length) errors.push('queries must be a non-empty array');
  const episodeIds = new Set((data.episodes ?? []).map(e => String(e.id)));
  for (const q of data.queries ?? []) {
    if (!q.learnerId || !q.text) errors.push(`query ${q.id}: learnerId and text are required`);
    if (!Array.isArray(q.relevant) || !q.relevant.length) errors.push(`query ${q.id}: relevant must contain at least one episode id`);
    for (const id of q.relevant ?? []) if (!episodeIds.has(String(id))) errors.push(`query ${q.id}: relevant episode ${id} is missing`);
  }
  return errors;
}
