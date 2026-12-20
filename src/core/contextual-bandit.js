/**
 * Optional LinUCB contextual bandit.
 * This is an experimental policy component. Keep it disabled until outcomes are collected safely.
 */
function identity(n) { return Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => i === j ? 1 : 0)); }
function matVec(A, x) { return A.map(row => row.reduce((sum, value, i) => sum + value * x[i], 0)); }
function dot(a, b) { return a.reduce((sum, value, i) => sum + value * b[i], 0); }
function invert(matrix) {
  const n = matrix.length;
  const a = matrix.map((row, i) => [...row, ...identity(n)[i]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    for (let row = col + 1; row < n; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row;
    if (Math.abs(a[pivot][col]) < 1e-10) throw new Error('Singular bandit matrix.');
    [a[col], a[pivot]] = [a[pivot], a[col]];
    const divisor = a[col][col];
    for (let j = 0; j < 2 * n; j++) a[col][j] /= divisor;
    for (let row = 0; row < n; row++) {
      if (row === col) continue;
      const factor = a[row][col];
      for (let j = 0; j < 2 * n; j++) a[row][j] -= factor * a[col][j];
    }
  }
  return a.map(row => row.slice(n));
}

export const banditContext = ({ mastery = 0.5, uncertainty = 1, misconceptionProbability = 0, prerequisiteGap = 0, evidenceCount = 0 }) => [
  1, mastery, uncertainty, misconceptionProbability, prerequisiteGap, Math.log1p(Math.max(0, evidenceCount)) / 5
];

export class LinUCB {
  constructor(actions, dimension = 6, exploration = 0.15) {
    this.actions = actions;
    this.dimension = dimension;
    this.exploration = exploration;
    this.models = Object.fromEntries(actions.map(action => [action, { A: identity(dimension), b: new Array(dimension).fill(0), pulls: 0 }]));
  }

  scores(context, allowedActions = this.actions) {
    const x = context.length === this.dimension ? context : [...context].slice(0, this.dimension);
    return allowedActions.map(action => {
      const model = this.models[action];
      const inv = invert(model.A);
      const theta = matVec(inv, model.b);
      const mean = dot(theta, x);
      const uncertainty = Math.sqrt(Math.max(0, dot(x, matVec(inv, x))));
      return { action, score: mean + this.exploration * uncertainty, mean, uncertainty };
    }).sort((a, b) => b.score - a.score);
  }

  select(context, allowedActions = this.actions) {
    return this.scores(context, allowedActions)[0] ?? null;
  }

  update(action, context, reward) {
    const model = this.models[action];
    if (!model) throw new Error(`Unknown bandit action: ${action}`);
    const x = context.length === this.dimension ? context : [...context].slice(0, this.dimension);
    for (let i = 0; i < this.dimension; i++) {
      model.b[i] += clampReward(reward) * x[i];
      for (let j = 0; j < this.dimension; j++) model.A[i][j] += x[i] * x[j];
    }
    model.pulls++;
  }

  export() { return structuredClone({ actions: this.actions, dimension: this.dimension, exploration: this.exploration, models: this.models }); }
  static from(data) {
    const instance = new LinUCB(data.actions, data.dimension, data.exploration);
    instance.models = structuredClone(data.models);
    return instance;
  }
}
function clampReward(x) { return Math.max(-1, Math.min(1, Number(x) || 0)); }
