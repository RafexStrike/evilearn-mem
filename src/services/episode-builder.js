import { randomUUID } from 'node:crypto';
import { makeEpisodeText, hashedEmbedding } from '../core/text.js';

function intersects(a = [], b = []) {
  const set = new Set(a);
  return b.some(x => set.has(x));
}

export function addInteractionToEpisode(state, event, config, summary = null, strategy = null) {
  const maxEvents = config.episodeMaxEvents ?? 5;
  const gapMs = (config.episodeGapMinutes ?? 30) * 60_000;
  const conceptIds = event.conceptIds ?? [];
  const latest = [...state.episodes]
    .filter(e => e.learnerId === event.learnerId && e.status === 'active')
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];

  let episode = null;
  if (latest) {
    const lastTime = new Date(latest.updatedAt).getTime();
    const currentTime = new Date(event.timestamp).getTime();
    const sameSession = !event.sessionId || !latest.sessionId || event.sessionId === latest.sessionId;
    const sameTask = !event.taskId || !latest.taskId || event.taskId === latest.taskId;
    const sameConcept = conceptIds.length === 0 || latest.conceptIds.length === 0 || intersects(conceptIds, latest.conceptIds);
    const withinGap = Number.isFinite(lastTime) && Number.isFinite(currentTime) && currentTime >= lastTime && currentTime - lastTime <= gapMs;
    if (sameSession && sameTask && sameConcept && withinGap && latest.eventIds.length < maxEvents) episode = latest;
  }

  if (!episode) {
    episode = {
      id: randomUUID(),
      learnerId: event.learnerId,
      sessionId: event.sessionId ?? null,
      taskId: event.taskId ?? null,
      title: event.taskTitle ?? event.question?.slice(0, 90) ?? 'Learning episode',
      summary: summary ?? '',
      strategy: strategy ?? null,
      eventIds: [],
      conceptIds: [],
      conceptNames: [],
      createdAt: event.timestamp,
      updatedAt: event.timestamp,
      retrievalCount: 0,
      instructionalImportance: Number(event.instructionalImportance ?? 0.5),
      novelty: Number(event.novelty ?? 0.5),
      transferEvidence: 0,
      redundancy: 0,
      status: 'active',
      embedding: []
    };
    state.episodes.push(episode);
    const previous = [...state.episodes]
      .filter(e => e.learnerId === event.learnerId && e.id !== episode.id)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))[0];
    if (previous) episode.previousEpisodeId = previous.id;
  }

  episode.eventIds.push(event.id);
  episode.conceptIds = [...new Set([...episode.conceptIds, ...conceptIds])];
  episode.conceptNames = [...new Set([...episode.conceptNames, ...(event.concepts ?? []).map(c => typeof c === 'string' ? c : c.name).filter(Boolean)])];
  episode.updatedAt = event.timestamp;
  if (summary) episode.summary = [episode.summary, summary].filter(Boolean).join(' ').slice(0, 1600);
  if (strategy) episode.strategy = strategy;
  const linkedEvents = state.events.filter(e => episode.eventIds.includes(e.id));
  const text = makeEpisodeText(episode, linkedEvents);
  episode.text = text;
  if (!episode.embedding?.length) episode.embedding = hashedEmbedding(text);
  else if (linkedEvents.length > 1) episode.embedding = hashedEmbedding(text);
  return episode;
}
