import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { JsonStore } from '../../src/storage/json-store.js';
import { MemoryService } from '../../src/services/memory-service.js';
import { RetrievalService } from '../../src/services/retrieval-service.js';
import { PolicyService } from '../../src/services/policy-service.js';
import { config as rootConfig } from '../../src/config.js';
import { readJsonl, writeJsonl, first } from '../lib/jsonl.js';
import { keyOf, getHistory, getCurrent, getQuestionText, normalizeInteraction, getGoldMemory, getGoldDiagnosis, getGoldContent } from '../adapters/longtutor.js';
import { rankBm25, rankNoHistory } from '../baselines/rankers.js';
import { summarize } from '../evaluators/metrics.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.resolve(here, '../../..');
const args = Object.fromEntries(process.argv.slice(2).map((v,i,a)=>v.startsWith('--')?[v.slice(2),a[i+1] && !a[i+1].startsWith('--')?a[i+1]:true]:null).filter(Boolean));
const input = args.input ?? 'data/XES3G5M/history_features_lastq.jsonl';
const goldFile = args.gold ?? 'data/XES3G5M/human_an_updated.jsonl';
const outputDir = path.resolve(args.out ?? 'benchmark-longtutor/reports/run');
const limit = args.limit ? Number(args.limit) : Infinity;
const goldRows = await readJsonl(goldFile);
const inputRows = await readJsonl(input);
const goldMap = new Map(goldRows.map(x=>[keyOf(x),x]).filter(([k])=>k));
const selected = inputRows.filter(x=>goldMap.has(keyOf(x))).slice(0,limit);
if (!selected.length) throw new Error(`No matching _key values between ${input} and ${goldFile}. Official LongTutor instructions say the first 1,000 XES3G5M history_features rows align with human_an_updated.jsonl; verify file versions and keys.`);

const results=[];
for (let i=0;i<selected.length;i++) {
  const row=selected[i], key=keyOf(row), gold=goldMap.get(key);
  const learnerId=`longtutor-${key}`;
  const tmp=path.join(outputDir,'stores',`${String(i).padStart(5,'0')}.json`);
  const store=await new JsonStore(tmp).init();
  const gemini={enabled:false, analyzeInteraction:async()=>null, embed:async()=>null};
  const cfg={...rootConfig,useGeminiExtraction:false,useGeminiTutor:false,useGeminiEmbeddings:false, retrievalTopK:8,retrievalCandidates:250,retrievalTokenBudget:1800};
  const memory=new MemoryService({store,config:cfg,gemini});
  const history=getHistory(row);
  for (let j=0;j<history.length;j++) {
    const event=normalizeInteraction(history[j],learnerId,j);
    if (event) await memory.ingestInteraction(event);
  }
  const state=store.read();
  const current=getCurrent(row);
  const currentText=getQuestionText(current) || getQuestionText(row);
  const goldMem=getGoldMemory(gold);
  const memoryCorrect=[], retrievals=[];
  const retrieval=new RetrievalService({store,config:cfg,gemini});
  for (const item of goldMem.slice(0,3)) {
    const q=String(item?.query ?? '');
    const res=await retrieval.retrieve({learnerId,query:q || currentText,topK:8,tokenBudget:1800});
    const retrievedText=res.results.map(x=>x.text || x.summary).join('\n');
    // The original benchmark evaluates answer generation, not ID recall. This harness reports
    // evidence availability separately and does not fabricate a natural-language answer.
    memoryCorrect.push(Boolean(q && retrievedText && q.split(/\s+/).some(t=>t.length>3 && retrievedText.toLowerCase().includes(t.toLowerCase()))));
    retrievals.push({query:q,episodeIds:res.results.map(x=>x.episodeId),evidence:res.results.map(x=>x.text)});
  }
  const beliefs=state.beliefs.sort((a,b)=>a.masteryProbability-b.masteryProbability);
  const diagnosisPred=beliefs.length ? (beliefs[0].masteryProbability<0.35?'Conceptual Gap':'Uncertain / needs review') : 'Insufficient history';
  const conceptId=first(current,['concept_id','conceptId','knowledge_component_id']) ?? state.concepts[0]?.id;
  let action=null;
  if (conceptId) action=await new PolicyService({store,gemini,config:cfg}).selectAction({learnerId,conceptId});
  results.push({_key:key,memoryCorrect,retrievals,diagnosisPred,diagnosisGold:getGoldDiagnosis(gold),teachingAction:action?.action ?? null,goldContentPresent:Boolean(getGoldContent(gold)),historyLength:history.length});
  if ((i+1)%25===0) console.log(`Processed ${i+1}/${selected.length}`);
}
await fs.mkdir(outputDir,{recursive:true});
await writeJsonl(path.join(outputDir,'predictions.jsonl'),results);
const summary=summarize(results);
summary.scope='EviLearn integration diagnostic; not an official LongTutor score';
summary.input=input; summary.gold=goldFile; summary.rows=results.length;
await fs.writeFile(path.join(outputDir,'summary.json'),JSON.stringify(summary,null,2));
await fs.writeFile(path.join(outputDir,'README.md'),`# Run summary\n\nThis is a deterministic EviLearn integration diagnostic. It is **not** a reproduction of the official LongTutor AI-tutor evaluation.\n\n- Samples: ${results.length}\n- Input: \`${input}\`\n- Gold: \`${goldFile}\`\n- Memory evidence overlap: ${summary.memory.accuracy ?? 'n/a'}\n- Diagnosis exact accuracy: ${summary.diagnosis.exactAccuracy ?? 'n/a'}\n\nTeaching-action and content metrics are not compared to the LongTutor gold response. See the benchmark README for validity limits.\n`);
console.log(JSON.stringify(summary,null,2));
