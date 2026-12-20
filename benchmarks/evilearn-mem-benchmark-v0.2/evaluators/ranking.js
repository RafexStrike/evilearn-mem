export function dcg(grades, k) {
  return grades.slice(0,k).reduce((s,g,i)=>s+(2**g-1)/Math.log2(i+2),0);
}
export function evaluateRanking(rankedIds, relevance, k=5) {
  const top=rankedIds.slice(0,k);
  const relevant=Object.entries(relevance).filter(([,g])=>g>0).map(([id])=>id);
  const hits=top.filter(id=>(relevance[id]??0)>0).length;
  const first=rankedIds.findIndex(id=>(relevance[id]??0)>0);
  const ideal=Object.values(relevance).sort((a,b)=>b-a);
  const idealDcg=dcg(ideal,k);
  return {
    recallAtK: relevant.length ? hits/relevant.length : 0,
    precisionAtK: k ? hits/k : 0,
    reciprocalRank: first>=0 ? 1/(first+1) : 0,
    ndcgAtK: idealDcg ? dcg(top.map(id=>relevance[id]??0),k)/idealDcg : 0
  };
}
export function summarize(rows) {
  const keys=['recallAtK','precisionAtK','reciprocalRank','ndcgAtK','latencyMs'];
  return Object.fromEntries(keys.map(key=>{
    const xs=rows.map(r=>r[key]), mean=xs.reduce((a,b)=>a+b,0)/Math.max(1,xs.length);
    const variance=xs.length>1?xs.reduce((s,x)=>s+(x-mean)**2,0)/(xs.length-1):0;
    return [key,{mean,sampleStdDev:Math.sqrt(variance),n:xs.length}];
  }));
}
