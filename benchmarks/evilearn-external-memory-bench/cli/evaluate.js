import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RetrievalService } from '../../../src/services/retrieval-service.js';
import { rankBm25, rankDenseHash, rankChronological } from '../lib/rankers.js';
import { scoreRanking, summarize } from '../lib/metrics.js';

const [datasetPath, outDir = 'benchmarks/external-memory/reports'] = process.argv.slice(2);
if (!datasetPath) { console.error('Usage: node cli/evaluate.js <canonical-dataset.json> [report-directory]'); process.exit(2); }
const data = JSON.parse(await fs.readFile(datasetPath, 'utf8'));
const episodes = data.episodes.map(e=>({...e, status:e.status ?? 'active', eventIds:e.eventIds ?? [], misconceptionIds:e.misconceptionIds ?? []}));
const makeStore = () => ({ read: () => ({ episodes, concepts: [], conceptEdges: [], events: [], misconceptions: [] }), transact: async () => {} });
const config = { useGeminiEmbeddings:false, retrievalHalfLifeDays:90, pprDamping:0.8, pprIterations:50, pprTolerance:1e-6, retrievalTopK:5, retrievalCandidates:episodes.length, retrievalTokenBudget:10000, mmrLambda:1 };
const evilearn = new RetrievalService({ store:makeStore(), config, gemini:{enabled:false} });
const k = Number(process.env.TOP_K ?? 5);
const repeats = Number(process.env.BENCHMARK_REPEATS ?? 3);
if (!Number.isInteger(k) || k < 1 || !Number.isInteger(repeats) || repeats < 1 || repeats > 100) throw new Error('TOP_K must be >=1; BENCHMARK_REPEATS must be 1..100.');
const methods = {
  chronological: q => rankChronological(episodes.filter(e=>e.learnerId===q.learnerId)),
  bm25: q => rankBm25(q.text, episodes.filter(e=>e.learnerId===q.learnerId)),
  'dense-hash': q => rankDenseHash(q.text, episodes.filter(e=>e.learnerId===q.learnerId)),
  'evilearn-hybrid': async q => (await evilearn.retrieve({ learnerId:q.learnerId, query:q.text, conceptIds:[], timestamp:q.timestamp, topK:k, candidateLimit:episodes.length, tokenBudget:10000, mmrLambda:1 })).results.map(r=>r.episodeId)
};
const results = {};
for (const [name, rank] of Object.entries(methods)) {
  const rows=[];
  for (const q of data.queries) {
    await rank(q); // warm-up, excluded
    const trials=[]; let ids=[];
    for(let r=0;r<repeats;r++) { const start=performance.now(); ids=await rank(q); trials.push(performance.now()-start); }
    const latencyMs=trials.reduce((a,b)=>a+b,0)/trials.length;
    rows.push({ queryId:q.id, category:q.category, ...scoreRanking(ids,q.relevant,k), latencyMs, rankedIds:ids.slice(0,k) });
  }
  results[name]={summary:summarize(rows),queries:rows};
}
const report={ benchmark:data.benchmark, generatedAt:new Date().toISOString(), dataset:{episodeCount:episodes.length,queryCount:data.queries.length}, settings:{k,repeats,embedding:'local deterministic feature hashing',llmCalls:0}, methods:results, conversionNotes:data.conversionNotes };
await fs.mkdir(outDir,{recursive:true});
const stem=path.basename(datasetPath).replace(/\.json$/,'');
await fs.writeFile(path.join(outDir,`${stem}-results.json`),JSON.stringify(report,null,2));
const md=[`# ${data.benchmark} — Retrieval evaluation`,``,`Episodes: ${episodes.length} | Queries: ${data.queries.length} | k=${k} | timed repeats=${repeats}`,``,`No LLM calls were made. Results evaluate retrieval evidence IDs, not answer generation.`,``,`| Method | Recall@${k} | Precision@${k} | MRR | nDCG@${k} | Mean latency (ms) |`,`|---|---:|---:|---:|---:|---:|`,...Object.entries(results).map(([n,v])=>`| ${n} | ${v.summary.recallAtK.toFixed(4)} | ${v.summary.precisionAtK.toFixed(4)} | ${v.summary.reciprocalRank.toFixed(4)} | ${v.summary.ndcgAtK.toFixed(4)} | ${v.summary.latencyMs.toFixed(3)} |`),``,`## Interpretation warnings`,``,`- The adapter's evidence mapping determines the meaning of relevance. Review conversion notes before comparing scores.`,`- LoCoMo QA evidence and LongMemEval evidence are not necessarily equivalent granularities.`,`- MemoryAgentBench native task formats require a task-specific mapping into the documented normalized input.`,`- These are retrieval-only results. They are not the original benchmarks' end-to-end scores.`].join('\n');
await fs.writeFile(path.join(outDir,`${stem}-results.md`),md);
console.log(md);
