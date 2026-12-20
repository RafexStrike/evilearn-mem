import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { RetrievalService } from '../../src/services/retrieval-service.js';
import { evaluateRanking, summarize } from './evaluators/ranking.js';
import { rankBm25, rankBm25Dense, rankChronological, rankDenseHash } from './baselines/rankers.js';

const root=path.dirname(fileURLToPath(import.meta.url));
const dataset=JSON.parse(await fs.readFile(path.join(root,'datasets/retrieval-v0.2.json'),'utf8'));
const reportDir=path.join(root,'reports'); await fs.mkdir(reportDir,{recursive:true});
const now=dataset.evaluationCutoff;
const episodes=dataset.episodes.map(e=>({...e,eventIds:e.eventIds??[],misconceptionIds:e.misconceptionIds??[]}));
const baseState={episodes,concepts:dataset.concepts,conceptEdges:dataset.conceptEdges,events:[],misconceptions:[]};
const config={useGeminiEmbeddings:false,retrievalHalfLifeDays:90,pprDamping:0.8,pprIterations:50,pprTolerance:1e-6,
  retrievalTopK:5,retrievalCandidates:episodes.length,retrievalTokenBudget:10000,mmrLambda:1};
const makeStore=state=>({read:()=>structuredClone(state),transact:async()=>undefined});
const full=new RetrievalService({store:makeStore(baseState),config,gemini:{enabled:false}});
const noCurriculumGraph=new RetrievalService({store:makeStore({...baseState,conceptEdges:[]}),config,gemini:{enabled:false}});
const methods=[
 ['chronological',q=>rankChronological(episodes.filter(e=>e.learnerId===q.learnerId))],
 ['bm25',q=>rankBm25(q.text,episodes.filter(e=>e.learnerId===q.learnerId))],
 ['dense-hash',q=>rankDenseHash(q.text,episodes.filter(e=>e.learnerId===q.learnerId))],
 ['bm25+dense-hash',q=>rankBm25Dense(q.text,episodes.filter(e=>e.learnerId===q.learnerId))],
 ['full-evilearn-hybrid',async q=>(await full.retrieve({learnerId:q.learnerId,query:q.text,conceptIds:q.conceptIds,timestamp:now,topK:5,candidateLimit:episodes.length,tokenBudget:10000,mmrLambda:1})).results.map(x=>x.episodeId)],
 ['full-hybrid-no-curriculum-edges',async q=>(await noCurriculumGraph.retrieve({learnerId:q.learnerId,query:q.text,conceptIds:q.conceptIds,timestamp:now,topK:5,candidateLimit:episodes.length,tokenBudget:10000,mmrLambda:1})).results.map(x=>x.episodeId)]
];
const repeats=Number(process.env.BENCHMARK_REPEATS??5);
if(!Number.isInteger(repeats)||repeats<1||repeats>100) throw new Error('BENCHMARK_REPEATS must be an integer from 1 to 100.');
const results={};
for(const [name,rank] of methods){
  const rows=[];
  for(const q of dataset.queries){
    let rankedIds=[], timings=[];
    for(let i=0;i<repeats+1;i++){
      const t=performance.now(); rankedIds=await rank(q); const elapsed=performance.now()-t;
      if(i>0) timings.push(elapsed); // first pass is warm-up, not timed
    }
    const latencyMs=timings.reduce((a,b)=>a+b,0)/timings.length;
    rows.push({queryId:q.id,learnerId:q.learnerId,...evaluateRanking(rankedIds,q.relevant,5),latencyMs,rankedIds:rankedIds.slice(0,5)});
  }
  results[name]={summary:summarize(rows),queries:rows};
}
const output={
 benchmark:'EviLearn-Mem Retrieval Benchmark v0.2',generatedAt:new Date().toISOString(),
 dataset:{id:dataset.datasetId,version:dataset.version,learnerCount:dataset.learners.length,episodeCount:episodes.length,queryCount:dataset.queries.length,provenance:dataset.provenance},
 config:{k:5,warmupRuns:1,timedRepeatsPerQuery:repeats,embeddings:'deterministic local feature hash',geminiEmbeddings:false,cutoff:now},
 methods:results,
 notes:[
  'All ranking methods are restricted to the query learner’s episodes; cross-learner records are excluded before ranking.',
  'The no-curriculum-edges ablation removes dataset conceptEdges but retains episode-to-concept graph links and all other retrieval features. It estimates the contribution of explicit curriculum edges, not the total contribution of PPR.',
  'The full service still includes its fixed internal feature weights and MMR. This benchmark does not expose or retune those weights.',
  'Latency excludes one warm-up pass and averages the configured timed repeats for each query. It remains machine-dependent.'
 ]
};
const jsonPath=path.join(reportDir,'retrieval-v0.2-results.json');
await fs.writeFile(jsonPath,JSON.stringify(output,null,2)+'\n');
const fmt=x=>`${x.mean.toFixed(4)} ± ${x.sampleStdDev.toFixed(4)}`;
const names=Object.keys(results);
const markdown=`# EviLearn-Mem Retrieval Benchmark v0.2 — Run Report

Generated: ${output.generatedAt}

## Run configuration

- Dataset: \`${dataset.datasetId}\`
- Learners: ${dataset.learners.length}
- Episodes: ${episodes.length}
- Queries: ${dataset.queries.length}
- Cutoff: ${now}
- Top K: 5
- Warm-up: 1 pass per query and method (excluded from latency)
- Timed repeats: ${repeats} per query
- Embeddings: deterministic local feature hash; Gemini disabled

## Aggregate results

Values are mean ± sample standard deviation across query cases. Latency is the mean of timed repeats within each query, then summarized across queries.

| Method | nDCG@5 | Recall@5 | MRR | Precision@5 | Latency ms |
|---|---:|---:|---:|---:|---:|
${names.map(n=>{const s=results[n].summary;return `| ${n} | ${fmt(s.ndcgAtK)} | ${fmt(s.recallAtK)} | ${fmt(s.reciprocalRank)} | ${fmt(s.precisionAtK)} | ${fmt(s.latencyMs)} |`;}).join('\n')}

## Interpretation guardrails

- These are synthetic diagnostic results, not evidence of educational effectiveness.
- The full method is evaluated on learner-filtered candidates, as are the simple baselines.
- \`full-hybrid-no-curriculum-edges\` removes explicit curriculum edges only. It does not disable all graph propagation because episode–concept links remain.
- Standard deviations are across query cases, not independent dataset samples.
- The dataset is small and labels are manually authored; do not claim statistical significance or general superiority.

## Per-query rankings

${names.map(n=>`### ${n}\n\n| Query | Learner | nDCG@5 | Recall@5 | MRR | Top 5 IDs |\n|---|---|---:|---:|---:|---|\n${results[n].queries.map(r=>`| ${r.queryId} | ${r.learnerId} | ${r.ndcgAtK.toFixed(4)} | ${r.recallAtK.toFixed(4)} | ${r.reciprocalRank.toFixed(4)} | ${r.rankedIds.join(', ')} |`).join('\n')}`).join('\n\n')}

## Reproduction

\`\`\`bash
npm run benchmark:retrieval:v0.2
\`\`\`

Optional timing repeats:

\`\`\`bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.2
\`\`\`
`;
await fs.writeFile(path.join(reportDir,'retrieval-v0.2-results.md'),markdown);
console.log(markdown);
console.log(`JSON report: ${jsonPath}`);
