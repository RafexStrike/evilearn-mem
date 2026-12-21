import test from 'node:test';
import assert from 'node:assert/strict';
import { exactAnswerMatch, macroF1 } from '../evaluators/metrics.js';
test('exact answer match normalizes whitespace and case',()=>assert.equal(exactAnswerMatch(' A  B ','a b'),true));
test('macro F1 is 1 for perfect labels',()=>assert.equal(macroF1(['a','b'],['a','b']),1));
test('macro F1 penalizes wrong predictions',()=>assert.ok(macroF1(['a','b'],['b','a'])<1));
