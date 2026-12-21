import fs from 'node:fs/promises';
export async function readJsonl(file) {
  const raw = await fs.readFile(file, 'utf8');
  return raw.split(/\r?\n/).filter(x => x.trim()).map((line, i) => {
    try { return JSON.parse(line); } catch (e) { throw new Error(`${file}:${i + 1}: ${e.message}`); }
  });
}
export async function writeJsonl(file, rows) {
  await fs.mkdir(new URL('.', `file://${file}`).pathname, { recursive: true }).catch(()=>{});
  await fs.writeFile(file, rows.map(x => JSON.stringify(x)).join('\n') + (rows.length ? '\n' : ''), 'utf8');
}
export function first(obj, keys, fallback = undefined) {
  for (const k of keys) if (obj?.[k] !== undefined && obj[k] !== null) return obj[k];
  return fallback;
}
export function asText(v) { return typeof v === 'string' ? v : (v == null ? '' : JSON.stringify(v)); }
