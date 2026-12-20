export function scoreRanking(rankedIds, relevantIds, k = 5) {
  const relevant = new Set(relevantIds);
  const top = rankedIds.slice(0, k);
  const hits = top.filter(id => relevant.has(id)).length;
  const first = rankedIds.findIndex(id => relevant.has(id));
  let dcg = 0;
  top.forEach((id, i) => { if (relevant.has(id)) dcg += 1 / Math.log2(i + 2); });
  const idealHits = Math.min(relevant.size, k);
  let idcg = 0;
  for (let i = 0; i < idealHits; i++) idcg += 1 / Math.log2(i + 2);
  return { recallAtK: hits / Math.max(1, relevant.size), precisionAtK: hits / k, reciprocalRank: first < 0 ? 0 : 1 / (first + 1), ndcgAtK: idcg ? dcg / idcg : 0 };
}
export function mean(values) { return values.reduce((a,b)=>a+b,0) / Math.max(1, values.length); }
export function summarize(rows) {
  const keys = ['recallAtK','precisionAtK','reciprocalRank','ndcgAtK','latencyMs'];
  return Object.fromEntries(keys.map(k => [k, mean(rows.map(r=>r[k] ?? 0))]));
}
