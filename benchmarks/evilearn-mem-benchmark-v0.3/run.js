import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RetrievalService } from '../../src/services/retrieval-service.js';
import { evaluateRanking, summarize } from './evaluators/ranking.js';
import { rankBm25, rankBm25Dense, rankChronological, rankDenseHash } from './baselines/rankers.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const dataset = JSON.parse(await fs.readFile(path.join(root, 'datasets/retrieval-v0.3.json'), 'utf8'));
const reportDir = path.join(root, 'reports');
await fs.mkdir(reportDir, { recursive: true });

const repeats = Number(process.env.BENCHMARK_REPEATS ?? 10);
if (!Number.isInteger(repeats) || repeats < 1 || repeats > 100) {
  throw new Error('BENCHMARK_REPEATS must be an integer from 1 to 100.');
}
const k = 5;
const cutoff = dataset.evaluationCutoff;
const episodes = dataset.episodes.map(e => ({
  ...e, eventIds: e.eventIds ?? [], misconceptionIds: e.misconceptionIds ?? []
}));
const baseState = {
  episodes, concepts: dataset.concepts, conceptEdges: dataset.conceptEdges,
  events: [], misconceptions: []
};
const config = {
  useGeminiEmbeddings: false, retrievalHalfLifeDays: 90,
  pprDamping: 0.8, pprIterations: 50, pprTolerance: 1e-6,
  retrievalTopK: k, retrievalCandidates: episodes.length,
  retrievalTokenBudget: 10000, mmrLambda: 1
};
const makeStore = state => ({ read: () => structuredClone(state), transact: async () => undefined });
const full = new RetrievalService({ store: makeStore(baseState), config, gemini: { enabled: false } });
const noCurriculumEdges = new RetrievalService({
  store: makeStore({ ...baseState, conceptEdges: [] }), config, gemini: { enabled: false }
});
const learnerEpisodes = q => episodes.filter(e => e.learnerId === q.learnerId);
const methods = [
  ['chronological', q => rankChronological(learnerEpisodes(q))],
  ['bm25', q => rankBm25(q.text, learnerEpisodes(q))],
  ['dense-hash', q => rankDenseHash(q.text, learnerEpisodes(q))],
  ['bm25+dense-hash', q => rankBm25Dense(q.text, learnerEpisodes(q))],
  ['full-evilearn-hybrid', async q => (await full.retrieve({
    learnerId: q.learnerId, query: q.text, conceptIds: q.conceptIds,
    timestamp: cutoff, topK: k, candidateLimit: episodes.length,
    tokenBudget: 10000, mmrLambda: 1
  })).results.map(x => x.episodeId)],
  ['full-hybrid-no-curriculum-edges', async q => (await noCurriculumEdges.retrieve({
    learnerId: q.learnerId, query: q.text, conceptIds: q.conceptIds,
    timestamp: cutoff, topK: k, candidateLimit: episodes.length,
    tokenBudget: 10000, mmrLambda: 1
  })).results.map(x => x.episodeId)]
];

const methodResults = {};
for (const [name, rank] of methods) {
  const rows = [];
  for (const query of dataset.queries) {
    let rankedIds = [];
    const timings = [];
    for (let i = 0; i < repeats + 1; i++) {
      const start = performance.now();
      rankedIds = await rank(query);
      const elapsed = performance.now() - start;
      if (i > 0) timings.push(elapsed);
    }
    const latencyMs = timings.reduce((sum, value) => sum + value, 0) / timings.length;
    rows.push({
      queryId: query.id, learnerId: query.learnerId, queryType: query.type,
      ...evaluateRanking(rankedIds, query.relevant, k),
      latencyMs, rankedIds: rankedIds.slice(0, k)
    });
  }
  methodResults[name] = { summary: summarize(rows), queries: rows };
}

const sliceSummary = rows => ({
  queryCount: rows.length,
  ndcgAtK: summarize(rows).ndcgAtK,
  recallAtK: summarize(rows).recallAtK,
  reciprocalRank: summarize(rows).reciprocalRank,
  precisionAtK: summarize(rows).precisionAtK,
  latencyMs: summarize(rows).latencyMs
});
const slices = {};
for (const name of Object.keys(methodResults)) {
  const rows = methodResults[name].queries;
  slices[name] = { byLearner: {}, byQueryType: {} };
  for (const learnerId of dataset.learners) {
    slices[name].byLearner[learnerId] = sliceSummary(rows.filter(r => r.learnerId === learnerId));
  }
  for (const queryType of [...new Set(dataset.queries.map(q => q.type))]) {
    slices[name].byQueryType[queryType] = sliceSummary(rows.filter(r => r.queryType === queryType));
  }
}

const output = {
  benchmark: 'EviLearn-Mem Retrieval Benchmark v0.3',
  generatedAt: new Date().toISOString(),
  dataset: {
    id: dataset.datasetId, version: dataset.version,
    learnerCount: dataset.learners.length, episodeCount: episodes.length,
    queryCount: dataset.queries.length, conceptCount: dataset.concepts.length,
    curriculumEdgeCount: dataset.conceptEdges.length, provenance: dataset.provenance
  },
  config: {
    k, warmupRuns: 1, timedRepeatsPerQuery: repeats,
    embeddings: 'deterministic local feature hash', geminiEmbeddings: false, cutoff
  },
  methods: methodResults,
  slices,
  notes: [
    'All methods rank only episodes belonging to the query learner; cross-learner episodes are excluded.',
    'The dataset contains manually authored synthetic relevance labels and is not an independently adjudicated learner dataset.',
    'The hard-negative episodes are designed to share topical vocabulary with target concepts while differing in the specific learning evidence requested.',
    'The no-curriculum-edges ablation removes explicit conceptEdges only. Episode–concept links and the rest of the graph retrieval pipeline remain active.',
    'Standard deviations summarize variation across query cases, not independent datasets or learner populations.',
    'Gemini embeddings are disabled; deterministic local feature hashing is used.',
    'Latency excludes one warm-up run per query and method and is machine-dependent.'
  ]
};
const jsonPath = path.join(reportDir, 'retrieval-v0.3-results.json');
await fs.writeFile(jsonPath, JSON.stringify(output, null, 2) + '\n');

const fmt = metric => `${metric.mean.toFixed(4)} ± ${metric.sampleStdDev.toFixed(4)}`;
const names = Object.keys(methodResults);
const aggregateTable = names.map(name => {
  const s = methodResults[name].summary;
  return `| ${name} | ${fmt(s.ndcgAtK)} | ${fmt(s.recallAtK)} | ${fmt(s.reciprocalRank)} | ${fmt(s.precisionAtK)} | ${fmt(s.latencyMs)} |`;
}).join('\n');
const queryTables = names.map(name => {
  const rows = methodResults[name].queries;
  return `### ${name}\n\n| Query | Learner | Type | nDCG@5 | Recall@5 | MRR | Top 5 IDs |\n|---|---|---|---:|---:|---:|---|\n` +
    rows.map(r => `| ${r.queryId} | ${r.learnerId} | ${r.queryType} | ${r.ndcgAtK.toFixed(4)} | ${r.recallAtK.toFixed(4)} | ${r.reciprocalRank.toFixed(4)} | ${r.rankedIds.join(', ')} |`).join('\n');
}).join('\n\n');
const sliceTables = names.map(name => {
  const sections = ['byLearner', 'byQueryType'].map(section => {
    const rows = Object.entries(slices[name][section]).map(([key, s]) =>
      `| ${key} | ${s.queryCount} | ${fmt(s.ndcgAtK)} | ${fmt(s.recallAtK)} | ${fmt(s.reciprocalRank)} | ${fmt(s.latencyMs)} |`
    ).join('\n');
    return `#### ${section === 'byLearner' ? 'By learner' : 'By query type'}\n\n| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |\n|---|---:|---:|---:|---:|---:|\n${rows}`;
  }).join('\n\n');
  return `### ${name}\n\n${sections}`;
}).join('\n\n');

const markdown = `# EviLearn-Mem Retrieval Benchmark v0.3 — Run Report

Generated: ${output.generatedAt}

## Run configuration

- Dataset: \`${dataset.datasetId}\`
- Learners: ${dataset.learners.length}
- Episodes: ${episodes.length}
- Queries: ${dataset.queries.length}
- Concepts: ${dataset.concepts.length}
- Explicit curriculum edges: ${dataset.conceptEdges.length}
- Cutoff: ${cutoff}
- Top K: ${k}
- Warm-up: 1 pass per query and method (excluded from latency)
- Timed repeats: ${repeats} per query
- Embeddings: deterministic local feature hash; Gemini disabled

## Aggregate results

Values are mean ± sample standard deviation across query cases. Latency is averaged over timed repeats within each query, then summarized across queries.

| Method | nDCG@5 | Recall@5 | MRR | Precision@5 | Latency ms |
|---|---:|---:|---:|---:|---:|
${aggregateTable}

## Per-learner and query-type slices

These slices are descriptive summaries of the same 32 queries, not independent validation datasets.

${sliceTables}

## Interpretation guardrails

- These are synthetic diagnostic results, not evidence of educational effectiveness.
- All methods rank only the query learner's episodes.
- Hard negatives are synthetic distractors, not naturally occurring learner records.
- The no-curriculum-edges ablation removes explicit curriculum edges only; episode–concept links and graph propagation remain.
- Standard deviations are across query cases, not independent dataset samples.
- The dataset is small and manually labelled; do not claim statistical significance or general superiority.

## Per-query rankings

${queryTables}

## Reproduction

\`\`\`bash
npm run benchmark:retrieval:v0.3
\`\`\`

Optional timing repeats:

\`\`\`bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.3
\`\`\`

JSON report: \`benchmarks/evilearn-mem-benchmark-v0.3/reports/retrieval-v0.3-results.json\`
`;
await fs.writeFile(path.join(reportDir, 'retrieval-v0.3-results.md'), markdown);
console.log(markdown);
console.log(`JSON report: ${jsonPath}`);
