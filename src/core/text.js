import { stableHash, clamp, cosineSimilarity } from './math.js';

export function tokenize(text = '') {
  return String(text).toLowerCase().normalize('NFKC').match(/[\p{L}\p{N}_+#.-]+/gu)?.filter(Boolean) ?? [];
}

export function makeEpisodeText(episode, events = []) {
  const lines = [episode.title ?? '', episode.summary ?? '', ...(episode.conceptNames ?? [])];
  for (const event of events) {
    lines.push(event.question ?? '', event.answerText ?? '', event.explanation ?? '', event.feedback ?? '');
  }
  return lines.filter(Boolean).join('\n').trim();
}

/** Deterministic feature-hash embedding. This is a local fallback, not a semantic model. */
export function hashedEmbedding(text, dimensions = 96) {
  const vector = new Array(dimensions).fill(0);
  const tokens = tokenize(text);
  if (!tokens.length) return vector;
  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i];
    const h = stableHash(token);
    const idx = h % dimensions;
    const sign = (h & 1) ? 1 : -1;
    vector[idx] += sign * (1 + Math.log(1 + tokens.length / (i + 1)) * 0.05);
    // Add light bigram features to preserve some local phrase information.
    if (i + 1 < tokens.length) {
      const bigramHash = stableHash(`${token}::${tokens[i + 1]}`);
      vector[bigramHash % dimensions] += (bigramHash & 1) ? 0.5 : -0.5;
    }
  }
  const norm = Math.sqrt(vector.reduce((sum, v) => sum + v * v, 0)) || 1;
  return vector.map(v => v / norm);
}

export function bm25Scores(query, documents, options = {}) {
  const k1 = options.k1 ?? 1.5;
  const b = options.b ?? 0.75;
  const qTokens = [...new Set(tokenize(query))];
  const docs = documents.map(doc => ({ doc, tokens: tokenize(doc.text ?? '') }));
  const N = Math.max(1, docs.length);
  const avgdl = docs.reduce((sum, x) => sum + x.tokens.length, 0) / N || 1;
  const df = new Map();
  for (const token of qTokens) {
    let count = 0;
    for (const item of docs) if (item.tokens.includes(token)) count++;
    df.set(token, count);
  }
  return docs.map(({ doc, tokens }) => {
    const frequencies = new Map();
    for (const token of tokens) frequencies.set(token, (frequencies.get(token) ?? 0) + 1);
    let score = 0;
    for (const token of qTokens) {
      const tf = frequencies.get(token) ?? 0;
      if (!tf) continue;
      const n = df.get(token) ?? 0;
      const idf = Math.log(1 + (N - n + 0.5) / (n + 0.5));
      score += idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * tokens.length / avgdl));
    }
    return { id: doc.id, score };
  });
}

export function denseScores(queryEmbedding, documents) {
  return documents.map(doc => ({ id: doc.id, score: clamp((cosineSimilarity(queryEmbedding, doc.embedding ?? []) + 1) / 2) }));
}

export function tokenEstimate(text = '') {
  // Conservative approximation for a context packing budget. Replace with tokenizer-specific counting if needed.
  return Math.max(1, Math.ceil(String(text).length / 3.7));
}
