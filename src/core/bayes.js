import { clamp, daysBetween, exponentialRetention, normalizedConfidence } from './math.js';

export const DEFAULT_BKT = Object.freeze({ guess: 0.20, slip: 0.10, learningRate: 0.12, priorMastery: 0.25 });

/**
 * A small Bayesian knowledge-state update.
 * The stored value is a probability estimate, not a ground-truth diagnosis.
 */
export function predictBeliefBeforeEvidence(belief, now = new Date().toISOString(), halfLifeDays = 180) {
  const prior = clamp(belief?.priorMastery ?? DEFAULT_BKT.priorMastery, 0.01, 0.99);
  const current = clamp(belief?.masteryProbability ?? prior, 0.001, 0.999);
  const elapsedDays = daysBetween(belief?.updatedAt ?? now, now);
  const retention = exponentialRetention(elapsedDays, halfLifeDays);
  return clamp(prior + (current - prior) * retention, 0.001, 0.999);
}

export function updateMasteryBelief(existing, observation, options = {}) {
  const now = options.now ?? observation.timestamp ?? new Date().toISOString();
  const params = { ...DEFAULT_BKT, ...(options.params ?? {}) };
  const prior = clamp(existing?.priorMastery ?? params.priorMastery, 0.01, 0.99);
  const predicted = predictBeliefBeforeEvidence(existing ?? { priorMastery: prior, masteryProbability: prior, updatedAt: now }, now, options.halfLifeDays ?? 180);
  const correct = Boolean(observation.correct);
  const hinted = Number(observation.hintCount ?? 0) > 0;
  const confidence = clamp(observation.evidenceQuality ?? (hinted ? 0.65 : 1), 0.1, 1);
  const guess = clamp(params.guess, 0.001, 0.95);
  const slip = clamp(params.slip, 0.001, 0.95);

  const pObsGivenMastered = correct ? 1 - slip : slip;
  const pObsGivenNotMastered = correct ? guess : 1 - guess;
  const numerator = pObsGivenMastered * predicted;
  const denominator = numerator + pObsGivenNotMastered * (1 - predicted);
  const posterior = clamp(denominator > 0 ? numerator / denominator : predicted, 0.001, 0.999);

  // Learning transition: even a wrong answer can provide learning, but less than a correct attempt.
  const learningRate = clamp(params.learningRate * (correct ? 1 : 0.35) * confidence, 0, 0.5);
  const learned = clamp(posterior + (1 - posterior) * learningRate, 0.001, 0.999);
  const evidenceCount = (existing?.evidenceCount ?? 0) + confidence;
  const correctCount = (existing?.correctEvidence ?? 0) + (correct ? confidence : 0);

  return {
    learnerId: observation.learnerId,
    conceptId: observation.conceptId,
    priorMastery: prior,
    masteryProbability: learned,
    uncertainty: 1 - normalizedConfidence(learned),
    confidence: normalizedConfidence(learned),
    evidenceCount,
    correctEvidence: correctCount,
    wrongEvidence: (existing?.wrongEvidence ?? 0) + (correct ? 0 : confidence),
    lastEvidenceAt: now,
    updatedAt: now,
    lastOutcome: correct ? 'correct' : 'incorrect',
    lastItemId: observation.itemId ?? null,
    source: observation.source ?? 'interaction'
  };
}

/** Bayesian hypothesis update for a named misconception candidate. */
export function updateMisconceptionBelief(existing, evidence, options = {}) {
  const prior = clamp(existing?.probability ?? options.prior ?? 0.05, 0.001, 0.999);
  const strength = clamp(evidence.strength ?? 0.3, 0.05, 0.99);
  const supports = evidence.supportsHypothesis !== false;
  // Strength is mapped to a likelihood ratio. This is an explicit, tunable heuristic until annotated data is available.
  const likelihoodRatio = supports ? (1 + 18 * strength) : (1 / (1 + 18 * strength));
  const priorOdds = prior / (1 - prior);
  const posteriorOdds = priorOdds * likelihoodRatio;
  const probability = clamp(posteriorOdds / (1 + posteriorOdds), 0.001, 0.999);
  const count = (existing?.evidenceCount ?? 0) + 1;
  let status = 'provisional';
  if (probability >= (options.confirmThreshold ?? 0.85) && count >= 2) status = 'confirmed';
  if (probability <= (options.rejectThreshold ?? 0.15) && count >= 2) status = 'rejected';
  return {
    learnerId: evidence.learnerId,
    misconceptionId: evidence.misconceptionId,
    conceptId: evidence.conceptId ?? null,
    label: evidence.label ?? existing?.label ?? evidence.misconceptionId,
    probability,
    uncertainty: 1 - normalizedConfidence(probability),
    evidenceCount: count,
    status,
    evidenceIds: [...new Set([...(existing?.evidenceIds ?? []), evidence.eventId].filter(Boolean))],
    lastEvidenceAt: evidence.timestamp ?? new Date().toISOString(),
    supportingEvidence: supports ? (existing?.supportingEvidence ?? 0) + 1 : (existing?.supportingEvidence ?? 0),
    contradictingEvidence: supports ? (existing?.contradictingEvidence ?? 0) : (existing?.contradictingEvidence ?? 0) + 1
  };
}
