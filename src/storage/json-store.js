import fs from 'node:fs/promises';
import path from 'node:path';

export function emptyState() {
  return {
    schemaVersion: 1,
    events: [],
    episodes: [],
    concepts: [],
    conceptEdges: [],
    beliefs: [],
    misconceptions: [],
    interventions: [],
    interventionOutcomes: [],
    consolidationRuns: [],
    policyBandit: null,
    metadata: { createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }
  };
}

export class JsonStore {
  constructor(filePath) {
    this.filePath = filePath;
    this.state = emptyState();
    this.writeQueue = Promise.resolve();
  }

  async init() {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const loaded = JSON.parse(raw);
      this.state = { ...emptyState(), ...loaded };
      for (const key of Object.keys(emptyState())) if (!Array.isArray(this.state[key]) && Array.isArray(emptyState()[key])) this.state[key] = [];
    } catch (error) {
      if (error.code !== 'ENOENT') throw new Error(`Cannot read data file: ${error.message}`);
      await this.#persist(this.state);
    }
    return this;
  }

  read() {
    return structuredClone(this.state);
  }

  async transact(mutator) {
    const run = async () => {
      const draft = structuredClone(this.state);
      const result = await mutator(draft);
      draft.metadata.updatedAt = new Date().toISOString();
      await this.#persist(draft);
      this.state = draft;
      return result;
    };
    const current = this.writeQueue.then(run, run);
    this.writeQueue = current.then(() => undefined, () => undefined);
    return current;
  }

  async #persist(state) {
    const tempFile = `${this.filePath}.${process.pid}.tmp`;
    await fs.writeFile(tempFile, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 });
    await fs.rename(tempFile, this.filePath);
  }
}
