import test from 'node:test';
import assert from 'node:assert/strict';
import { convertLoCoMo } from '../adapters/locomo.js';
import { convertLongMemEval } from '../adapters/longmemeval.js';
import { convertMemoryAgentBench } from '../adapters/memoryagentbench.js';
import { validateCanonical } from '../lib/normalize.js';
import { scoreRanking } from '../lib/metrics.js';

test('LoCoMo maps explicit dia_id evidence',()=>{
 const d=convertLoCoMo([{sample_id:'x',conversation:{session_1:[{dia_id:'D1',speaker:'A',text:'hello'}]},qa:[{question:'what?',answer:'hello',evidence:['D1']}]}]);
 assert.equal(d.episodes.length,1); assert.equal(d.queries.length,1); assert.deepEqual(validateCanonical(d),[]);
});
test('LongMemEval maps answer_session_ids to session turns',()=>{
 const d=convertLongMemEval([{question_id:'q',question:'what?',answer:'a',haystack_sessions:[{session_id:'s1',dialogue:[{role:'user',content:'hello'}]}],answer_session_ids:['s1']}]);
 assert.equal(d.queries[0].relevant.length,1); assert.deepEqual(validateCanonical(d),[]);
});
test('MemoryAgentBench normalized input maps evidence ids',()=>{
 const d=convertMemoryAgentBench([{learner_id:'u',memories:[{id:'m',text:'memory'}],queries:[{question:'q',relevant_memory_ids:['m']}]}]);
 assert.equal(d.queries[0].relevant[0],'m'); assert.deepEqual(validateCanonical(d),[]);
});
test('ranking metrics return expected exact values',()=>{
 const s=scoreRanking(['x','b','a'],['a','b'],2);
 assert.equal(s.recallAtK,0.5); assert.equal(s.precisionAtK,0.5); assert.equal(s.reciprocalRank,0.5);
});
