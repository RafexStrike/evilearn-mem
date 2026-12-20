import { config } from './config.js';
import { JsonStore } from './storage/json-store.js';
import { GeminiService } from './integrations/gemini.js';
import { MemoryService } from './services/memory-service.js';
import { RetrievalService } from './services/retrieval-service.js';
import { PolicyService } from './services/policy-service.js';
import { ConsolidationService } from './services/consolidation-service.js';
import { createServer } from './api/server.js';

export async function createApplication(overrides = {}) {
  const appConfig = { ...config, ...overrides.config };
  const store = overrides.store ?? await new JsonStore(appConfig.dataFile).init();
  const gemini = overrides.gemini ?? new GeminiService(appConfig);
  const memory = new MemoryService({ store, config: appConfig, gemini });
  const retrieval = new RetrievalService({ store, config: appConfig, gemini });
  const policy = new PolicyService({ store, config: appConfig, gemini });
  const consolidation = new ConsolidationService({ store, config: appConfig });
  const server = createServer({ memory, retrieval, policy, consolidation, store, config: appConfig });
  return { config: appConfig, store, gemini, memory, retrieval, policy, consolidation, server };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const app = await createApplication();
  app.server.listen(app.config.port, app.config.host, () => {
    console.log(`EviLearn-Mem listening on http://${app.config.host}:${app.config.port}`);
    console.log(`Data file: ${app.config.dataFile}`);
    console.log(`Gemini: ${app.config.geminiApiKey ? app.config.geminiModel : 'disabled (local algorithms active)'}`);
  });
}
