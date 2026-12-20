export function dcg(relevances, k) {
  return relevances.slice(0, k).reduce((sum, relevance, index) => sum + (2 ** relevance - 1) / Math.log2(index + 2), 0);
}

export function evaluateRanking(rankedIds, relevance, k = 5) {
  const ids = rankedIds.slice(0, k);
  const grades = ids.map(id => relevance[id] ?? 0);
  const relevantIds = Object.entries(relevance).filter(([, grade]) => grade > 0).map(([id]) => id);
  const hits = ids.filter(id => (relevance[id] ?? 0) > 0).length;
  const firstRelevant = rankedIds.findIndex(id => (relevance[id] ?? 0) > 0);
  const ideal = Object.values(relevance).sort((a, b) => b - a);
  const idealDcg = dcg(ideal, k);
  return {
    recallAtK: relevantIds.length ? hits / relevantIds.length : 0,
    precisionAtK: k ? hits / k : 0,
    reciprocalRank: firstRelevant >= 0 ? 1 / (firstRelevant + 1) : 0,
    ndcgAtK: idealDcg ? dcg(grades, k) / idealDcg : 0
  };
}

export function summarize(rows) {
  const keys = ['recallAtK', 'precisionAtK', 'reciprocalRank', 'ndcgAtK', 'latencyMs'];
  return Object.fromEntries(keys.map(key => {
    const values = rows.map(row => row[key]);
    const mean = values.reduce((a, b) => a + b, 0) / Math.max(1, values.length);
    const variance = values.reduce((a, b) => a + (b - mean) ** 2, 0) / Math.max(1, values.length - 1);
    return [key, { mean, sampleStdDev: Math.sqrt(variance), n: values.length }];
  }));
}
