export function dcg(grades, k) {
  return grades.slice(0, k).reduce((sum, grade, index) => sum + (2 ** grade - 1) / Math.log2(index + 2), 0);
}

export function evaluateRanking(rankedIds, relevance, k = 5) {
  const top = rankedIds.slice(0, k);
  const relevant = Object.entries(relevance).filter(([, grade]) => grade > 0).map(([id]) => id);
  const hits = top.filter(id => (relevance[id] ?? 0) > 0).length;
  const first = rankedIds.findIndex(id => (relevance[id] ?? 0) > 0);
  const idealDcg = dcg(Object.values(relevance).sort((a, b) => b - a), k);
  return {
    recallAtK: relevant.length ? hits / relevant.length : 0,
    precisionAtK: k ? hits / k : 0,
    reciprocalRank: first >= 0 ? 1 / (first + 1) : 0,
    ndcgAtK: idealDcg ? dcg(top.map(id => relevance[id] ?? 0), k) / idealDcg : 0
  };
}

export function summarize(rows) {
  const keys = ['recallAtK', 'precisionAtK', 'reciprocalRank', 'ndcgAtK', 'latencyMs'];
  return Object.fromEntries(keys.map(key => {
    const values = rows.map(row => row[key]);
    const mean = values.reduce((sum, value) => sum + value, 0) / Math.max(1, values.length);
    const variance = values.length > 1
      ? values.reduce((sum, value) => sum + (value - mean) ** 2, 0) / (values.length - 1)
      : 0;
    return [key, { mean, sampleStdDev: Math.sqrt(variance), n: values.length }];
  }));
}
