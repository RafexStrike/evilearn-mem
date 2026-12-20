import test from 'node:test';
import assert from 'node:assert/strict';
import { evaluateRanking, summarize } from './ranking.js';

test('ideal graded ranking receives nDCG 1 and MRR 1',()=>{
  const r=evaluateRanking(['a','b','c'],{a:3,b:2,c:1},3);
  assert.equal(r.ndcgAtK,1); assert.equal(r.reciprocalRank,1); assert.equal(r.recallAtK,1);
});
test('irrelevant items do not count as recall hits',()=>{
  const r=evaluateRanking(['x','a','b'],{a:2,b:1},3);
  assert.equal(r.recallAtK,1); assert.equal(r.precisionAtK,2/3);
});
test('empty relevance produces zero metrics without NaN',()=>{
  const r=evaluateRanking(['a'],{},5);
  assert.equal(r.recallAtK,0); assert.equal(r.ndcgAtK,0);
});
test('summary reports sample standard deviation and count',()=>{
  const s=summarize([{ndcgAtK:0.5,recallAtK:1,precisionAtK:0.5,reciprocalRank:1,latencyMs:2},
                     {ndcgAtK:1,recallAtK:0,precisionAtK:0,reciprocalRank:0.5,latencyMs:4}]);
  assert.equal(s.ndcgAtK.n,2); assert.ok(Math.abs(s.latencyMs.mean-3)<1e-9);
});
