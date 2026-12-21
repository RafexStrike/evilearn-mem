import { readJsonl } from '../lib/jsonl.js';
const file=process.argv[2];
if(!file){console.error('Usage: node benchmark-longtutor/runners/inspect-schema.js <jsonl-file>');process.exit(2);}
const rows=await readJsonl(file);
const row=rows[0] ?? {};
function shape(v,depth=0){if(depth>3)return Array.isArray(v)?'array':typeof v;if(Array.isArray(v))return {type:'array',length:v.length,first:v.length?shape(v[0],depth+1):null};if(v&&typeof v==='object')return Object.fromEntries(Object.entries(v).map(([k,x])=>[k,shape(x,depth+1)]));return typeof v;}
console.log(JSON.stringify({file,rows:rows.length,firstRowShape:shape(row)},null,2));
