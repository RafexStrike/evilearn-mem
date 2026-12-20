import fs from 'node:fs';
import path from 'node:path';

function loadDotEnv(file = path.resolve(process.cwd(), '.env')) {
  if (!fs.existsSync(file)) return;
  const content = fs.readFileSync(file, 'utf8');
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const i = trimmed.indexOf('=');
    if (i < 0) continue;
    const key = trimmed.slice(0, i).trim();
    let value = trimmed.slice(i + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    if (process.env[key] === undefined) process.env[key] = value;
  }
}

const bool = (v, fallback = false) => v === undefined ? fallback : ['1', 'true', 'yes', 'on'].includes(String(v).toLowerCase());
const num = (v, fallback) => Number.isFinite(Number(v)) ? Number(v) : fallback;

loadDotEnv();

export const config = Object.freeze({
  host: process.env.HOST || '127.0.0.1',
  port: num(process.env.PORT, 5050),
  dataFile: path.resolve(process.cwd(), process.env.DATA_FILE || './data/evilearn.json'),
  geminiApiKey: process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '',
  geminiModel: process.env.GEMINI_MODEL || 'gemini-3.1-flash-lite',
  useGeminiExtraction: bool(process.env.USE_GEMINI_EXTRACTION),
  useGeminiTutor: bool(process.env.USE_GEMINI_TUTOR),
  useGeminiEmbeddings: bool(process.env.USE_GEMINI_EMBEDDINGS),
  embeddingModel: process.env.GEMINI_EMBEDDING_MODEL || 'gemini-embedding-2',
  embeddingDimensions: num(process.env.EMBEDDING_DIMENSIONS, 768),
  episodeMaxEvents: num(process.env.EPISODE_MAX_EVENTS, 5),
  episodeGapMinutes: num(process.env.EPISODE_GAP_MINUTES, 30),
  beliefHalfLifeDays: num(process.env.BELIEF_HALF_LIFE_DAYS, 180),
  retrievalHalfLifeDays: num(process.env.RETRIEVAL_HALF_LIFE_DAYS, 90),
  pprDamping: num(process.env.PPR_DAMPING, 0.8),
  pprIterations: num(process.env.PPR_ITERATIONS, 50),
  pprTolerance: num(process.env.PPR_TOLERANCE, 1e-6),
  retrievalCandidates: num(process.env.RETRIEVAL_CANDIDATES, 40),
  retrievalTopK: num(process.env.RETRIEVAL_TOP_K, 8),
  retrievalTokenBudget: num(process.env.RETRIEVAL_TOKEN_BUDGET, 1800),
  mmrLambda: num(process.env.MMR_LAMBDA, 0.72),
  consolidationArchiveThreshold: num(process.env.CONSOLIDATION_ARCHIVE_THRESHOLD, 0.12)
});
