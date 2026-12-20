import fs from 'node:fs/promises';
import path from 'node:path';
import { convertLoCoMo } from '../adapters/locomo.js';
import { convertLongMemEval } from '../adapters/longmemeval.js';
import { convertMemoryAgentBench } from '../adapters/memoryagentbench.js';
import { validateCanonical } from '../lib/normalize.js';

const [kind, inputPath, outputPath] = process.argv.slice(2);
if (!['locomo','longmemeval','memoryagentbench'].includes(kind) || !inputPath || !outputPath) {
  console.error('Usage: node cli/convert.js <locomo|longmemeval|memoryagentbench> <input.json|jsonl> <output.json>'); process.exit(2);
}
const raw = await fs.readFile(inputPath, 'utf8');
const parsed = inputPath.endsWith('.jsonl') ? raw.split(/\r?\n/).filter(Boolean).map(x=>JSON.parse(x)) : JSON.parse(raw);
const rows = Array.isArray(parsed) ? parsed : [parsed];
const data = kind === 'locomo' ? convertLoCoMo(parsed) : kind === 'longmemeval' ? convertLongMemEval(rows) : convertMemoryAgentBench(rows);
const errors = validateCanonical(data);
if (errors.length) { console.error(errors.join('\n')); process.exit(1); }
await fs.mkdir(path.dirname(path.resolve(outputPath)), { recursive: true });
await fs.writeFile(outputPath, JSON.stringify(data, null, 2));
console.log(JSON.stringify({ benchmark: data.benchmark, episodes: data.episodes.length, queries: data.queries.length, output: outputPath, notes: data.conversionNotes }, null, 2));
