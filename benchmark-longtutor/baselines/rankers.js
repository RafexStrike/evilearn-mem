import { bm25Scores } from '../../src/core/text.js';
export function rankBm25(query, episodes, topK) {
  const docs = episodes.map(e => ({ id:e.id, text:e.text ?? e.summary ?? '' }));
  return bm25Scores(query, docs).sort((a,b)=>b.score-a.score).slice(0,topK).map(x=>x.id);
}
export function rankNoHistory(_query, _episodes, _topK) { return []; }
