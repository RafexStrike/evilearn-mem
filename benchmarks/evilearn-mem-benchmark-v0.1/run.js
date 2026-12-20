import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RetrievalService } from '../../src/services/retrieval-service.js';
import { evaluateRanking, summarize } from './evaluators/ranking.js';
import { rankBm25, rankBm25Dense, rankChronological, rankDenseHash } from './baselines/rankers.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const datasetPath = path.join(root, 'datasets/retrieval-v0.1.json');
const reportDir = path.join(root, 'reports');
const dataset = JSON.parse(await fs.readFile(datasetPath, 'utf8'));
const now = '2026-12-20T12:00:00.000Z';
const episodes = dataset.episodes.map(e => ({ ...e, learnerId: 'learner-a', status: 'active', createdAt: e.updatedAt, eventIds: [], misconceptionIds: [] }));
const state = { episodes, concepts: dataset.concepts, conceptEdges: dataset.conceptEdges, events: [], misconceptions: [] };
const store = {
  read: () => structuredClone(state),
  transact: async () => undefined
};
const config = {
  useGeminiEmbeddings: false, retrievalHalfLifeDays: 90, pprDamping: 0.8,
  pprIterations: 50, pprTolerance: 1e-6, retrievalTopK: 5,
  retrievalCandidates: episodes.length, retrievalTokenBudget: 10000, mmrLambda: 1
};
const retrieval = new RetrievalService({ store, config, gemini: { enabled: false } });
const methods = [
  ['chronological', (q) => rankChronological(episodes)],
  ['bm25', q => rankBm25(q.text, episodes)],
  ['dense-hash', q => rankDenseHash(q.text, episodes)],
  ['bm25+dense-hash', q => rankBm25Dense(q.text, episodes)],
  ['full-evilearn-hybrid', async q => (await retrieval.retrieve({ learnerId: 'learner-a', query: q.text, conceptIds: q.conceptIds, timestamp: now, topK: 5, candidateLimit: episodes.length, tokenBudget: 10000, mmrLambda: 1 })).results.map(x => x.episodeId)]
];
const results = {};
for (const [name, rank] of methods) {
  const rows = [];
  for (const query of dataset.queries) {
    const started = performance.now();
    const rankedIds = await rank(query);
    const latencyMs = performance.now() - started;
    rows.push({ queryId: query.id, ...evaluateRanking(rankedIds, query.relevant, 5), latencyMs, rankedIds: rankedIds.slice(0, 5) });
  }
  results[name] = { summary: summarize(rows), queries: rows };
}
const output = {
  benchmark: 'EviLearn-Mem Retrieval Benchmark v0.1',
  generatedAt: new Date().toISOString(),
  dataset: { id: dataset.datasetId, version: dataset.version, queryCount: dataset.queries.length, episodeCount: episodes.length, provenance: dataset.provenance },
  protocol: { k: 5, learnerIsolation: 'single synthetic learner corpus', temporalCutoff: now, embedding: 'deterministic local feature-hash', repeats: 1, note: 'Single-process synthetic diagnostic; latency is indicative only. No statistical claim of generalization.' },
  methods: results
};
await fs.mkdir(reportDir, { recursive: true });
const jsonPath = path.join(reportDir, 'retrieval-v0.1-results.json');
await fs.writeFile(jsonPath, JSON.stringify(output, null, 2) + '\n');
const metric = key => Object.entries(results).map(([name, value]) => `${name.padEnd(22)} ${value.summary[key].mean.toFixed(4)} ± ${value.summary[key].sampleStdDev.toFixed(4)}`).join('\n');
const markdown = `# EviLearn-Mem Retrieval Benchmark v0.1\n\n- Dataset: \`${dataset.datasetId}\` (${dataset.queries.length} queries, ${episodes.length} episodes)\n- Provenance: ${dataset.provenance}\n- Cutoff: ${now}\n- K: 5\n- Repeats: 1 (this is a smoke/diagnostic run, not a statistical evaluation)\n\n## Results\n\nValues are mean ± sample standard deviation across query cases.\n\n### nDCG@5\n\n\`\`\`text\n${metric('ndcgAtK')}\n\`\`\`\n\n### Recall@5\n\n\`\`\`text\n${metric('recallAtK')}\n\`\`\`\n\n### MRR\n\n\`\`\`text\n${metric('reciprocalRank')}\n\`\`\`\n\n### Mean latency (ms/query)\n\n\`\`\`text\n${metric('latencyMs')}\n\`\`\`\n\n## Interpretation and limitations\n\nThis dataset is synthetic and small. Labels are hand-authored, not independently adjudicated. The full method uses the repository's current BM25 + deterministic feature-hash dense similarity + learner graph PPR + concept and recency features; it does not use Gemini embeddings. Baselines are controlled diagnostic rankers, not published systems. A single run and eight queries cannot support claims of superiority, statistical significance, or real-world educational effectiveness.\n\nThe chronological baseline is a simple recency control. BM25 and dense-hash isolate lexical and local hashed-vector signals. BM25+dense-hash is a simple equal-weight combination. Full EviLearn-Hybrid invokes the actual RetrievalService.\n\n## Reproduce\n\n\`\`\`bash\nnpm run benchmark:retrieval\n\`\`\`\n\nMachine-dependent latency should be compared only on the same machine and runtime.\n`;
await fs.writeFile(path.join(reportDir, 'retrieval-v0.1-results.md'), markdown);
console.log(markdown);
console.log(`\nJSON report: ${jsonPath}`);
