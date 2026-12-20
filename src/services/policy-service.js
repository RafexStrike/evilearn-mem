import { randomUUID } from 'node:crypto';
import { banditContext, LinUCB } from '../core/contextual-bandit.js';
import { predictBeliefBeforeEvidence } from '../core/bayes.js';
import { clamp, normalizedConfidence } from '../core/math.js';

const ACTIONS = ['prerequisite_review', 'worked_example', 'socratic_prompt', 'hint', 'targeted_practice', 'advance'];

function latestBelief(state, learnerId, conceptId) {
  return state.beliefs.find(b => b.learnerId === learnerId && b.conceptId === conceptId) ?? {
    learnerId, conceptId, masteryProbability: 0.25, uncertainty: 1, confidence: 0, evidenceCount: 0
  };
}

function actionPrior(action, { mastery, uncertainty, misconception, prerequisiteGap }) {
  const values = {
    prerequisite_review: prerequisiteGap > 0.25 ? 0.78 : 0.12,
    worked_example: misconception > 0.55 ? 0.82 : (mastery < 0.45 ? 0.48 : 0.15),
    socratic_prompt: uncertainty > 0.55 ? 0.78 : (misconception > 0.35 ? 0.60 : 0.30),
    hint: mastery >= 0.25 && mastery <= 0.75 ? 0.62 : 0.25,
    targeted_practice: mastery >= 0.45 && mastery < 0.88 ? 0.72 : 0.20,
    advance: mastery >= 0.85 && uncertainty < 0.35 ? 0.88 : 0.02
  };
  const cost = { prerequisite_review: 0.20, worked_example: 0.24, socratic_prompt: 0.12, hint: 0.08, targeted_practice: 0.18, advance: 0.02 }[action];
  const risk = action === 'advance' && mastery < 0.8 ? 0.5 : action === 'hint' && misconception > 0.7 ? 0.18 : 0.05;
  return values[action] - cost - risk;
}

export class PolicyService {
  constructor({ store, gemini, config }) {
    this.store = store;
    this.gemini = gemini;
    this.config = config;
    const saved = store.read().policyBandit;
    this.bandit = saved ? LinUCB.from(saved) : new LinUCB(ACTIONS, 6, 0.10);
  }

  async selectAction(input) {
    if (!input?.learnerId || !input?.conceptId) throw new Error('learnerId and conceptId are required.');
    const state = this.store.read();
    const belief = latestBelief(state, input.learnerId, input.conceptId);
    const now = new Date().toISOString();
    const mastery = predictBeliefBeforeEvidence(belief, now, this.config.beliefHalfLifeDays);
    const uncertainty = clamp(1 - normalizedConfidence(mastery));
    const misconception = Math.max(0, ...state.misconceptions
      .filter(m => m.learnerId === input.learnerId && m.conceptId === input.conceptId && m.status !== 'rejected')
      .map(m => m.probability));

    // prerequisite_of is directed from prerequisite -> target concept.
    const prerequisiteIds = state.conceptEdges.filter(e => e.type === 'prerequisite_of' && e.target === input.conceptId).map(e => e.source);
    const prerequisiteBeliefs = prerequisiteIds.map(id => latestBelief(state, input.learnerId, id));
    const prerequisiteGap = prerequisiteBeliefs.length
      ? Math.max(...prerequisiteBeliefs.map(b => 1 - clamp(b.masteryProbability ?? 0.25)))
      : 0;

    const context = banditContext({ mastery, uncertainty, misconceptionProbability: misconception, prerequisiteGap, evidenceCount: belief.evidenceCount ?? 0 });
    let ranked = ACTIONS.map(action => {
      const prior = actionPrior(action, { mastery, uncertainty, misconception, prerequisiteGap });
      const historical = state.interventionOutcomes.filter(o => o.learnerId === input.learnerId && o.action === action && (!o.conceptId || o.conceptId === input.conceptId));
      const meanReward = historical.length
        ? (historical.reduce((sum, o) => sum + Number(o.reward ?? 0), 0) + 0.2) / (historical.length + 1)
        : 0.2;
      return { action, priorScore: prior, historicalReward: meanReward, score: 0.8 * prior + 0.2 * meanReward };
    });

    // Bandit remains opt-in. It must not explore on real learners by default.
    if (input.useBandit === true) {
      const banditScores = new Map(this.bandit.scores(context, ACTIONS).map(row => [row.action, row.score]));
      ranked = ranked.map(row => ({ ...row, score: 0.5 * row.score + 0.5 * (banditScores.get(row.action) ?? 0), banditScore: banditScores.get(row.action) ?? 0 }));
    }
    ranked.sort((a, b) => b.score - a.score);
    let chosen = ranked[0];
    // Hard safety gate: do not advance with weak mastery or high uncertainty.
    if (chosen.action === 'advance' && (mastery < 0.85 || uncertainty > 0.35)) chosen = ranked.find(r => r.action !== 'advance') ?? chosen;

    const intervention = {
      id: randomUUID(),
      learnerId: input.learnerId,
      conceptId: input.conceptId,
      action: chosen.action,
      objective: input.objective ?? null,
      createdAt: new Date().toISOString(),
      evidenceIds: (input.evidenceIds ?? []).slice(0, 20),
      preBelief: { masteryProbability: mastery, uncertainty, evidenceCount: belief.evidenceCount ?? 0 },
      context,
      policy: input.useBandit ? 'linucb-assisted' : 'rule-plus-procedural-prior',
      scores: ranked
    };
    await this.store.transact(draft => draft.interventions.push(intervention));

    const conceptName = state.concepts.find(c => c.id === input.conceptId)?.name ?? input.conceptId;
    let tutorText = input.language === 'en'
      ? ({ prerequisite_review: `Let's review the prerequisite idea behind ${conceptName} first.`, worked_example: `Let's work through one example of ${conceptName}, then you will try a similar one.`, socratic_prompt: `What do you think happens when we apply ${conceptName} here? Explain your reasoning.`, hint: `Look at the key step in ${conceptName}. What information do we already know?`, targeted_practice: `Try one more short problem about ${conceptName} without looking at the previous answer.`, advance: `Your recent evidence suggests you are ready to try the next concept.` }[chosen.action])
      : ({ prerequisite_review: `আগে ${conceptName}-এর প্রয়োজনীয় ভিত্তি ধারণাটি একটু ঝালিয়ে নিই।`, worked_example: `${conceptName} নিয়ে একটি উদাহরণ ধাপে ধাপে করি। তারপর তুমি একই ধরনের একটি চেষ্টা করবে।`, socratic_prompt: `এখানে ${conceptName} প্রয়োগ করলে কী ঘটবে বলে মনে হয়? তোমার যুক্তিটা ব্যাখ্যা করো।`, hint: `${conceptName}-এর গুরুত্বপূর্ণ ধাপটি দেখো। আমরা কোন তথ্যগুলো আগে থেকেই জানি?`, targeted_practice: `${conceptName} নিয়ে আরেকটি ছোট সমস্যা চেষ্টা করো। আগের উত্তর না দেখে সমাধান করো।`, advance: `তোমার সাম্প্রতিক উত্তরের ভিত্তিতে পরের ধারণাটি চেষ্টা করা যেতে পারে।` }[chosen.action]);
    try {
      const generatedText = await this.gemini.draftTutorResponse({
        language: input.language ?? 'bn',
        action: chosen.action,
        conceptName,
        evidence: state.episodes.filter(e => intervention.evidenceIds.includes(e.id)).map(e => ({ summary: e.summary, outcome: state.events.filter(ev => e.eventIds.includes(ev.id)).at(-1)?.correct, conceptIds: e.conceptIds })),
        learnerState: intervention.preBelief,
        objective: intervention.objective
      });
      if (generatedText) tutorText = generatedText;
    } catch { /* deterministic policy response remains valid */ }

    return { intervention, chosenAction: chosen.action, tutorText, learnerState: intervention.preBelief, misconceptionProbability: misconception, prerequisiteGap };
  }

  resetBandit() {
    this.bandit = new LinUCB(ACTIONS, 6, 0.10);
  }

  async recordOutcome(input) {
    if (!input?.interventionId || !input?.learnerId) throw new Error('interventionId and learnerId are required.');
    const now = input.timestamp ?? new Date().toISOString();
    const recorded = await this.store.transact(state => {
      const intervention = state.interventions.find(i => i.id === input.interventionId && i.learnerId === input.learnerId);
      if (!intervention) throw new Error('Intervention not found for this learner.');
      const existing = state.interventionOutcomes.find(o => o.interventionId === input.interventionId);
      if (existing) throw new Error('An outcome has already been recorded for this intervention.');
      const postBelief = state.beliefs.find(b => b.learnerId === input.learnerId && b.conceptId === intervention.conceptId);
      const delta = postBelief ? postBelief.masteryProbability - intervention.preBelief.masteryProbability : 0;
      const transfer = input.transferCorrect === true ? 1 : input.transferCorrect === false ? 0 : null;
      const postCorrect = input.postTestCorrect === true ? 1 : input.postTestCorrect === false ? 0 : null;
      let reward = clamp(0.5 + 0.8 * delta, 0, 1);
      if (transfer !== null) reward = 0.65 * transfer + 0.35 * reward;
      else if (postCorrect !== null) reward = 0.5 * postCorrect + 0.5 * reward;
      const outcome = {
        id: randomUUID(), interventionId: input.interventionId, learnerId: input.learnerId,
        conceptId: intervention.conceptId, action: intervention.action, timestamp: now,
        transferCorrect: input.transferCorrect ?? null, postTestCorrect: input.postTestCorrect ?? null,
        measuredMasteryDelta: delta, reward: clamp(reward, 0, 1), notes: input.notes ?? null,
        measurementDelayHours: Number(input.measurementDelayHours ?? 0)
      };
      state.interventionOutcomes.push(outcome);
      return { outcome, context: intervention.context, action: intervention.action, evidenceIds: intervention.evidenceIds ?? [] };
    });
    this.bandit.update(recorded.action, recorded.context, recorded.outcome.reward * 2 - 1);
    await this.store.transact(state => {
      state.policyBandit = this.bandit.export();
      if (input.transferCorrect === true || input.postTestCorrect === true) {
        for (const id of recorded.evidenceIds) {
          const episode = state.episodes.find(e => e.id === id && e.learnerId === input.learnerId);
          if (episode) episode.transferEvidence = Math.min(1, (episode.transferEvidence ?? 0) + 0.2);
        }
      }
    });
    return recorded.outcome;
  }
}
