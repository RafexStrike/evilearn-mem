export const clamp = (x, min = 0, max = 1) => Math.max(min, Math.min(max, Number.isFinite(x) ? x : min));
export const sigmoid = (x) => 1 / (1 + Math.exp(-Math.max(-30, Math.min(30, x))));
export const safeDivide = (a, b, fallback = 0) => Math.abs(b) < 1e-12 ? fallback : a / b;

export function cosineSimilarity(a = [], b = []) {
  const n = Math.min(a.length, b.length);
  if (!n) return 0;
  let dot = 0, aa = 0, bb = 0;
  for (let i = 0; i < n; i++) {
    const x = Number(a[i]) || 0;
    const y = Number(b[i]) || 0;
    dot += x * y;
    aa += x * x;
    bb += y * y;
  }
  if (aa === 0 || bb === 0) return 0;
  return clamp(dot / Math.sqrt(aa * bb), -1, 1);
}

export function minMaxNormalize(values) {
  if (!values.length) return [];
  const min = Math.min(...values), max = Math.max(...values);
  if (max - min < 1e-12) return values.map(() => max > 0 ? 1 : 0);
  return values.map(v => clamp((v - min) / (max - min)));
}

export function binaryEntropy(p) {
  const x = clamp(p, 1e-12, 1 - 1e-12);
  return -(x * Math.log(x) + (1 - x) * Math.log(1 - x));
}

export function normalizedConfidence(p) {
  return clamp(1 - binaryEntropy(p) / Math.log(2));
}

export function daysBetween(older, newer = new Date().toISOString()) {
  const a = new Date(older).getTime();
  const b = new Date(newer).getTime();
  if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
  return Math.max(0, (b - a) / 86_400_000);
}

export function exponentialRetention(days, halfLifeDays) {
  if (halfLifeDays <= 0) return 0;
  return Math.exp(-Math.LN2 * Math.max(0, days) / halfLifeDays);
}

export function stableHash(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}
