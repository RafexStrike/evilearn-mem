import test from 'node:test';
import assert from 'node:assert/strict';
import { updateMasteryBelief, updateMisconceptionBelief, predictBeliefBeforeEvidence } from '../src/core/bayes.js';
import { normalizedConfidence } from '../src/core/math.js';

test('a correct answer increases a mastery belief', () => {
  const next = updateMasteryBelief({ learnerId: 'u1', conceptId: 'c1', priorMastery: 0.25, masteryProbability: 0.5, updatedAt: '2026-12-19T00:00:00.000Z', evidenceCount: 1 }, {
    learnerId: 'u1', conceptId: 'c1', correct: true, timestamp: '2026-12-20T00:00:00.000Z', hintCount: 0
  }, { now: '2026-12-20T00:00:00.000Z', halfLifeDays: 180 });
  assert.ok(next.masteryProbability > 0.5);
  assert.ok(next.masteryProbability < 1);
  assert.equal(next.lastOutcome, 'correct');
});

test('an incorrect answer decreases a sufficiently high prior belief', () => {
  const next = updateMasteryBelief({ learnerId: 'u1', conceptId: 'c1', priorMastery: 0.25, masteryProbability: 0.9, updatedAt: '2026-12-20T00:00:00.000Z', evidenceCount: 3 }, {
    learnerId: 'u1', conceptId: 'c1', correct: false, timestamp: '2026-12-20T00:00:00.000Z', hintCount: 0
  }, { now: '2026-12-20T00:00:00.000Z' });
  assert.ok(next.masteryProbability < 0.9);
});

test('belief decays toward its prior as time passes', () => {
  const belief = { priorMastery: 0.25, masteryProbability: 0.95, updatedAt: '2026-01-01T00:00:00.000Z' };
  const predicted = predictBeliefBeforeEvidence(belief, '2026-07-01T00:00:00.000Z', 30);
  assert.ok(predicted < 0.95);
  assert.ok(predicted > 0.25);
});

test('uncertainty is highest near 0.5', () => {
  assert.ok(normalizedConfidence(0.99) > normalizedConfidence(0.5));
});

test('one candidate misconception stays provisional; repeated evidence can confirm it', () => {
  const first = updateMisconceptionBelief(null, { learnerId: 'u1', misconceptionId: 'm1', eventId: 'e1', strength: 0.9 });
  assert.equal(first.status, 'provisional');
  const second = updateMisconceptionBelief(first, { learnerId: 'u1', misconceptionId: 'm1', eventId: 'e2', strength: 0.9 });
  assert.equal(second.status, 'confirmed');
});
