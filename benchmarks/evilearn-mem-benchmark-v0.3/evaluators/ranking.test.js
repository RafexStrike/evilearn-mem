import test from 'node:test';
import assert from 'node:assert/strict';
import { dcg, evaluateRanking, summarize } from './ranking.js';

test('DCG discounts relevant items at lower ranks', () => {
  assert.ok(dcg([3, 0], 2) > dcg([0, 3], 2));
});
test('nDCG is one for an ideal graded ranking', () => {
  const result = evaluateRanking(['a', 'b', 'c'], { a: 3, b: 2, c: 1 }, 3);
  assert.equal(result.ndcgAtK, 1);
  assert.equal(result.recallAtK, 1);
  assert.equal(result.reciprocalRank, 1);
});
test('irrelevant results do not count as hits', () => {
  const result = evaluateRanking(['x', 'a', 'y'], { a: 2, b: 1 }, 3);
  assert.equal(result.recallAtK, 0.5);
  assert.equal(result.precisionAtK, 1 / 3);
  assert.equal(result.reciprocalRank, 0.5);
});
test('summary reports sample standard deviation and n', () => {
  const result = summarize([{ ndcgAtK: 0.5, recallAtK: 1, precisionAtK: 0.5, reciprocalRank: 1, latencyMs: 1 },
                            { ndcgAtK: 1, recallAtK: 1, precisionAtK: 1, reciprocalRank: 1, latencyMs: 3 }]);
  assert.equal(result.ndcgAtK.mean, 0.75);
  assert.equal(result.ndcgAtK.n, 2);
  assert.equal(result.latencyMs.sampleStdDev, Math.sqrt(2));
});
