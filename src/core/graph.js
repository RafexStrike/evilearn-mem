import { clamp, daysBetween, exponentialRetention } from './math.js';

/**
 * Sparse adjacency-list Personalized PageRank.
 * Edges are directed. Add a reverse edge explicitly when the relation is traversable both ways.
 */
export function personalizedPageRank({ nodes, edges, seeds, damping = 0.8, iterations = 50, tolerance = 1e-6 }) {
  const ids = [...new Set([...nodes, ...edges.flatMap(e => [e.source, e.target])])];
  const index = new Map(ids.map((id, i) => [id, i]));
  const outgoing = ids.map(() => []);
  const outWeight = new Array(ids.length).fill(0);
  for (const edge of edges) {
    const i = index.get(edge.source), j = index.get(edge.target);
    if (i === undefined || j === undefined) continue;
    const weight = Math.max(0, Number(edge.weight ?? 1));
    if (weight <= 0) continue;
    outgoing[i].push([j, weight]);
    outWeight[i] += weight;
  }
  const seed = new Array(ids.length).fill(0);
  let seedTotal = 0;
  for (const [id, raw] of Object.entries(seeds ?? {})) {
    const i = index.get(id);
    const value = Math.max(0, Number(raw) || 0);
    if (i !== undefined && value > 0) { seed[i] += value; seedTotal += value; }
  }
  if (seedTotal === 0) return new Map();
  for (let i = 0; i < seed.length; i++) seed[i] /= seedTotal;
  let rank = [...seed];
  const alpha = clamp(damping, 0, 0.99);
  for (let step = 0; step < iterations; step++) {
    const next = seed.map(v => (1 - alpha) * v);
    let danglingMass = 0;
    for (let i = 0; i < ids.length; i++) {
      if (outWeight[i] === 0) { danglingMass += rank[i]; continue; }
      for (const [j, weight] of outgoing[i]) next[j] += alpha * rank[i] * weight / outWeight[i];
    }
    if (danglingMass > 0) for (let i = 0; i < next.length; i++) next[i] += alpha * danglingMass * seed[i];
    const diff = next.reduce((sum, v, i) => sum + Math.abs(v - rank[i]), 0);
    rank = next;
    if (diff < tolerance) break;
  }
  return new Map(ids.map((id, i) => [id, rank[i]]));
}

export function buildLearnerGraph(state, learnerId, now = new Date().toISOString(), halfLifeDays = 90) {
  const nodes = [];
  const edges = [];
  const queryTime = new Date(now).getTime();
  const activeEpisodes = state.episodes.filter(e => e.learnerId === learnerId && e.status === 'active' && new Date(e.updatedAt).getTime() <= queryTime);
  for (const concept of state.concepts) nodes.push(`concept:${concept.id}`);
  for (const episode of activeEpisodes) {
    const eNode = `episode:${episode.id}`;
    nodes.push(eNode);
    const retention = exponentialRetention(daysBetween(episode.updatedAt, now), halfLifeDays);
    for (const conceptId of episode.conceptIds ?? []) {
      const cNode = `concept:${conceptId}`;
      nodes.push(cNode);
      edges.push({ source: eNode, target: cNode, weight: 1.2 * retention, type: 'mentions' });
      edges.push({ source: cNode, target: eNode, weight: 1.2 * retention, type: 'evidenced_by' });
    }
    if (episode.previousEpisodeId && activeEpisodes.some(e => e.id === episode.previousEpisodeId)) {
      edges.push({ source: eNode, target: `episode:${episode.previousEpisodeId}`, weight: 0.5 * retention, type: 'temporal' });
    }
  }
  for (const edge of state.conceptEdges) {
    const relationMultiplier = edge.type === 'prerequisite_of' ? 0.75 : 0.55;
    edges.push({ source: `concept:${edge.source}`, target: `concept:${edge.target}`, weight: (edge.weight ?? 1) * relationMultiplier, type: edge.type });
    if (edge.bidirectional) edges.push({ source: `concept:${edge.target}`, target: `concept:${edge.source}`, weight: (edge.weight ?? 1) * relationMultiplier, type: edge.type });
  }
  return { nodes, edges };
}
