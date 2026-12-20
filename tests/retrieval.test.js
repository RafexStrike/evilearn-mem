import test from 'node:test';
import assert from 'node:assert/strict';
import { bm25Scores, hashedEmbedding } from '../src/core/text.js';
import { personalizedPageRank } from '../src/core/graph.js';
import { cosineSimilarity } from '../src/core/math.js';
import { createApplication } from '../src/index.js';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs/promises';

const fakeGemini = { enabled: false, analyzeInteraction: async () => null, embed: async () => null, draftTutorResponse: async () => null };

 test('BM25 ranks a matching document above an unrelated document', () => {
  const rows = bm25Scores('event loop callback', [
    { id: 'a', text: 'A callback is used with the event loop.' },
    { id: 'b', text: 'Banana bread uses flour and sugar.' }
  ]);
  assert.ok(rows.find(r => r.id === 'a').score > rows.find(r => r.id === 'b').score);
});

test('local feature-hash embedding is deterministic and normalizable', () => {
  const a = hashedEmbedding('JavaScript callback event loop');
  const b = hashedEmbedding('JavaScript callback event loop');
  assert.deepEqual(a, b);
  assert.ok(Math.abs(cosineSimilarity(a, b) - 1) < 1e-9);
});

test('PPR propagates activation from a seed node over weighted edges', () => {
  const rank = personalizedPageRank({
    nodes: ['a', 'b', 'c'],
    edges: [{ source: 'a', target: 'b', weight: 1 }, { source: 'b', target: 'c', weight: 1 }],
    seeds: { a: 1 }, damping: 0.8, iterations: 100
  });
  assert.ok(rank.get('b') > 0);
  assert.ok(rank.get('c') > 0);
  assert.ok(rank.get('a') > rank.get('c'));
});

test('retrieval only returns episodes belonging to requested learner', async () => {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'evilearn-retrieval-'));
  const app = await createApplication({ config: { dataFile: path.join(dir, 'db.json') }, gemini: fakeGemini });
  await app.memory.registerConcept({ id: 'async', name: 'Asynchronous JavaScript' });
  await app.memory.ingestInteraction({ learnerId: 'u1', conceptIds: ['async'], taskId: 't1', question: 'What is async?', answerText: 'Async is non-blocking.', correct: true });
  await app.memory.ingestInteraction({ learnerId: 'u2', conceptIds: ['async'], taskId: 't2', question: 'What is async?', answerText: 'My private answer.', correct: false });
  const result = await app.retrieval.retrieve({ learnerId: 'u1', query: 'async non-blocking', conceptIds: ['async'] });
  assert.ok(result.results.length >= 1);
  assert.ok(result.results.every(x => x.learnerId === 'u1'));
  await fs.rm(dir, { recursive: true, force: true });
});

test('graph construction excludes episodes that occur after the query time', async () => {
  const { buildLearnerGraph } = await import('../src/core/graph.js');
  const state = {
    concepts: [{ id: 'a' }, { id: 'b' }], conceptEdges: [],
    episodes: [
      { id: 'old', learnerId: 'u', status: 'active', conceptIds: ['a'], updatedAt: '2026-12-20T03:00:00.000Z' },
      { id: 'future', learnerId: 'u', status: 'active', conceptIds: ['b'], updatedAt: '2026-12-20T09:00:00.000Z' }
    ]
  };
  const graph = buildLearnerGraph(state, 'u', '2026-12-20T05:00:00.000Z', 90);
  assert.ok(graph.nodes.includes('episode:old'));
  assert.ok(!graph.nodes.includes('episode:future'));
});
