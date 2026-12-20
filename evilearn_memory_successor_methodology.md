# EviLearn-Mem: An Evidence-First, Misconception-Aware Memory System for Intelligent Tutoring

## End-to-end research and implementation methodology

**Document type:** Research design and implementation blueprint  
**Reference system:** HippoRAG-Edu (Shuyu Zhang, 2026)  
**Proposed successor:** EviLearn-Mem (working name)  
**Research status:** Proposed architecture and validation plan; not an experimentally proven improvement yet  
**Date:** 20 December 2026

---

## 0. Executive decision

The proposed system should not be designed as “HippoRAG-Edu plus a stronger embedding.” Its main advance should be a more disciplined representation of what the system knows about a learner.

**Central proposal:** separate immutable learning evidence, uncertain learner-state beliefs, curriculum and misconception structure, and intervention-outcome knowledge. Retrieve evidence through a hybrid lexical, semantic, graph, and learner-state pipeline; use calibrated belief models to reason about mastery; and consolidate memory according to educational utility rather than retrieval frequency alone.

The intended system has six cooperating memory components:

1. **Event ledger:** immutable, timestamped records of what actually happened.
2. **Episodic memory:** meaningful learning episodes with explicit evidence and provenance.
3. **Curriculum and misconception graph:** typed relations among skills, prerequisites, exercises, cognitive demands, common errors, strategies, and interventions.
4. **Learner belief state:** calibrated, uncertainty-aware estimates of concept mastery and possible misconceptions.
5. **Procedural memory:** evidence about which instructional actions helped which learner under which conditions.
6. **Working memory:** the temporary goal, task, open hypotheses, and active context for the current tutoring session.

The architecture keeps the strongest ideas from HippoRAG-Edu—addressable episodes, associative graph retrieval, time-aware access, replay, and pruning—but addresses its most consequential evaluation and modeling weaknesses.

> **Important scientific boundary:** this document describes how to build and test a plausible successor. It does not claim that the proposed system already outperforms HippoRAG-Edu. That claim can only be made after a fair, learner-disjoint evaluation on original educational records and, for tutoring effectiveness, an independent human or classroom study.

---

# Part I — What HippoRAG-Edu actually does

## 1. Paper identity and scope

Zhang, Shuyu (2026), **“HippoRAG-Edu: dual-timescale multimodal memory graphs for evidence-grounded and calibrated intelligent tutoring,”** *Journal of King Saud University Computer and Information Sciences*, 38, article 1123. DOI: [10.1007/s44443-026-01576-8](https://doi.org/10.1007/s44443-026-01576-8).

The paper's problem statement is that tutoring needs both (a) an estimate of the learner's current state and (b) an inspectable route to the earlier learning interactions that support that estimate or a teaching decision. Standard knowledge tracing usually outputs a probability or latent state, while ordinary RAG commonly retrieves documents without preserving a learner's temporal history.

HippoRAG-Edu introduces a graph-based episodic memory layer. It does **not** replace knowledge tracing; it adds addressable evidence retrieval alongside prediction.

## 2. Full reference methodology, reconstructed

### 2.1 Input and episode formation

The system begins with structured learning interactions. The cognitive channel contains fields such as:

- item or exercise identifier;
- knowledge-component (KC) identifiers;
- correctness;
- response latency.

The behavioral channel includes actions such as pauses, replays, hint requests, answer changes, and dwell time. A third channel stores four affect dimensions aligned to the DAiSEE schema: engagement, boredom, confusion, and frustration.

The evaluated implementation groups **five consecutive interactions into one indexed episode**. Individual interactions remain the unit for next-response prediction, so an episode and a prediction target are not the same object.

A crucial qualification: the paper's affect values are **behavior-derived proxies** computed from sampled hints, latency, answer changes, correctness, and dwell time. The experiment does not use simultaneous camera, microphone, handwriting, or other independently sensed audiovisual streams. “Multimodal” therefore means several structured feature channels in this evaluation, not a fully validated audiovisual affect-recognition system.

### 2.2 Feature construction and extraction

The general architecture describes channel-specific encoders and a gated fusion function:

```text
cognitive channel  ----> encoder ----> z_c --\
affective channel  ----> encoder ----> z_a ---+--> gated fusion --> z_t
behavioral channel ----> encoder ----> z_b --/
```

In a trainable version, the gates can learn how much to rely on each channel in a given context. However, this is an architectural formulation, not what the paper evaluates.

The reference implementation uses a lightweight fixed-feature workflow:

- serialize an episode;
- represent episode text with TF-IDF;
- reduce it to 64 dimensions using random projection;
- extract triples through deterministic template rules;
- do not use an LLM for the evaluated OpenIE-style extraction;
- do not train end-to-end channel encoders or a learned fusion gate in the reported workflow.

The distinction between the general architecture and the executed reference implementation is important when reproducing or comparing the method.

### 2.3 Heterogeneous graph construction

The graph is represented as:

```text
G = (V, E, W)

V = V_episode ∪ V_concept ∪ V_context
```

There are three node strata:

- **Episode nodes:** tagged with the learner who generated the episode.
- **Concept nodes:** shared knowledge-component or concept nodes.
- **Context nodes:** shared contextual entities or references.

An episode is serialized and transformed into triples:

```text
(subject, relation, object)
```

The paper uses four edge families:

1. **Mention edges:** connect an episode to concepts or contexts it mentions.
2. **Associative edges:** connect concepts and contexts that co-occur.
3. **Temporal edges:** connect consecutive episode nodes belonging to the same learner.
4. **Semantic episode-neighbor edges:** connect an episode to its top-k nearest episode representations.

Initial edge weight combines cosine similarity of node representations and normalized co-mention statistics. In the reported setup, the semantic/co-occurrence mixing parameter is 0.70 and the episode-neighbor fan-out is 8.

The graph is incrementally updated: a new episode node and any previously unseen concepts are inserted online. No gradient update is required for an individual insertion.

### 2.4 Time-decayed, learner-conditioned retrieval

A tutoring query is built from the current episode and the target item's KC list. The graph is decayed before traversal. The edge decay follows an exponential half-life form:

\[
w_{ij}(t)=w^{ref}_{ij}\exp\left(-\ln(2)\frac{\Delta t_{ij}}{h}\right)
\]

where `h` is the half-life and the reference weight is anchored to the most recent write or reinforcement.

The decayed graph is normalized into a column-stochastic transition matrix. Personalized PageRank (PPR) then propagates probability mass from query-matched seed nodes:

\[
r^{(k+1)}=\alpha P_t r^{(k)}+(1-\alpha)s,\qquad r^{(0)}=s
\]

The teleport vector places mass on nodes matching the current query. The implementation has fallback behavior if there are no matched nodes.

PPR is followed by eligibility filtering and reranking:

- keep only episodes earlier than the current query;
- exclude the current episode and all future episodes;
- retain learner identity and provenance;
- combine graph mass, dense similarity, recency, and affect congruence;
- return up to 10 episodes under a 2,048-token evidence budget.

The reference reranker can be written as:

\[
S_{paper}(e)=\beta_r\widetilde r(e)+(1-\beta_r)
\left(\nu_1D(e)+\nu_2R(e)+\nu_3A(e,q)\right)
\]

where `D` is dense similarity, `R` is recency, and `A` is affect congruence. The default graph weight is `βr = 0.65`; the auxiliary weights are 0.50, 0.30, and 0.20.

**Interpretation:** graph traversal supplies associative multi-hop activation; reranking then adjusts the candidate order using local similarity, time, and affect.

### 2.5 Dual-timescale maintenance

HippoRAG-Edu has a fast write path and a slower maintenance path.

```text
FAST PATH
new interaction -> episode -> feature/triple extraction -> graph insertion

SLOW PATH (at a consolidation boundary)
replay old episodes -> reactivate patterns -> update edge statistics
                  -> retention gate -> refresh concept summaries -> prune
```

Replay sampling combines recency and historical retrieval frequency. A retention gate rewards edges that are revisited and have recently received PPR support. Edges with a high retention gate receive slower effective decay. The paper then removes edges only when they are both weak and insufficiently reinforced, and removes orphaned nodes.

This maintenance block improves access to selected old episodes in the paper's 12-week probe: normalized old-episode recall AUC is reported as 0.974 with consolidation versus 0.854 without it. At the same time, the paper's short-horizon ablation does not show a clear immediate predictive or retrieval improvement from consolidation.

The paper also explicitly notes that its edge-threshold pruning rule **does not guarantee an asymptotic memory-size bound**. If enough edges continue to arrive and survive, the graph can still grow.

### 2.6 Prediction and tutoring readout

The retrieved episode vectors are combined using normalized PPR mass. A two-layer MLP estimates next-response correctness from:

- the current episode representation;
- the retrieval-weighted memory representation;
- the target KC embedding.

The paper also defines a softmax action policy over instructional actions such as hint, Socratic prompt, worked example, encouragement, remedial item, or advance. But the evaluated tutor action is a deterministic rubric-based scorer. The work does **not** evaluate a generative LLM tutor's explanation quality, safety, or real pedagogical effectiveness.

## 3. Reference configuration and reported results

The paper's default configuration (Table 11) is:

| Setting | Reference value |
|---|---:|
| PPR damping `α` | 0.50 |
| Semantic episode neighbors | 8 |
| Edge half-life | 14 days |
| Rerank graph weight `βr` | 0.65 |
| Episode size | 5 interactions |
| Feature dimension | 64 |
| Retention-gate threshold | 0.05 |
| Edge-weight threshold | 0.05 |
| PPR iterations / tolerance | 60 / 10⁻⁶ |
| Semantic / co-occurrence mix | 0.70 |
| Dense / recency / affect auxiliary weights | 0.50 / 0.30 / 0.20 |
| Retrieval list size | 10 episodes |
| Evidence context budget | 2,048 tokens |
| Random seeds | 42–46 (five runs) |
| Per-seed train / test / retrieval budgets | 600 / 800 / 250 |

### 3.1 What the paper reports

| Result | HippoRAG-Edu | Important qualification |
|---|---:|---|
| AUC, ASSISTments-calibrated | 0.806 | Aggregate-calibrated synthetic workload |
| AUC, EdNet-calibrated | 0.809 | Aggregate-calibrated synthetic workload |
| AUC, Junyi-calibrated | 0.820 | Aggregate-calibrated synthetic workload |
| NDCG@10, ASSISTments-calibrated | 0.819 | BM25 has higher Recall@10 in this cohort |
| NDCG@10, EdNet-calibrated | 0.768 | Aggregate-calibrated synthetic workload |
| NDCG@10, Junyi-calibrated | 0.741 | BM25 reaches 0.841; lexical retrieval wins here |
| ECE, ASSISTments-calibrated | 0.033 | Pooled calibration diagnostic, not subgroup or deployment proof |
| Query latency | 2.33 ms | Single CPU core, reference small-graph setting |
| Memory | 4.83 MB | Same reference implementation setting |

The paper's ablations are particularly informative:

- Removing PPR moves NDCG@10 from 0.819 to 0.664, while AUC changes only from 0.806 to 0.801. PPR primarily helps retrieval ordering in that experiment.
- Removing the affect channel moves AUC from 0.806 to 0.763, while NDCG@10 stays at 0.819. The proxy affect feature primarily helps prediction in that experiment.
- Removing consolidation does not hurt the short-horizon scores; the main maintenance benefit appears in the 12-week old-episode probe.

### 3.2 The most important evaluation caveats

These are not reasons to dismiss the paper. They identify exactly what a stronger successor must test.

1. **The main cohort histories are not original source histories.** ASSISTments, EdNet, and Junyi provide aggregate calibration anchors; learner-level trajectories are generated by a reproducible sampling process. The authors state that the resulting cohorts do not contain source-level learner histories.
2. **Affect is a behavioral proxy.** It is not validated ground-truth emotion recognition. Correctness, hints, latency, answer changes, and dwell can correlate with affect but are not equivalent to a learner's reported emotional state.
3. **Many comparisons are controlled proxies.** The “style” and “proxy” baselines are partial implementations, not complete reproductions of every named system.
4. **Prediction training budget is limited.** A separate synthetic MLP budget diagnostic reports AUC rising from 0.7163 at 600 examples to 0.7703 at 2,400 examples. It is not a full DKT/AKT comparison, but it warns that training-budget equality must be scientifically fair rather than merely numerically equal.
5. **Retrieval labels are partly coupled to the score.** The main relevance definition includes concept overlap, recency, and affect congruence, which overlap with reranker features. A separate synthetic misconception diagnostic avoids this overlap but is not human relevance annotation.
6. **The tutoring evaluation is proxy-based.** It tests deterministic rules and simulated behavioral transitions rather than a deployed LLM tutor with measured human learning gains.
7. **Cross-learner shared graph paths need stricter governance.** The paper preserves episode tags, but shared concept/context nodes allow activation to pass through cohort-level structure. A production system must prove that no learner-specific episode is exposed to another learner and distinguish private evidence from population-level priors.
8. **Pruning does not guarantee bounded growth.** A production system needs an explicit storage budget, quotas, archival rules, and deletion semantics.
9. **Prediction calibration and memory relevance are separate.** An ECE score on one pooled synthetic cohort cannot establish calibration across learners, skills, difficulty levels, or demographic subgroups.

These caveats define the design problem for EviLearn-Mem.

---

# Part II — The proposed research contribution

## 4. Research question

**Can an evidence-first learner memory that separates episodic observations from calibrated learner beliefs, models misconception and prerequisite structure explicitly, combines hybrid retrieval with relation-aware graph traversal, and consolidates memory according to educational utility improve evidence retrieval and learning-state estimation over HippoRAG-Edu on original learner histories?**

A second, harder question follows:

**Does the improved memory help a tutor produce better learning outcomes, not merely better retrieval or next-answer predictions?**

These are distinct claims. The first can be tested with retrospective educational records. The second requires human instructional evaluation, preferably a prospective controlled study.

## 5. Proposed novelty: what changes and why

| HippoRAG-Edu design | EviLearn-Mem change | Why it may help | How to falsify the claim |
|---|---|---|---|
| Episodes plus shared concept/context graph | Separate evidence ledger, episodes, curriculum graph, belief state, procedural memory, working memory | Prevents observations, hypotheses, and summaries from being conflated | Ablate each memory tier; test factual support and retrieval |
| Five fixed interactions per episode | Event-first storage plus adaptive semantic segmentation | Avoids splitting meaningful task cycles or joining unrelated concepts | Compare segmentation strategies on instructor-labeled episode boundaries |
| Template triples; fixed TF-IDF + 64D random projection | Typed extraction with schema validation and trainable or pretrained encoders; lexical path retained | Better handling of natural-language reasoning, code, math, and exact identifiers | Evaluate extraction F1, retrieval, robustness, and cost |
| Shared cohort concepts/context with learner-tagged episodes | Learner-private episode graph plus a separate, controlled population ontology/statistics layer | Reduces cross-learner evidence leakage and makes permissions explicit | Automated privacy tests and cross-user retrieval red-team tests |
| KC overlap and concept/context associations | Explicit prerequisites, cognitive demand, misconception and strategy relations | Retrieves the right kind of prior episode, not only a related topic | Independent misconception and prerequisite relevance annotations |
| Graph mass + dense + recency + affect | Hybrid candidate generation + learned, query-specific ranker + diversity selection | Preserves lexical precision while using relational context and prevents duplicate top-k results | Compare to BM25, dense, hybrid, graph, and learned reranking under identical budget |
| Behavior-derived affect values | Confidence-bearing behavioral indicators; affect estimates only when separately validated and permitted | Avoids treating behavior as a psychological fact | Compare against self-report/teacher labels; remove affect channel if not valid |
| MLP next-answer readout | Calibrated per-skill mastery and cognitive-level posterior, plus a separate misconception posterior | Represents what is known, how certain it is, and what kind of knowledge is demonstrated | Evaluate Brier, ECE, QWK, calibration and diagnosis accuracy |
| Retention gate based partly on retrieval frequency | Utility-based retention with bounded budgets, redundancy control, rare-case preservation and explicit archival/deletion | Prevents popularity loops and gives a real size bound | Long-horizon recall under fixed memory budgets |
| Rule-based tutor score | Separate policy informed by predicted state, misconception uncertainty, evidence, and action-outcome memory | Links memory to instructional choices and records whether actions worked | Prospective evaluation of learning gain and transfer |

The proposed combination is a research hypothesis, not a claim that no prior system has any of these individual ideas. The novelty must be defended through ablations and a careful literature review, not by renaming known components.

### 5.1 Research evidence union: where the next system should go

The relevant literature points toward a shared boundary: systems can store interaction history, estimate knowledge, or generate tutoring actions, but the interfaces between these functions are still weakly validated. The following is a synthesis, not a claim that all cited papers propose the same architecture.

| Research line | Useful result or diagnosis | What remains for this project |
|---|---|---|
| HippoRAG-Edu (2026, Springer) | Learner-tagged episode memory, associative graph retrieval, time decay, replay, and a separate prediction/tutor readout | Main cohorts are aggregate-calibrated synthetic histories; affect values are behavioral proxies; tutoring is rule-based; independent relevance and original-record learner-disjoint evaluation remain necessary |
| LLM-tutoring component survey (2026, Springer) | Separates learner state, domain grounding, pedagogical policy, interaction, and orchestration; notes that many evaluations are response-level or simulation-based rather than direct learning outcomes | Join language-native memory to calibrated state estimates; persist misconception evidence with uncertainty; expose learner-model beliefs for inspection/correction; measure learner uptake and learning gain |
| MCLKT (2026, Springer) | Separates exercise-concept incidence from cognitive requirement and estimates ordered learner-concept levels (not mastered, knowing, understanding, applying) | Add that cognitive-level distinction to episodic memory and evaluate whether it improves retrieval and tutoring. Its reported state-annotation QWK is 0.4505 ± 0.0496, so ordinal state validity still needs independent scrutiny |
| MMKT (2025, IEEE) | Uses dynamic key-value memory, repeated-concept time gaps, sequence gaps, past attempt counts, and forgetting/spaced-repetition ideas in knowledge tracing | Use temporal variables to update learner beliefs, but retain inspectable episodes and the evidence behind each state update; separate concept forgetting from episode retrieval decay |

The most important intersection is this: **an educational agent needs both a rich memory of what happened and a calibrated belief about what the learner knows, but it must not confuse the two.** The 2026 tutoring survey explicitly describes generic agent memory as rich but uncalibrated and traditional knowledge tracing as calibrated but less language-rich; it also identifies the lack of mature learner-facing inspection/contestation of stored learner models. MCLKT adds a further distinction: a student's cognitive state and an exercise's cognitive requirement are separate quantities. MMKT shows that memory-related time gaps and repeated attempts can matter to learner-state evolution.

This yields a focused contribution rather than a list of disconnected upgrades:

1. Preserve every meaningful learning episode as traceable evidence.
2. Convert evidence into uncertain, calibrated beliefs about per-skill mastery, cognitive level, and misconceptions.
3. Use curriculum prerequisites and misconception relationships to retrieve diagnostically useful episodes.
4. Use the outcome of past instructional actions to inform the next action.
5. Consolidate by educational value under an explicit memory budget.
6. Validate the whole loop on real chronological data and, separately, on actual learning outcomes.

This evidence union motivates the design below. It does not establish that the combination is novel until the final related-work search and component-level comparison are complete.

## 6. Core design principles

### Principle A — Evidence is not belief

An event record says what happened. A learner-state posterior says what the system currently believes. A summary is neither of those. The system must preserve the source evidence behind every belief and make its uncertainty visible.

### Principle B — Topic similarity is not instructional relevance

Two episodes can mention the same concept while representing different misconceptions, levels of understanding, or instructional needs. Retrieval must match the *reason* an episode is useful, not just its topic.

### Principle C — Mastery is not one binary number

A learner may recognize a definition but fail to apply it; solve routine questions but fail at transfer; or succeed only after hints. Represent knowledge at multiple cognitive levels and record the support required.

### Principle D — Memory importance is not retrieval frequency

A common episode may be retrieved often because it is easy to match. A rare episode may contain the only evidence of a serious misconception. Consolidation needs educational utility, rarity, confidence, outcomes, and redundancy—not popularity alone.

### Principle E — Retrieval and teaching effectiveness need different evaluations

A system can retrieve accurate evidence and still teach poorly. It can predict correctness and still fail to increase durable learning. Report those outcomes separately.

---

# Part III — EviLearn-Mem architecture

## 7. High-level architecture

```text
                   LEARNING ENVIRONMENT
  exercises | answers | hints | code/math work | dialogue | LMS events
                                |
                                v
                  [1] EVENT NORMALIZER + CONSENT
             identity scope | timestamps | schema | permissions
                                |
                                v
                    [2] IMMUTABLE EVENT LEDGER
                    raw observed facts + provenance
                                |
                                v
                [3] SEMANTIC EPISODE CONSTRUCTION
              task cycles | misconception episodes | goals
                                |
                                v
                 [4] TYPED EXTRACTION + VALIDATION
             skills | errors | strategies | actions | outcomes
                    |                     |
                    v                     v
          [5] MULTI-MEMORY STORE       [6] LEARNER BELIEF UPDATE
          episodes + graph +          per-skill mastery posterior
          procedural memory           cognitive level + uncertainty
                    |                     |
                    +----------+----------+
                               |
                               v
                      [7] HYBRID RETRIEVAL
            lexical + dense + graph + learner state + time
                               |
                               v
                   [8] LEARNED RERANK + DIVERSITY
               evidence relevance | contradiction | coverage
                               |
                               v
                  [9] EVIDENCE PACK + PROVENANCE
                               |
                    +----------+-----------+
                    |                      |
                    v                      v
             [10] KT / DIAGNOSIS       [11] TUTOR POLICY
             calibrated forecast      choose pedagogical action
                    |                      |
                    +-----------+----------+
                                |
                                v
                    [12] RESPONSE VERIFICATION
             correctness | unsupported claim | safe pedagogy
                                |
                                v
                         TUTOR ACTION
                                |
                                v
                     LEARNER'S NEXT RESPONSE
                                |
                                v
                  new event + action/outcome evidence
                                |
                                v
                [13] ONLINE UPDATE + OFFLINE CONSOLIDATION
             belief update | merge/split | retain/archive/delete
```

The pipeline has a fast write-and-read path and a slower maintenance process. But unlike the reference paper, it preserves the distinction between observed evidence, inferred hypotheses, and current posterior beliefs at every stage.

## 8. The six memory components

### 8.1 Memory 1 — Immutable event ledger

This is the source of truth. Each event is append-only. Do not silently rewrite an old answer because a later answer changes the system's interpretation.

Minimum event schema:

```json
{
  "event_id": "uuid",
  "learner_id": "pseudonymous-id",
  "course_id": "course-id",
  "session_id": "session-id",
  "timestamp": "ISO-8601",
  "ingested_at": "ISO-8601",
  "event_type": "answer_submitted",
  "item_id": "item-123",
  "skill_ids": ["skill-a", "skill-b"],
  "response": {"format": "text", "content_ref": "private-object-ref"},
  "correctness": "incorrect",
  "hint_count": 1,
  "attempt_number": 2,
  "response_latency_ms": 42000,
  "work_artifact_ref": "private-object-ref",
  "tutor_action_id": "action-xyz",
  "consent_scope": "course-personalization",
  "source_hash": "sha256:...",
  "schema_version": 1
}
```

This is illustrative, not a mandatory schema. Store only fields required by the learning task. Separate the private artifact from the event metadata, encrypt sensitive content, and implement deletion and retention rules from the beginning.

**Why append-only?** Suppose a learner first gives a wrong answer and later corrects it. If the first response is overwritten, the system loses evidence of the initial misconception and of the correction process. Append-only history lets the system reason about change.

### 8.2 Memory 2 — Semantic episodic memory

The event ledger stores small facts. Episodes combine events that form a meaningful instructional unit.

A good episode might be:

- one exercise attempt including the initial response, hint, revision, and final result;
- a sequence in which the learner repeatedly confuses two related concepts;
- an explanation followed by a learner's own paraphrase and a transfer question;
- a debugging session showing a hypothesis, code change, test result, and correction.

Do **not** assume every five events form a meaningful unit. Use semantic boundaries based on task identity, target skill, instructional goal, change in activity, and time gap. Preserve pointers to all atomic events.

Episode schema:

```text
Episode
  episode_id
  learner_id
  start_time, end_time
  goal / task_id / item_ids
  skill_ids and cognitive-demand levels
  observed_events[]
  learner_response_summary
  strategy_attempted
  error_signature (if supported by evidence)
  hints_and_support_received
  outcome: unresolved | corrected | mastered-for-now | uncertain
  extraction_confidence
  evidence_spans[]
  predecessor_episode_id / successor_episode_id
```

A summary must be traceable to event IDs and evidence spans. The LLM may summarize; it must not invent missing events.

### 8.3 Memory 3 — Curriculum, prerequisite, and misconception graph

The graph should represent the domain, not merely co-occurring terms.

Node types:

```text
Learner-private:
  Event, Episode, LearnerGoal, LearnerStrategy, LearnerBelief

Course/domain shared:
  Concept, Subskill, Exercise, CognitiveDemand,
  Misconception, SolutionStrategy, Hint, LearningResource

Intervention:
  TutorAction, ActionOutcome, AssessmentObservation
```

Typed edge examples:

```text
Episode --contains_event------> Event
Episode --assesses------------> Concept
Exercise --requires-----------> Concept
Concept --prerequisite_of-----> Concept
Exercise --demands_level------> CognitiveDemand
Episode --exhibits_error------> Misconception
Misconception --confusable_with-> Misconception
Episode --used_strategy-------> SolutionStrategy
TutorAction --targets---------> Misconception
TutorAction --followed_by-----> ActionOutcome
Episode --supports_belief-----> LearnerBelief
Evidence --contradicts--------> Hypothesis
NewHypothesis --supersedes----> OldHypothesis
```

Each graph edge needs at least:

- relation type;
- source and destination IDs;
- provenance / supporting event IDs;
- confidence or evidence strength;
- valid-from and observed-at timestamps;
- version and status (`observed`, `inferred`, `teacher-verified`, `disputed`);
- permission boundary.

**Important boundary:** the course ontology can be shared. A learner's raw episode, answer, diagnosis, or personal strategy should remain inside that learner's permission scope. Cross-learner retrieval should not return another person's episode. If cohort-level information is useful, expose only separately computed, permissioned aggregates or population priors—not another student's trace.

### 8.4 Memory 4 — Calibrated learner belief state

This is the system's current estimate, not a raw event. Keep it separate from the graph and episodic store.

For each learner `u` and skill `k`, store:

```text
Belief(u, k)
  mastery_posterior
  cognitive_level_posterior
  misconception_posterior
  evidence_count / effective_evidence_count
  confidence / uncertainty
  last_assessed_at
  last_practiced_at
  forgetting_parameters
  evidence_event_ids[]
  model_version
  calibrated_on_version
```

At minimum, represent mastery as a probability distribution rather than a single point estimate. A simple starting point is a Beta posterior:

\[
\theta_{u,k}\sim\operatorname{Beta}(a_{u,k},b_{u,k})
\]

with expected mastery:

\[
\mathbb{E}[\theta_{u,k}]=\frac{a_{u,k}}{a_{u,k}+b_{u,k}}
\]

A basic evidence update is:

\[
a_{u,k}\leftarrow a_{u,k}+w_i y_i,\qquad
b_{u,k}\leftarrow b_{u,k}+w_i(1-y_i)
\]

where `y_i` is the observed outcome and `w_i` is an evidence-reliability weight. The weight should account for at least:

- whether the item truly assesses this skill;
- item difficulty and discrimination;
- whether the learner used a hint or received the answer;
- whether the answer was independently produced;
- whether the work process supports the correctness label;
- confidence in the event extraction.

A correct answer after a full worked solution must not count as equivalent to an independently solved answer. Likewise, an incorrect answer on an ambiguous item should not be treated as strong evidence of a misconception.

For temporal change, a simple dynamic approximation is:

\[
\begin{aligned}
a^-_t &= a_0 + \kappa_{u,k}(\Delta t)(a_{t-1}-a_0)\\
b^-_t &= b_0 + \kappa_{u,k}(\Delta t)(b_{t-1}-b_0)\\
\kappa_{u,k}(\Delta t)&=\exp(-\lambda_{u,k}\Delta t)
\end{aligned}
\]

Then update with the new observation. This is a proposed baseline, not a universal cognitive law. Learn or calibrate forgetting parameters using repeated assessments; fall back to a course-level prior when a learner has too little history.

#### Cognitive level must be separate from correctness

A learner can recognize, explain, apply, or transfer a concept at different levels. Use an ordinal learner-state model, or a multi-level knowledge-tracing model, rather than collapsing every item to one binary concept state.

An ordinal formulation can predict:

\[
P(S_{u,k}\geq l\mid H_u)
=\sigma(\mathbf{w}^{T}\mathbf{x}_{u,k}-\tau_l)
\]

where `S` is an ordered state, `l` is a level threshold, and thresholds are constrained to preserve order. The task's cognitive requirement is a separate variable. An item requiring application should not be treated as the same target as an item requiring recall.

The 2026 MCLKT work is relevant here: it distinguishes a learner's cognitive state from an exercise's cognitive requirement and uses a graded cognitive-level formulation. It provides a reason to model these dimensions explicitly, not evidence that this exact proposed combination is already proven superior.

#### Misconception state must be separate from mastery

Store competing misconception hypotheses:

```text
P(misconception = M1 | learner history)
P(misconception = M2 | learner history)
...
P(no known misconception | learner history)
```

A wrong final answer alone is weak evidence. A specific intermediate step, repeated error signature, or learner explanation can supply stronger evidence. Keep “unknown” as a valid state. The tutor should not say “you have misconception M” when the posterior is uncertain.

### 8.5 Memory 5 — Procedural and intervention-outcome memory

The memory system must learn not only what the learner did, but also what the tutor tried and what happened afterward.

Store records such as:

```text
ActionOutcome
  learner_id
  target_skill / misconception
  learner_state_before_action
  evidence_used
  action_type
  action_content_version
  immediate_response
  next_attempt_result
  delayed_transfer_result (when available)
  confidence / confounders
  timestamps
```

Example: “A worked example was followed by a correct answer” is not yet proof the worked example caused learning. A stronger record includes an independent follow-up item, delayed retention, and transfer. Keep causal certainty separate from temporal sequence.

### 8.6 Memory 6 — Working memory

Working memory is temporary, session-local state:

- current instructional goal;
- active exercise and skill;
- current hypotheses about the learner's error;
- evidence already shown in this session;
- unresolved questions;
- temporary plan for the next instructional step.

Do not permanently save every intermediate reasoning token. Persist the relevant evidence, conclusions, and pointers to sources. Expire working state when the session ends, except for explicitly selected episode facts.

## 9. Event segmentation and typed extraction

### 9.1 Adaptive episode boundaries

Use atomic events first, then build episodes from a coherent instructional sequence.

Candidate boundaries include:

- task or item changes;
- target skill changes;
- a full attempt-hint-revision cycle completes;
- learner changes from exploration to submission;
- a strategy or misconception hypothesis changes;
- a sufficiently large idle gap occurs;
- a tutor action begins a new instructional subgoal.

Use a simple rule-based segmenter initially. Add a learned boundary classifier only when annotated examples exist.

### 9.2 Extraction pipeline

```text
structured LMS fields -----------------------> deterministic mapper --\
                                                                    +--> typed episode facts
free text / code / math / diagram artifact --> parser + LLM extractor-/
                                                                         |
                                                                         v
                                                       schema + ontology validation
                                                                         |
                                                                         v
                                                       evidence-span and event-ID check
                                                                         |
                                                                         v
                                                       contradiction / confidence audit
                                                                         |
                                                                         v
                                                             commit as observed or inferred
```

Rules:

1. Structured fields should be mapped deterministically whenever possible.
2. Use an LLM only for unstructured content that needs semantic interpretation.
3. Require schema-constrained output; reject records that fail validation.
4. Require a source event and evidence span for every extracted claim.
5. Label every field as observed, inferred, teacher-verified, or disputed.
6. Resolve skill names against a course ontology; do not create a new concept just because a paraphrase differs.
7. Preserve contradictory evidence; do not silently overwrite it.
8. Keep the model and ontology version that produced each extraction.

A typed fact might look like:

```json
{
  "fact_type": "error_signature",
  "learner_id": "pseudonymous-id",
  "skill_id": "fraction-addition",
  "value": "added_denominators",
  "status": "inferred",
  "confidence": 0.78,
  "source_event_ids": ["evt-17", "evt-18"],
  "evidence_spans": ["work_artifact:line-4"],
  "extractor_version": "extractor-v3"
}
```

The confidence shown is illustrative. Do not persist arbitrary confidence numbers that have not been calibrated.

## 10. Retrieval: hybrid, learner-scoped, and intent-aware

### 10.1 Why PPR alone is not enough

HippoRAG-Edu itself demonstrates a retrieval trade-off: it improves NDCG@10 on two calibrated cohorts, but BM25 performs substantially better on Junyi-calibrated NDCG@10. Its ASSISTments result also shows BM25 with higher Recall@10, while HippoRAG-Edu gives a higher NDCG@10. This is a reason to preserve lexical retrieval rather than making graph retrieval the only candidate source.

### 10.2 Query understanding

The query router should first determine what kind of evidence the tutor needs:

```text
Q1: Find the learner's earlier attempt at this exact task.
Q2: Find a similar error / misconception.
Q3: Find evidence about mastery of a prerequisite skill.
Q4: Find a previous explanation or hint and its outcome.
Q5: Find a successful contrastive example.
Q6: Find the learner's recent strategy or stated goal.
```

Each intent gets its own retrieval mix. An exact exercise lookup should favor item identifiers and lexical match; a misconception query should favor error signatures and graph relations; a prior explanation query should require action-outcome records.

### 10.3 Candidate generation in parallel

```text
                         CURRENT QUERY
                               |
                +--------------+--------------+
                |              |              |
                v              v              v
            BM25 / exact    dense search   learner graph
            item / term     embeddings     relation-aware PPR
                |              |              |
                +--------------+--------------+
                               |
                       learner-state lookup
                               |
                               v
                      union candidate set
                               |
                   HARD FILTERS BEFORE RANKING
            learner permission | timestamp | course scope
                               |
                               v
                       learned reranking
                               |
                      diversity / coverage
                               |
                               v
                       evidence pack
```

Use:

- **Lexical retrieval:** exact item IDs, code symbols, formulas, rare terms, and named strategies.
- **Dense retrieval:** semantic paraphrase and natural-language similarity.
- **Graph retrieval:** prerequisites, misconception links, strategy links, and prior related episodes.
- **Belief lookup:** direct per-skill posterior, last assessment, and evidence count.
- **Temporal retrieval:** last attempt, spaced revisit, and sequence of error correction.

The graph should be a strong candidate generator and explanation path, not the only final ranking signal.

### 10.4 Hard constraints and privacy filter

Before ranking, require:

```text
candidate.learner_id == query.learner_id
candidate.timestamp < query.timestamp
candidate.permission_scope includes current tutoring purpose
candidate.course_id is compatible with current course / ontology mapping
```

Population-derived priors may be available through a separate aggregate endpoint. A raw episode from another learner must never enter a learner's evidence pack.

### 10.5 Learned ranking

A candidate score should include educational relevance, not just topical similarity:

\[
\begin{aligned}
S(e\mid q,u,t)=f_\phi(&L(e,q),D(e,q),G(e,q),\\
                         &M(e,q),O(e,q),T(e,t),C(e),P(e))
\end{aligned}
\]

Where:

- `L`: lexical match;
- `D`: dense semantic similarity;
- `G`: typed graph-path compatibility;
- `M`: misconception/error-pattern relevance;
- `O`: outcome utility (for example, did the prior explanation lead to independent success?);
- `T`: temporal relevance;
- `C`: evidence confidence;
- `P`: provenance and task compatibility.

Train `fφ` as a learning-to-rank model (for example, LambdaMART or a cross-encoder reranker) on independently labeled query-episode pairs. Do not hand-tune the weights on the same relevance labels used for the final test.

### 10.6 Diversity and context packing

The top ten results can be harmful if they are ten near-duplicates. Use a diversity-aware selection step:

\[
 e^*=\arg\max_{e\notin S}
 \left[S(e\mid q,u,t)-\lambda\max_{s\in S}\operatorname{sim}(e,s)\right]
\]

Repeat until the evidence budget is consumed. Enforce coverage where relevant:

- one direct earlier attempt;
- one useful contrastive episode;
- one prerequisite or misconception explanation;
- one prior tutor action and outcome.

These are quotas only when relevant to the query. Never inject an irrelevant episode just to fill a category.

### 10.7 Evidence pack format

Each returned fact should include:

```text
Evidence ID
Episode ID and event IDs
Timestamp and task/skill identifiers
What was observed (not inferred)
What is inferred, if anything, and confidence
Why it was retrieved (lexical, graph path, misconception, outcome, etc.)
What it supports / what it does not support
```

This gives the tutor a way to explain the basis of an intervention and lets a learner or teacher correct the stored interpretation.

## 11. Learner state estimation and calibration

The system should produce at least three distinct outputs:

1. probability of correctness on the next target item;
2. learner state for each relevant concept and cognitive level;
3. posterior probabilities for plausible misconceptions.

The first is predictive. The second is a knowledge-state estimate. The third is a diagnosis. Do not use one as a substitute for another.

### 11.1 Evidence weighting

Evidence should carry different strengths. A proposed ordering (to be learned/validated, not fixed as truth):

```text
independent solution + correct reasoning
      > correct answer with valid work but uncertain reasoning
      > correct answer after a light hint
      > correct answer after full solution exposure

repeated, specific error in work steps
      > repeated wrong final answer with ambiguous cause
      > single wrong answer on a potentially ambiguous item
```

The weighting should be conditioned on task validity and item difficulty.

### 11.2 Prerequisite propagation

If skill `B` requires skill `A`, uncertainty about `A` should affect the interpretation of a failure on `B`. But do not conclude `A` is weak just because `B` failed. Use prerequisite structure as a diagnostic prior and retrieve direct evidence for the prerequisite.

```text
       A: equivalent fractions
                 |
                 v
       B: common denominator
                 |
                 v
       C: fraction addition
```

When a learner fails at `C`, retrieve evidence for `C`, `B`, and `A` separately. Ask a diagnostic question if the system cannot localize the cause.

### 11.3 Calibration

Calibrate each prediction head on a validation set, using a suitable method such as temperature scaling, isotonic regression, or Platt scaling. Report:

- Brier score;
- log loss;
- Expected Calibration Error (ECE);
- calibration slope/intercept;
- reliability plots;
- subgroup calibration;
- selective prediction risk versus coverage.

If uncertainty is high, history is sparse, or the query is out-of-distribution, abstain from a confident diagnosis. The tutor can ask a diagnostic question rather than invent certainty.

---

# Part IV — Consolidation and forgetting

## 12. Improve maintenance without creating a popularity loop

HippoRAG-Edu's replay-and-retention idea is valuable, but retrieval count can become self-reinforcing:

```text
frequently retrieved episode
          |
          v
more replay / stronger edge
          |
          v
more likely to be retrieved again
          |
          +--------------------> even more retrievals
```

This can keep popular, easy-to-match memories alive while allowing rare but important evidence to disappear.

### 12.1 Educational utility score

Give every episode or association a maintenance value based on several independent signals:

\[
\begin{aligned}
U(e)=&\;\lambda_1 I(e)+\lambda_2 Rarity(e)+\lambda_3 ErrorRecurrence(e)\\
 &+\lambda_4 Surprise(e)+\lambda_5 OutcomeValue(e)+\lambda_6 GoalRelevance(e)\\
 &+\lambda_7 Confidence(e)-\lambda_8 Redundancy(e)-\lambda_9 PrivacyCost(e)
\end{aligned}
\]

Interpretation:

- `I`: demonstrated educational impact (e.g., unique correction or transfer evidence);
- `Rarity`: whether this is the only high-quality example of a particular error or strategy;
- `ErrorRecurrence`: whether the underlying problem has repeatedly appeared;
- `Surprise`: whether the event changed the system's belief substantially;
- `OutcomeValue`: whether an action/strategy has a well-supported outcome;
- `GoalRelevance`: whether it matters for the current course or learner goal;
- `Confidence`: whether the evidence is reliable;
- `Redundancy`: whether equivalent evidence already exists;
- `PrivacyCost`: whether retaining this data exceeds its justified purpose.

Learn or tune weights on a validation objective. Do not use this score as a psychological measure.

### 12.2 Consolidation stages

```text
                    CONSOLIDATION EPOCH
                            |
                            v
                  sample recent + rare + uncertain
                    + high-utility episodes
                            |
                            v
                    replay / pattern completion
                            |
                            v
                 duplicate and contradiction review
                            |
                 +----------+-----------+
                 |                      |
                 v                      v
          merge redundant          separate confusable
          episodes                 episodes / hard negatives
                 |                      |
                 +----------+-----------+
                            |
                            v
                update belief and graph statistics
                            |
                            v
                   compute retention utility
                            |
                            v
               retain / compress / archive / delete
                            |
                            v
                enforce learner-course memory budget
```

### 12.3 Pattern separation

Two episodes about the same concept may need to remain distinct:

- same concept, different error;
- same wrong answer, different reasoning;
- same hint, different outcome;
- same exercise, different cognitive demand;
- apparent success after help versus independent success.

During consolidation, maintain contrastive pairs and hard negatives. The memory system should learn not to merge them just because their text embeddings are close.

### 12.4 Bounded memory

Use explicit storage policies:

- a maximum storage budget per learner, course, and time period;
- a quota for each high-value skill or error family;
- a protected slot for a rare or uniquely diagnostic episode;
- deduplication for redundant low-value episodes;
- compression into a summary only when every summary claim links to source evidence;
- archival for older evidence that is unlikely to be retrieved but must remain auditable under policy;
- deletion when consent or retention rules require it.

A hard budget should not mean deleting the first old episode. Use utility-aware eviction and keep the event-ledger retention rule separate from retrieval-index retention. The data-retention policy may require deletion of the underlying evidence even if the model would prefer to retain it.

### 12.5 Separate three kinds of forgetting

Do not use one decay parameter for everything:

1. **Evidence retention:** whether the system is legally and operationally allowed to keep the record.
2. **Retrieval relevance:** how likely an old episode is to be useful to the current query.
3. **Learner knowledge decay:** how likely a learner is to have forgotten a skill.

These are different processes and require different parameters and evaluation data.

---

# Part V — Tutoring loop and action selection

## 13. Use memory to select an instructional intervention

A tutoring policy should consume:

- calibrated mastery and cognitive-level estimates;
- misconception posterior and uncertainty;
- current learner goal and target item;
- retrieved episodes with provenance;
- prior action-outcome evidence;
- constraints such as hint budget, accessibility, and learner preference.

The action space can include:

```text
DIAGNOSTIC_QUESTION
SOCRATIC_PROMPT
SMALL_HINT
WORKED_EXAMPLE
CONTRASTIVE_EXAMPLE
RETEACH_PREREQUISITE
RETRIEVAL_PRACTICE
TRANSFER_PROBLEM
ENCOURAGEMENT
ADVANCE
ABSTAIN_OR_ASK_TEACHER
```

### 13.1 Policy separation

Separate three functions:

```text
State estimator:  What does the learner likely know? How uncertain?
Retriever:         Which prior evidence supports the diagnosis/action?
Tutor policy:     What is the most appropriate next learning action?
```

Do not let a generative model invent a mastery state. It receives a structured state estimate and cited evidence, then generates an explanation constrained by that policy.

### 13.2 Confidence-aware policy

Examples:

- High-confidence misconception with repeated evidence: provide a targeted contrastive explanation, then test independently.
- Low-confidence misconception: ask a discriminating diagnostic question.
- High mastery but low application level: present a transfer problem rather than reteaching the definition.
- Good immediate performance but weak delayed retention: schedule retrieval practice.
- No relevant evidence: use a curriculum-grounded baseline and disclose uncertainty.

### 13.3 Action outcomes

Record the learner's response after every intervention and, where practical, an independent follow-up. Estimate action usefulness across comparable contexts. Prefer randomized assignment or a carefully designed quasi-experiment before claiming one action caused a learning gain.

A rule that produces a plausible next step is not proof of educational effectiveness.

---

# Part VI — Full online and offline algorithms

## 14. Online write and tutor cycle

```text
INPUT: learner interaction x_t, course ontology C, permission policy P

1. Validate event schema, identity, timestamp, and permission.
2. Append x_t to the immutable event ledger.
3. Update the current task/session working memory.
4. Detect whether a semantic episode has completed.
5. If complete:
      a. build episode from atomic event pointers;
      b. extract typed facts and evidence spans;
      c. validate schema, skill mapping, provenance, and confidence;
      d. insert episode into learner-private episodic store;
      e. update typed graph links to the course ontology;
      f. update learner belief posteriors from validated evidence.
6. Build query q_t for target exercise / tutoring need.
7. Retrieve candidates through lexical, dense, graph, belief, and temporal paths.
8. Apply learner, time, course, and permission hard filters.
9. Rerank using independently trained query-episode relevance model.
10. Select a diverse evidence pack under the context budget.
11. Estimate next-response correctness and cognitive-level state.
12. Estimate misconception probabilities and uncertainty.
13. Select a tutor action using policy + action-outcome memory.
14. Generate a response constrained by the chosen action and evidence.
15. Verify factual statements and instructional constraints.
16. Deliver the response and log the action.
17. On the learner's next response, append the new event and action outcome.

OUTPUT: evidence-backed learner state, selected action, and provenance log.
```

## 15. Offline consolidation algorithm

```text
INPUT: learner-private episodes E, typed graph G, belief store B,
       retention policy R, storage budget K

1. Sample episodes using a mixture of:
      recent activity, rare errors, high surprise, unresolved beliefs,
      high educational utility, and under-represented skills.
2. Replay partial cues and test whether the same source episode is recovered.
3. Identify redundant episodes and merge only if their evidence is compatible.
4. Identify semantically similar but diagnostically different episodes;
   separate them and preserve contrastive links.
5. Recompute graph statistics and confidence from source evidence.
6. Reconcile learner beliefs with new and contradictory evidence.
7. Score episodes and edges for educational utility and privacy cost.
8. Retain protected/unique evidence; compress or archive low-use evidence.
9. Remove redundant retrieval links and expired index entries.
10. Enforce per-learner/course/time storage budget.
11. Apply retention and deletion requests to all derived stores and caches.
12. Write a versioned consolidation report with before/after statistics.

OUTPUT: updated graph, episodic index, beliefs, archive, and audit record.
```

---

# Part VII — Experimental methodology: proving it is better

## 16. The non-negotiable evaluation correction

The main contribution cannot be established using only synthetic learners calibrated to the public aggregate statistics of ASSISTments, EdNet, and Junyi. Synthetic data is still useful for unit tests, controlled ablations, privacy-safe simulation, and known-ground-truth stress tests. It is not a substitute for evaluation on original learner records.

Run two distinct evaluation tracks:

### Track A — Real-record retrospective evaluation

Use original public educational records where their licenses and terms permit. Verify the dataset version, permitted uses, learner identifiers, time fields, item metadata, KC mappings, and availability of hints or process data. Do not invent affect labels where no validated signal exists.

### Track B — Prospective tutoring evaluation

A retrospective dataset can test prediction and retrieval, but it cannot establish that a tutor intervention caused better learning. For that claim, use a properly reviewed human study with informed consent, pre/post assessment, delayed retention, and an appropriate comparison condition.

## 17. Splits that avoid leakage

Use at least two protocols and report them separately.

### Protocol 1 — Learner-disjoint personalization

```text
ALL LEARNERS
     |
     +--> TRAIN LEARNERS: fit encoders, ranker, state models, calibration
     |
     +--> VALIDATION LEARNERS: select hyperparameters / calibration
     |
     +--> TEST LEARNERS:
             first chronological support window -> permitted learner memory
             later chronological query window  -> evaluation only
```

The test learner's allowed earlier history can be used as personalization evidence. It must not be used to train global model parameters or tune on test outcomes. No future event may enter the memory state for an earlier query.

### Protocol 2 — Future-time generalization

Train on an earlier time period, validate on a later period, and test on a still later period. This tests whether the system degrades under changes in content, curriculum, and behavior patterns.

### Cold-start protocol

Report separate performance at:

- zero learner episodes;
- one episode;
- two to three episodes;
- four to five episodes;
- six to nine episodes;
- ten or more episodes.

At zero history, use a curriculum-grounded and population-level prior. Do not pretend that learner-specific memory exists.

## 18. Independent relevance labels

The retrieval target must not reuse the ranker's inputs.

Create query-episode pairs and have at least two qualified annotators assess:

- whether the episode is relevant to the current skill;
- whether it contains the same misconception or a useful contrast;
- whether it is a prerequisite example;
- whether the learner's support level and cognitive demand match;
- whether its outcome makes it a useful or misleading precedent;
- whether it provides evidence for or against the current hypothesis.

Use a graded relevance scale, for example:

```text
3 = directly diagnostic / strongest evidence for the tutoring need
2 = useful prerequisite, contrast, or same error family
1 = topically related but weak instructional value
0 = irrelevant or potentially misleading
```

Annotators should not see system rank, PPR mass, dense similarity, recency score, or model-generated explanation. Report inter-annotator agreement and adjudication. Keep a held-out annotation set for final evaluation.

## 19. Baselines: fair and complete comparisons

Run the reference paper and all baselines on the same source records, chronological conditions, learner-split policy, candidate set where appropriate, and compute budget.

### Memory/retrieval baselines

1. BM25 / lexical retrieval.
2. Dense vector retrieval.
3. BM25 + dense hybrid retrieval.
4. Episodic retrieval restricted to the learner, with recency.
5. HippoRAG-Edu reference implementation.
6. Graph retrieval without learner conditioning.
7. Graph retrieval with typed prerequisites / misconception relations.
8. EviLearn-Mem full hybrid retrieval.

### Knowledge-tracing / learner-state baselines

Use faithful implementations and appropriate training budgets, including:

- BKT or a transparent KC-history baseline;
- DKT / recurrent sequence tracing;
- AKT or another strong attention-based KT model;
- SimpleKT or a competitive modern KT baseline;
- memory-based KT such as DKVMN/MMKT where data fields permit;
- graph-based or cognitive-level KT, including MCLKT when the data schema supports its required annotations.

Do not call a small MLP a full DKT reproduction. Record repository/version, training configuration, validation protocol, and hyperparameter search budget.

### Tutoring baselines

- recent-window rule-based tutor;
- retrieval-grounded LLM tutor without learner memory;
- HippoRAG-Edu evidence + the same tutor policy;
- EviLearn-Mem evidence + the same tutor policy;
- where feasible, human tutor or teacher-designed intervention comparison.

Use the same generation model and prompt budget when comparing memory systems, so the measured difference is attributable to memory rather than a different LLM.

## 20. Metrics

### Prediction and state estimation

| Goal | Metrics |
|---|---|
| Next-response prediction | AUC, ACC, F1, log loss |
| Probability quality | Brier score, ECE, calibration slope/intercept |
| Cognitive-level estimation | QWK, macro-F1, per-level recall |
| Misconception diagnosis | macro-F1, precision/recall per error type, calibration |
| Uncertainty quality | selective risk vs coverage, OOD detection |

### Retrieval

| Goal | Metrics |
|---|---|
| Ranking quality | NDCG@5/10, MRR |
| Candidate coverage | Recall@5/10/20 |
| Evidence quality | precision@k, evidence sufficiency, contradiction rate |
| Learner grounding | percentage of returned episodes from correct learner scope |
| Temporal validity | future-leakage rate (must be zero) |
| Traceability | provenance completeness and source-evidence correctness |
| Diversity | distinct error families / strategies / prerequisite coverage |

### Tutoring and learning

Measure:

- expert rating of correctness, relevance, scaffolding, and learner alignment;
- answer leakage and unjustified certainty;
- learner uptake and successful independent continuation;
- immediate post-test performance;
- delayed retention (for example, after one week and four weeks);
- transfer to a different item or context;
- pre/post learning gain against a comparison condition.

A subjective “pedagogical coherence” score alone does not demonstrate learning gain.

### Memory and system operation

- memory bytes per learner and per course;
- graph nodes/edges over time;
- query p50/p95 latency;
- ingestion and consolidation throughput;
- retrieval quality under a fixed context-token budget;
- old-episode recovery under a fixed storage budget;
- privacy deletion completeness across graph, vectors, caches, summaries, and backups;
- corruption / missing edge robustness.

## 21. Statistical protocol

- Use enough independent seeds and learners for a power analysis; five seeds alone are not a robust sample-size justification.
- Treat the learner—not every interaction—as the main independent sampling unit where appropriate.
- Use paired comparisons on identical learners and queries.
- Bootstrap confidence intervals by learner to account for within-learner dependence.
- Report effect sizes and uncertainty, not only mean metrics.
- Correct for multiple comparisons when testing many ablations.
- Pre-register primary endpoints and stop conditions before inspecting the final test set.
- Keep the final test set untouched by retrieval-label tuning, prompt tuning, calibration, and threshold selection.

## 22. Ablation plan

| Ablation | What it tests |
|---|---|
| Remove graph / PPR | Whether graph relations add value beyond hybrid retrieval |
| Remove lexical retrieval | Whether exact item and identifier matching matters |
| Remove dense retrieval | Whether semantic paraphrase search matters |
| Remove prerequisite relations | Whether curriculum structure helps diagnose upstream causes |
| Remove misconception memory | Whether error-specific episodes improve diagnosis |
| Collapse cognitive levels to binary | Whether cognitive demand adds useful state information |
| Remove posterior uncertainty / calibration | Whether uncertainty improves action selection and reliability |
| Fixed five-event chunks | Whether adaptive semantic segmentation helps |
| Remove evidence provenance | Whether traceability reduces unsupported tutor claims |
| Remove action-outcome memory | Whether prior intervention outcomes help action selection |
| Retention based only on retrieval count | Whether utility-based consolidation avoids popularity bias |
| Remove diversity selection | Whether top-k results become redundant |
| Remove hard memory budget | Measure whether pruning actually bounds memory growth |
| Cross-learner graph paths enabled/disabled | Measure retrieval benefit and privacy risk independently |

Do not only compare “full system” against one or two ablations. A stepwise ladder is needed to identify which addition improves which outcome.

## 23. Predefined success criteria

Set thresholds before the final experiment. A reasonable first research target is:

1. **Retrieval:** statistically credible improvement in independently annotated NDCG@10 or Recall@10 versus HippoRAG-Edu and the strongest hybrid baseline, with no increase in future leakage or cross-learner episode exposure.
2. **State estimation:** improve or maintain AUC while improving Brier/ECE and cognitive-level or misconception accuracy on real records.
3. **Robustness:** retain useful retrieval quality under missing behavioral features, sparse history, time noise, and edge dropout.
4. **Memory cost:** provide a measured upper bound on index/graph storage per learner/course and maintain acceptable old-episode recall under a fixed memory budget.
5. **Tutoring:** show improved independent follow-up, delayed retention, or transfer in a prospective evaluation—not only better LLM-judge ratings.

Use a non-inferiority requirement for important metrics. Do not claim “better overall” by improving one score while seriously degrading another. Report a metric dashboard rather than hiding trade-offs in one composite number.

---

# Part VIII — Implementation sequence

## 24. Build order: minimum research system to full successor

### Phase 0 — Reproduce and audit the reference (required first)

1. Obtain the paper's supplementary implementation and cohort scripts from the stated Figshare record, subject to access and license terms.
2. Reproduce the reported configurations and key tables where possible.
3. Log any deviations between the paper, code, and reproduction.
4. Establish the exact input schema and event timeline.
5. Preserve the paper's result as a baseline; do not silently alter its implementation while calling it HippoRAG-Edu.

Paper-reported artifact record: [Figshare DOI 10.6084/m9.figshare.33070097](https://doi.org/10.6084/m9.figshare.33070097). This document has not independently audited that repository or verified its current files.

### Phase 1 — Data and event ledger

1. Obtain one original dataset with chronological interactions and concept labels.
2. Audit schema, missingness, timestamps, licenses, and permitted use.
3. Build event normalization and append-only event storage.
4. Add learner/course permission filters and temporal tests.
5. Build deterministic unit tests for no future leakage.

**Exit condition:** every query can be replayed with only the evidence that existed at that timestamp.

### Phase 2 — Baseline episodes and graph

1. Implement fixed-size and adaptive episode segmentation.
2. Store immutable atomic events and source pointers.
3. Build concept, item, and prerequisite ontology.
4. Build learner-private episode-to-concept edges.
5. Implement sparse PPR and baseline reranking.
6. Implement BM25 and dense search side by side.

**Exit condition:** retrieval returns traceable episodes, supports exact lexical matching, and cannot expose another learner's record.

### Phase 3 — Belief state and diagnosis

1. Add per-skill Beta or equivalent probabilistic state.
2. Add cognitive-level state separate from correctness.
3. Add uncertainty and evidence-weighting rules.
4. Add a misconception taxonomy and posterior diagnosis.
5. Calibrate with a validation set.

**Exit condition:** the system can state “likely / uncertain / insufficient evidence” and show the evidence that supports its belief.

### Phase 4 — Learned hybrid retrieval

1. Create independently annotated query-episode training pairs.
2. Train a query-aware reranker.
3. Add relation-aware graph features.
4. Add diversity and coverage selection.
5. Compare against the paper and all retrieval baselines under the same token budget.

**Exit condition:** improvement on a held-out human-labeled relevance set, not just a score that reuses the reranker's inputs.

### Phase 5 — Consolidation and bounded storage

1. Implement utility-based sampling and replay.
2. Implement duplicate detection and contrastive episode separation.
3. Implement retention, compression, archive, and deletion states.
4. Enforce a hard memory budget and prove it with stress tests.
5. Test old-episode recall under fixed storage.

**Exit condition:** storage remains bounded under a sustained event stream while important rare evidence remains recoverable.

### Phase 6 — Tutor policy and outcome feedback

1. Implement confidence-aware discrete action policy.
2. Use the same LLM and prompt constraints for memory-system comparisons.
3. Log selected evidence, chosen intervention, and response.
4. Add independent follow-up questions and delayed retention checks.
5. Run expert review, then a reviewed prospective study if permitted.

**Exit condition:** demonstrated improvement in learning-related outcomes, not merely plausible dialogue.

---

# Part IX — Suggested system layout

## 25. Modular code structure

The following is a language-agnostic reference layout. It can be implemented in Python or split between a web backend and Python model services.

```text
evilearn-mem/
|
+-- data/
|   +-- schemas/
|   |   +-- event.schema.json
|   |   +-- episode.schema.json
|   |   +-- evidence.schema.json
|   |   +-- belief.schema.json
|   +-- adapters/
|       +-- assistments/
|       +-- ednet/
|       +-- junyi/
|
+-- src/
|   +-- ingestion/
|   |   +-- normalize_event
|   |   +-- consent_and_scope
|   |   +-- event_ledger
|   |
|   +-- segmentation/
|   |   +-- rule_segmenter
|   |   +-- boundary_model
|   |
|   +-- extraction/
|   |   +-- structured_mapper
|   |   +-- text_extractor
|   |   +-- code_math_parser
|   |   +-- ontology_validator
|   |   +-- provenance_validator
|   |
|   +-- memory/
|   |   +-- episodic_store
|   |   +-- curriculum_graph
|   |   +-- learner_beliefs
|   |   +-- procedural_memory
|   |   +-- working_memory
|   |
|   +-- retrieval/
|   |   +-- lexical
|   |   +-- dense
|   |   +-- relation_ppr
|   |   +-- candidate_union
|   |   +-- learner_scope_filter
|   |   +-- reranker
|   |   +-- diversity_selector
|   |   +-- evidence_pack
|   |
|   +-- modeling/
|   |   +-- knowledge_tracing
|   |   +-- cognitive_level
|   |   +-- misconception_diagnosis
|   |   +-- calibration
|   |   +-- uncertainty
|   |
|   +-- tutoring/
|   |   +-- action_policy
|   |   +-- response_generator
|   |   +-- response_verifier
|   |   +-- outcome_logger
|   |
|   +-- consolidation/
|   |   +-- replay_sampler
|   |   +-- merge_split
|   |   +-- retention_utility
|   |   +-- archive_prune
|   |   +-- deletion_propagation
|   |
|   +-- evaluation/
|       +-- data_splits
|       +-- retrieval_labels
|       +-- prediction_metrics
|       +-- calibration_metrics
|       +-- tutoring_metrics
|       +-- privacy_tests
|       +-- scaling_tests
|
+-- experiments/
|   +-- baseline_configs/
|   +-- ablations/
|   +-- seeds/
|   +-- results/
|
+-- docs/
    +-- architecture.md
    +-- data_card.md
    +-- model_card.md
    +-- privacy_and_retention.md
    +-- reproduction_log.md
```

## 26. Storage technology choices

Start with reliable, inspectable components rather than introducing a distributed graph database prematurely.

- **Relational database:** canonical event ledger, episode metadata, learner beliefs, permissions, and provenance.
- **Object storage:** large private work artifacts such as code, diagrams, or documents, with references stored in the ledger.
- **Sparse graph representation:** typed adjacency lists or CSR matrices for PPR and graph analytics.
- **Lexical index:** BM25-capable search engine or a local inverted index.
- **Vector index:** a vector store for dense candidates; learner scope must still be enforced in query filters and post-retrieval validation.
- **Model service:** extraction, embeddings, learner-state estimation, ranking, and calibration.
- **Background worker:** replay, consolidation, archival, deletion propagation, and audits.

A graph database may become useful as the domain ontology and query complexity grow. It is not required to prove the research hypothesis. A relational source of truth plus a sparse graph index is easier to audit and reproduce at the beginning.

## 27. Logging and reproducibility requirements

For every evaluated query, store:

- query timestamp;
- available event IDs;
- model, ontology, and index versions;
- candidate IDs from each retrieval channel;
- filtering decisions;
- ranking feature values and final ranks;
- evidence-pack token count;
- predicted learner state and uncertainty;
- chosen tutoring action;
- subsequent learner outcome;
- consolidation version.

This allows an exact replay of a decision and makes it possible to identify whether an improvement came from extraction, graph structure, retrieval, prediction, or tutoring policy.

---

# Part X — Main risks and safeguards

## 28. Scientific risks

| Risk | Failure mode | Safeguard |
|---|---|---|
| Synthetic-data overfitting | Strong benchmark scores fail on real learners | Original-record evaluation and prospective validation |
| Relevance-label leakage | Ranker learns the grading rubric rather than instructional relevance | Blind human labels and feature-disjoint evaluation |
| Weak misconception labels | Wrong answers are mistaken for specific conceptual errors | Multiple evidence sources and annotator validation |
| Affect overclaim | Behavior is treated as a direct emotion measurement | Store behavior separately; validate affect against external labels |
| Graph oversmoothing | Similar episodes or concepts become indistinguishable | Pattern separation, relation typing, hard negatives |
| Popularity bias | Frequently retrieved episodes dominate memory | Utility sampling, rarity protection, retrieval-frequency caps |
| Learner data leakage | Shared graph paths expose another learner's trace | Private episode namespaces, hard scope filters, red-team tests |
| Calibration drift | Confidence becomes unreliable over time | Time-based recalibration and monitoring |
| Unbounded storage | Pruning reduces but does not bound growth | Explicit budget, archive, quota, and retention policy |
| Tutor action has no learning benefit | Better retrieval produces no durable learning gain | Independent follow-up, delayed retention, controlled study |

## 29. Privacy and student control

Learning history can be sensitive, especially for minors. The architecture should implement:

- data minimization;
- purpose limitation;
- pseudonymous learner identifiers;
- encrypted raw artifacts;
- explicit retention periods;
- permission-scoped retrieval;
- deletion propagation across source data, graph, vectors, caches, summaries, and backups;
- a learner/teacher view of important stored beliefs and the evidence behind them;
- a correction mechanism for inaccurate memories;
- a record of who accessed or changed the learner model.

Do not persist camera or microphone streams by default. If an institution wants to use them, it needs a separate consent, privacy, and validation design. A behavior proxy should never be relabeled as a ground-truth emotion.

---

# Part XI — What to claim in a thesis or paper

## 30. A defensible contribution statement

A careful contribution statement could be:

> We propose an evidence-first learner memory architecture that separates immutable instructional episodes from calibrated concept-level beliefs, explicit misconception and prerequisite structure, and intervention-outcome memory. The method combines learner-scoped hybrid retrieval with relation-aware graph propagation and utility-based bounded consolidation. We evaluate its retrieval, state-estimation, calibration, memory-retention, and tutoring outcomes under learner-disjoint chronological protocols on original educational records.

Only use the last sentence after those experiments have actually been run. Until then, describe the architecture and evaluation as proposed.

## 31. What would make this research genuinely stronger than HippoRAG-Edu?

The strongest possible result would not be “our system has a higher AUC.” It would be a set of complementary findings:

1. It retrieves more independently judged useful evidence, including exact lexical cases and misconception-related episodes.
2. It predicts learner performance at least as well while producing better calibrated uncertainty.
3. It identifies cognitive-level and misconception states more accurately than a single binary mastery estimate.
4. It preserves important old episodes under an explicit memory budget.
5. It never exposes another learner's private episode.
6. Its tutor makes better instructional decisions and improves delayed retention or transfer in a prospective test.

If only points 1–4 are demonstrated, the result is a stronger learner-memory system. If point 6 is also established, there is evidence that the memory improves tutoring rather than only retrieval infrastructure.

---

# Part XII — Research sources and how they inform the design

The following sources are used as design inputs. They do not prove that the full EviLearn-Mem combination will work.

1. **Zhang, S. (2026).** HippoRAG-Edu: dual-timescale multimodal memory graphs for evidence-grounded and calibrated intelligent tutoring. *Journal of King Saud University Computer and Information Sciences*, 38, 1123. [https://doi.org/10.1007/s44443-026-01576-8](https://doi.org/10.1007/s44443-026-01576-8).  
   Basis for episode graph, learner-conditioned PPR, time decay, replay, retention gating, pruning, and the reference evaluation limits.

2. **Bai et al. (2026).** What makes an LLM a tutor? A component-centric survey of LLM-based and agentic tutoring systems. *Vicinagearth*, 3, article 16. [Springer article](https://doi.org/10.1007/s44336-026-00047-y).  
   Motivates evaluating tutoring as a composed system, separating learner modeling, pedagogical control, grounding, orchestration, and actual learning outcomes. It discusses the limitations of proxy-based evaluation and the need for learner-facing control over learner models.

3. **Wang et al. (2026).** MCLKT: educational-objective-aware heterogeneous graph learning for multi-cognitive-level knowledge tracing. *Journal of King Saud University Computer and Information Sciences*, 38, article 1042. [Springer article](https://doi.org/10.1007/s44443-026-01500-0).  
   Supports modeling cognitive demand of an exercise separately from a learner's cognitive state and motivates an ordinal rather than purely binary notion of knowledge.

4. **“Knowledge Tracing Based on Memory Mechanism” (2025).** IEEE 4th Asia Conference on Algorithms, Computing and Machine Learning. DOI: [10.1109/CACML64929.2025.11010967](https://doi.org/10.1109/CACML64929.2025.11010967).  
   Relevant to dynamic key-value memory, concept-specific state updates, and incorporating time gaps and repeated attempts into knowledge tracing.

5. **Abdelrahman, G., Wang, Q., and Nunes, B. (2023).** Knowledge tracing: a survey. *ACM Computing Surveys*, 55(11). [https://doi.org/10.1145/3569576](https://doi.org/10.1145/3569576).  
   Background on the knowledge-tracing problem and model families; useful when selecting faithful baselines.

6. **Gutiérrez et al. (2024).** HippoRAG: neurobiologically inspired long-term memory for large language models. *NeurIPS 2024*. DOI: [10.52202/079017-1902](https://doi.org/10.52202/079017-1902).  
   Background for associative graph retrieval and PPR-based activation.

7. **Gutiérrez et al. (2025).** From RAG to memory: non-parametric continual learning for large language models. *ICML 2025*.  
   Background for non-parametric memory and continual updates.

8. **Xu et al. (2025).** A-Mem: agentic memory for LLM agents. *NeurIPS 2025*. DOI: [10.52202/085713-0593](https://doi.org/10.52202/085713-0593).  
   Relevant to self-organizing linked memories; it is a general agent-memory precedent, not an educational learner model.

9. **Heffernan and Heffernan (2014).** The ASSISTments ecosystem: building a platform that brings scientists and teachers together for minimally invasive research on human learning and teaching. *International Journal of Artificial Intelligence in Education*, 24, 470–497. DOI: [10.1007/s40593-014-0024-x](https://doi.org/10.1007/s40593-014-0024-x).  
   Source background for ASSISTments and the educational data environment.

10. **Choi et al. (2020).** EdNet: a large-scale hierarchical dataset in education. In *International Conference on Artificial Intelligence in Education*. DOI: [10.1007/978-3-030-52240-7_13](https://doi.org/10.1007/978-3-030-52240-7_13).  
    Dataset context for large-scale interaction sequences.

11. **Prinsloo, Slade, and Khalil (2023).** Multimodal learning analytics—in-between student privacy and encroachment: a systematic review. *British Journal of Educational Technology*, 54(6), 1566–1586. DOI: [10.1111/bjet.13373](https://doi.org/10.1111/bjet.13373).  
    Motivates data minimization and privacy-aware multimodal learning analytics.

---

# Final recommendation

Build EviLearn-Mem in this order:

1. **Reproduce HippoRAG-Edu exactly enough to establish a baseline.**
2. **Switch from synthetic aggregate-calibrated cohorts to original chronological learner records.**
3. **Add evidence/belief separation and calibrated per-skill learner state.**
4. **Add explicit prerequisite and misconception structure.**
5. **Preserve BM25 and dense retrieval alongside typed graph/PPR retrieval.**
6. **Train the reranker on independent human relevance judgments.**
7. **Replace retrieval-frequency-dominated replay with utility-based bounded consolidation.**
8. **Evaluate a tutor using independent follow-up and delayed learning outcomes.**

The highest-value research contribution is the **evidence–belief–instruction separation**. It attacks the central weakness of many learner-memory systems: they can store and retrieve a learner's past, but they do not always distinguish what was observed, what is inferred, how certain the inference is, and whether a teaching action actually improved learning.

That is the system to build and the claim to test.
