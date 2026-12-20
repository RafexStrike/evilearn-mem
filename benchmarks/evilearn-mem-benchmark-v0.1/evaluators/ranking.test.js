import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRanking, summarize } from './ranking.js';

test('ranking evaluator gives perfect scores for ideal ranking', () => {
  const result = evaluateRanking(['a', 'b', 'c'], { a: 3, b: 2, c: 1 }, 3);
  assert.equal(result.recallAtK, 1);
  assert.equal(result.precisionAtK, 1);
  assert.equal(result.reciprocalRank, 1);
  assert.equal(result.ndcgAtK, 1);
});

test('ranking evaluator penalizes missed relevant items and lower ranks', () => {
  const result = evaluateRanking(['x', 'b', 'a'], { a: 3, b: 1, c: 2 }, 3);
  assert.ok(result.recallAtK < 1);
  assert.ok(result.reciprocalRank < 1);
  assert.ok(result.ndcgAtK < 1);
});

test('summary reports mean and sample standard deviation', () => {
  const result = summarize([{ recallAtK: 0, precisionAtK: 0, reciprocalRank: 0, ndcgAtK: 0, latencyMs: 2 }, { recallAtK: 1, precisionAtK: 1, reciprocalRank: 1, ndcgAtK: 1, latencyMs: 4 }]);
  assert.equal(result.recallAtK.mean, 0.5);
  assert.equal(result.recallAtK.sampleStdDev, Math.SQRT1_2);
  assert.equal(result.latencyMs.mean, 3);
});
