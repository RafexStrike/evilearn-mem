function norm(s) { return String(s ?? '').trim().replace(/\s+/g,' ').toLowerCase(); }
export function exactAnswerMatch(pred, gold) { return norm(pred) === norm(gold); }
export function macroF1(gold, pred) {
  const labels = [...new Set([...gold, ...pred])];
  if (!labels.length) return 0;
  return labels.reduce((sum,l)=>{
    const tp=gold.filter((x,i)=>x===l && pred[i]===l).length;
    const pc=pred.filter(x=>x===l).length, gc=gold.filter(x=>x===l).length;
    const p=pc?tp/pc:0, r=gc?tp/gc:0;
    return sum + (p+r ? 2*p*r/(p+r) : 0);
  },0)/labels.length;
}
export function summarize(rows) {
  const n=rows.length;
  const mem=rows.flatMap(r=>r.memoryCorrect ?? []);
  const diag=rows.filter(r=>r.diagnosisPred && r.diagnosisGold);
  return {
    samples:n,
    memory:{correct:mem.filter(Boolean).length,total:mem.length,accuracy:mem.length?mem.filter(Boolean).length/mem.length: null},
    diagnosis:{exactAccuracy:diag.length?diag.filter(r=>norm(r.diagnosisPred)===norm(r.diagnosisGold)).length/diag.length:null,macroF1:macroF1(diag.map(r=>norm(r.diagnosisGold)),diag.map(r=>norm(r.diagnosisPred)))},
    content:{rougeL:null,judgeScores:null,note:'Not computed by this deterministic harness; use the official LLM-as-judge evaluator for the paper metric.'}
  };
}
