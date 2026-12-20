import { bm25Scores, denseScores, hashedEmbedding } from '../../../src/core/text.js';

export function rankBm25(query, episodes) {
  const scores = bm25Scores(query, episodes.map(e => ({ id: e.id, text: e.text ?? e.summary ?? '' })));
  return scores.sort((a,b)=>b.score-a.score).map(x=>x.id);
}
export function rankDenseHash(query, episodes) {
  const q = hashedEmbedding(query);
  return episodes.map(e=>({id:e.id,embedding:hashedEmbedding(e.text ?? e.summary ?? '')})).map(e=>({id:e.id,score:denseScores(q,[e])[0]?.score ?? 0})).sort((a,b)=>b.score-a.score).map(x=>x.id);
}
export function rankChronological(episodes) {
  return [...episodes].sort((a,b)=>new Date(b.updatedAt)-new Date(a.updatedAt)).map(e=>e.id);
}
