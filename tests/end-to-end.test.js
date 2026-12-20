import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createApplication } from '../src/index.js';

const fakeGemini = { enabled: false, analyzeInteraction: async () => null, embed: async () => null, draftTutorResponse: async () => null };

async function setup() {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'evilearn-e2e-'));
  const app = await createApplication({
    config: { dataFile: path.join(dir, 'data.json'), episodeMaxEvents: 5, episodeGapMinutes: 60, consolidationArchiveThreshold: 0.12 },
    gemini: fakeGemini
  });
  return { app, dir };
}

test('complete workflow: event -> belief -> episode -> retrieval -> tutor action -> outcome -> consolidation', async () => {
  const { app, dir } = await setup();
  await app.memory.registerConcept({ id: 'functions', name: 'Functions' });
  await app.memory.registerConcept({ id: 'callbacks', name: 'Callbacks' });
  await app.memory.registerConceptEdge({ source: 'functions', target: 'callbacks', type: 'prerequisite_of' });

  const one = await app.memory.ingestInteraction({
    learnerId: 'learner-1', sessionId: 's1', taskId: 'callback-task', conceptIds: ['callbacks'],
    question: 'What is a callback?', answerText: 'A function passed to another function.', correct: true,
    timestamp: '2026-12-20T04:00:00.000Z'
  });
  const two = await app.memory.ingestInteraction({
    learnerId: 'learner-1', sessionId: 's1', taskId: 'callback-task', conceptIds: ['callbacks'],
    question: 'Does a callback always run immediately?', answerText: 'Yes, it always runs immediately.',
    explanation: 'It runs as soon as it is passed.', correct: false,
    misconceptionCandidates: [{ misconceptionId: 'callback-immediate', conceptId: 'callbacks', label: 'A callback always runs immediately', strength: 0.8 }],
    timestamp: '2026-12-20T04:05:00.000Z'
  });
  assert.equal(one.episode.id, two.episode.id, 'same task/session should group into one episode');
  assert.equal(app.memory.getLearnerState('learner-1').eventCount, 2);
  assert.ok(app.memory.getLearnerState('learner-1').beliefs.length === 1);

  const evidence = await app.retrieval.retrieve({ learnerId: 'learner-1', query: 'callback execution timing', conceptIds: ['callbacks'] });
  assert.equal(evidence.results.length, 1);
  assert.ok(evidence.results[0].eventIds.length === 2);

  const decision = await app.policy.selectAction({ learnerId: 'learner-1', conceptId: 'callbacks', evidenceIds: evidence.results.map(x => x.episodeId), language: 'en' });
  assert.ok(['prerequisite_review', 'worked_example', 'socratic_prompt', 'hint', 'targeted_practice', 'advance'].includes(decision.chosenAction));
  assert.ok(decision.tutorText);

  const outcome = await app.policy.recordOutcome({ learnerId: 'learner-1', interventionId: decision.intervention.id, transferCorrect: true, measurementDelayHours: 24 });
  assert.ok(outcome.reward >= 0 && outcome.reward <= 1);
  assert.ok(app.store.read().policyBandit);

  const run = await app.consolidation.run({ learnerId: 'learner-1', timestamp: '2027-02-01T08:00:00.000Z' });
  assert.equal(run.evaluatedEpisodes, 1);
  assert.equal(app.store.read().consolidationRuns.length, 1);
  await fs.rm(dir, { recursive: true, force: true });
});

test('JSON persistence survives application restart', async () => {
  const { app, dir } = await setup();
  await app.memory.registerConcept({ id: 'loops', name: 'Loops' });
  await app.memory.ingestInteraction({ learnerId: 'persisted-user', conceptIds: ['loops'], correct: true, answerText: 'A loop repeats instructions.' });
  const second = await createApplication({ config: { dataFile: path.join(dir, 'data.json') }, gemini: fakeGemini });
  assert.equal(second.memory.getLearnerState('persisted-user').eventCount, 1);
  await fs.rm(dir, { recursive: true, force: true });
});

test('privacy deletion removes all learner-specific memory', async () => {
  const { app, dir } = await setup();
  await app.memory.registerConcept({ id: 'arrays', name: 'Arrays' });
  await app.memory.ingestInteraction({ learnerId: 'to-delete', conceptIds: ['arrays'], correct: false });
  const result = await app.memory.deleteLearnerData('to-delete');
  assert.equal(result.deletedEvents, 1);
  assert.equal(app.memory.getLearnerState('to-delete').eventCount, 0);
  assert.equal(app.memory.getLearnerState('to-delete').episodeCount, 0);
  await fs.rm(dir, { recursive: true, force: true });
});
