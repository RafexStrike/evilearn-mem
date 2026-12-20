import { createApplication } from '../src/index.js';
import path from 'node:path';
import os from 'node:os';

const dataFile = path.join(os.tmpdir(), `evilearn-demo-${process.pid}.json`);
const app = await createApplication({ config: { dataFile, useGeminiExtraction: false, useGeminiEmbeddings: false, useGeminiTutor: false } });

await app.memory.registerConcept({ id: 'variables', name: 'Variables', description: 'Storing values in named bindings.' });
await app.memory.registerConcept({ id: 'functions', name: 'Functions', description: 'Reusable blocks of code.' });
await app.memory.registerConcept({ id: 'callbacks', name: 'Callbacks', description: 'Functions passed to other functions.' });
await app.memory.registerConceptEdge({ source: 'functions', target: 'callbacks', type: 'prerequisite_of', weight: 1 });

await app.memory.ingestInteraction({ learnerId: 'demo-learner', sessionId: 'session-1', taskId: 'callback-1', conceptIds: ['callbacks'], question: 'What is a callback?', answerText: 'A callback is a function passed to another function.', correct: true, source: 'demo' });
await app.memory.ingestInteraction({ learnerId: 'demo-learner', sessionId: 'session-1', taskId: 'callback-1', conceptIds: ['callbacks'], question: 'When does a callback run?', answerText: 'It always runs immediately.', explanation: 'I think it runs immediately because it is passed in.', correct: false, misconceptionCandidates: [{ misconceptionId: 'callback-always-immediate', conceptId: 'callbacks', label: 'A callback always runs immediately', evidence: 'It always runs immediately.', strength: 0.6 }], source: 'demo' });

const result = await app.retrieval.retrieve({ learnerId: 'demo-learner', query: 'callback execution timing', conceptIds: ['callbacks'] });
const action = await app.policy.selectAction({ learnerId: 'demo-learner', conceptId: 'callbacks', evidenceIds: result.results.map(r => r.episodeId), language: 'en' });

console.log(JSON.stringify({
  learnerState: app.memory.getLearnerState('demo-learner'),
  retrievedEvidence: result.results.map(r => ({ episodeId: r.episodeId, summary: r.summary, score: r.scores.combined })),
  recommendedAction: action.chosenAction
}, null, 2));

await app.server.close();
