import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const dataset = JSON.parse(fs.readFileSync(path.join(root, 'datasets/retrieval-v0.3.json'), 'utf8'));

test('dataset has the expected multi-learner scale', () => {
  assert.equal(dataset.learners.length, 8);
  assert.equal(dataset.episodes.length, 112);
  assert.equal(dataset.queries.length, 32);
  for (const learnerId of dataset.learners) {
    assert.equal(dataset.episodes.filter(e => e.learnerId === learnerId).length, 14);
    assert.equal(dataset.queries.filter(q => q.learnerId === learnerId).length, 4);
  }
});

test('every relevance ID exists and belongs to the query learner', () => {
  const episodes = new Map(dataset.episodes.map(e => [e.id, e]));
  for (const query of dataset.queries) {
    assert.ok(Object.keys(query.relevant).length > 0, `${query.id} needs relevance labels`);
    for (const episodeId of Object.keys(query.relevant)) {
      assert.ok(episodes.has(episodeId), `${query.id}: missing ${episodeId}`);
      assert.equal(episodes.get(episodeId).learnerId, query.learnerId, `${query.id}: cross-learner label`);
    }
  }
});

test('all episode concept IDs and query concept IDs resolve', () => {
  const conceptIds = new Set(dataset.concepts.map(c => c.id));
  for (const episode of dataset.episodes) {
    for (const id of episode.conceptIds) assert.ok(conceptIds.has(id), `${episode.id}: ${id}`);
  }
  for (const query of dataset.queries) {
    for (const id of query.conceptIds) assert.ok(conceptIds.has(id), `${query.id}: ${id}`);
  }
});

test('query families are represented', () => {
  assert.deepEqual([...new Set(dataset.queries.map(q => q.type))].sort(),
    ['direct', 'hard-negative', 'paraphrase', 'prerequisite']);
});
