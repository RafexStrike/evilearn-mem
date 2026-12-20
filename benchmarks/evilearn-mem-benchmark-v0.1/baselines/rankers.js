import { bm25Scores, denseScores, hashedEmbedding } from '../../../src/core/text.js';
import { cosineSimilarity } from '../../../src/core/math.js';

export function rankChronological(episodes) {
  return [...episodes].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).map(x => x.id);
}

export function rankBm25(query, episodes) {
  return bm25Scores(query, episodes.map(e => ({ id: e.id, text: e.text })))
    .sort((a, b) => b.score - a.score).map(x => x.id);
}

export function rankDenseHash(query, episodes) {
  const vector = hashedEmbedding(query);
  return episodes.map(e => ({ id: e.id, score: (cosineSimilarity(vector, hashedEmbedding(e.text)) + 1) / 2 }))
    .sort((a, b) => b.score - a.score).map(x => x.id);
}

export function rankBm25Dense(query, episodes) {
  const lexical = bm25Scores(query, episodes.map(e => ({ id: e.id, text: e.text })));
  const dense = denseScores(hashedEmbedding(query), episodes.map(e => ({ id: e.id, embedding: hashedEmbedding(e.text) })));
  const minMax = rows => {
    const values = rows.map(x => x.score), min = Math.min(...values), max = Math.max(...values);
    return new Map(rows.map(x => [x.id, max === min ? 0 : (x.score - min) / (max - min)]));
  };
  const l = minMax(lexical), d = minMax(dense);
  return episodes.map(e => ({ id: e.id, score: 0.5 * (l.get(e.id) ?? 0) + 0.5 * (d.get(e.id) ?? 0) }))
    .sort((a, b) => b.score - a.score).map(x => x.id);
}
