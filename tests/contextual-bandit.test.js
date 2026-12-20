import test from 'node:test';
import assert from 'node:assert/strict';
import { LinUCB, banditContext } from '../src/core/contextual-bandit.js';

test('LinUCB can select an action and update its model', () => {
  const bandit = new LinUCB(['hint', 'practice'], 6, 0.1);
  const context = banditContext({ mastery: 0.4, uncertainty: 0.8, misconceptionProbability: 0.2, prerequisiteGap: 0.1, evidenceCount: 2 });
  const before = bandit.select(context);
  assert.ok(['hint', 'practice'].includes(before.action));
  bandit.update('hint', context, 1);
  const after = bandit.select(context);
  assert.ok(['hint', 'practice'].includes(after.action));
  assert.equal(bandit.models.hint.pulls, 1);
  const restored = LinUCB.from(bandit.export());
  assert.equal(restored.models.hint.pulls, 1);
});
