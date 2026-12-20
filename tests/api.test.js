import test from 'node:test';
import assert from 'node:assert/strict';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';
import { createApplication } from '../src/index.js';

const fakeGemini = { enabled: false, analyzeInteraction: async () => null, embed: async () => null, draftTutorResponse: async () => null };

test('HTTP API supports the main end-to-end flow', async t => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'evilearn-api-'));
  const app = await createApplication({ config: { dataFile: path.join(dir, 'db.json') }, gemini: fakeGemini });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  t.after(async () => {
    await new Promise(resolve => app.server.close(resolve));
    await fs.rm(dir, { recursive: true, force: true });
  });
  const base = `http://127.0.0.1:${app.server.address().port}`;
  const health = await fetch(`${base}/api/health`);
  assert.equal(health.status, 200);
  assert.equal((await health.json()).status, 'ok');

  const concept = await fetch(`${base}/api/concepts`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ id: 'loops', name: 'Loops' })
  });
  assert.equal(concept.status, 201);

  const event = await fetch(`${base}/api/events`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ learnerId: 'api-learner', conceptIds: ['loops'], correct: true, question: 'What is a loop?', answerText: 'A repeated operation.' })
  });
  assert.equal(event.status, 201);
  const learnerState = await fetch(`${base}/api/learners/api-learner/state`);
  assert.equal((await learnerState.json()).eventCount, 1);
});
