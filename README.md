# EviLearn-Mem — End-to-end learner memory implementation

**Runtime:** Node.js 22+ (tested with Node 24)  
**Language:** JavaScript ES modules  
**Storage:** atomic JSON file store (single-process development/research backend)  
**LLM:** optional Gemini `gemini-3.1-flash-lite`  
**Embeddings:** optional Gemini `gemini-embedding-2`; deterministic local feature-hash fallback works without an API key.

EviLearn-Mem keeps four concerns separate:

1. **Event ledger:** immutable, append-only observations.
2. **Episodic memory:** time-bounded groups of learning events.
3. **Belief and curriculum memory:** Bayesian concept mastery estimates, uncertainty, misconception hypotheses, and typed prerequisite edges.
4. **Procedural memory:** teaching actions and observed outcomes.

Retrieval merges BM25, dense-vector similarity, and learner-conditioned Personalized PageRank (PPR). A weighted feature ranker orders candidates, MMR reduces duplicate evidence, and a token estimate enforces a context budget. A rule-based policy is the default. LinUCB is implemented as an opt-in experimental component and updates from recorded outcomes. Consolidation refreshes summaries and archives low-utility episodes; it does not delete source events.

> Research note: this is a working research prototype, not a validated claim that EviLearn-Mem beats HippoRAG-Edu. The default JSON storage, local hashed embedding fallback, handcrafted reranker, and rule-based teacher policy are baselines. A defensible performance claim requires learner-disjoint, chronological experiments and independently annotated retrieval relevance.

## 1. Quick start

```bash
cp .env.example .env
npm install
npm test
npm run demo
npm start
```

The app binds to `127.0.0.1:5050` by default. Open `http://127.0.0.1:5050/api/health`.

### Gemini setup

Add an API key to `.env`:

```env
GEMINI_API_KEY=your_google_ai_studio_key
GEMINI_MODEL=gemini-3.1-flash-lite
USE_GEMINI_EXTRACTION=true
USE_GEMINI_TUTOR=true
USE_GEMINI_EMBEDDINGS=true
GEMINI_EMBEDDING_MODEL=gemini-embedding-2
```

The text-generation model remains exactly `gemini-3.1-flash-lite`. Embedding is a separate task and uses Google's embedding model `gemini-embedding-2`. Both are optional. When no key is configured, or an API call fails, the application uses local feature hashing and deterministic extraction/policy fallbacks. API keys are read only by the backend and must not be exposed in browser code.

Gemini calls are not needed by the test suite. Do not send identifiable learner data to a third-party API without the required consent and institutional approval. The extraction prompt avoids requesting emotion, personality, disability, or motivation labels.

## 2. Run the tests

```bash
npm test
```

The tests use Node's built-in `node:test` runner. They do not call Gemini or require internet access.

## 3. API workflow

### 3.1 Add curriculum concepts

```bash
curl -X POST http://127.0.0.1:5050/api/concepts \
  -H 'content-type: application/json' \
  -d '{"id":"functions","name":"Functions","description":"Reusable blocks of code."}'

curl -X POST http://127.0.0.1:5050/api/concepts \
  -H 'content-type: application/json' \
  -d '{"id":"callbacks","name":"Callbacks"}'

curl -X POST http://127.0.0.1:5050/api/concept-edges \
  -H 'content-type: application/json' \
  -d '{"source":"functions","target":"callbacks","type":"prerequisite_of","weight":1}'
```

Curriculum node `type` values: `concept`, `skill`, `exercise`, `misconception`, `strategy`, `intervention` (defaults to `concept`). Supported edge types: `prerequisite_of`, `part_of`, `related_to`, `tests`, `corrected_by`, `uses_strategy`. `prerequisite_of` points from prerequisite to dependent concept.

### 3.2 Record an interaction

```bash
curl -X POST http://127.0.0.1:5050/api/events \
  -H 'content-type: application/json' \
  -d '{
    "learnerId":"learner-17",
    "sessionId":"session-1",
    "taskId":"callback-task-1",
    "concepts":[{"id":"callbacks","name":"Callbacks"}],
    "question":"What is a callback?",
    "answerText":"A function passed into another function.",
    "explanation":"The caller can invoke it later.",
    "correct":true,
    "latencyMs":18000,
    "hintCount":0,
    "source":"quiz"
  }'
```

Required fields: `learnerId`, `correct` (boolean), and at least one `conceptId` or `concept`. Optional misconception candidates can be supplied:

```json
{
  "misconceptionCandidates": [{
    "misconceptionId": "callback-always-immediate",
    "conceptId": "callbacks",
    "label": "A callback always runs immediately",
    "evidence": "It always runs immediately.",
    "strength": 0.55,
    "supportsHypothesis": true
  }]
}
```

One wrong final answer alone is not enough to confirm a misconception. The update algorithm keeps the hypothesis provisional until repeated supporting evidence crosses its confirmation rule.

### 3.3 Retrieve learner evidence

```bash
curl -X POST http://127.0.0.1:5050/api/retrieve \
  -H 'content-type: application/json' \
  -d '{"learnerId":"learner-17","query":"when does a callback execute?","conceptIds":["callbacks"],"topK":8,"tokenBudget":1800}'
```

Retrieval is learner-private by default. It only returns the requested learner's episodes. Shared curriculum concepts can route the graph walk, but private episode content from other learners is not returned.

### 3.4 Select a teaching action

```bash
curl -X POST http://127.0.0.1:5050/api/policy/select \
  -H 'content-type: application/json' \
  -d '{"learnerId":"learner-17","conceptId":"callbacks","evidenceIds":["EPISODE_ID"],"language":"bn"}'
```

The default policy is rule-based and has a hard gate against advancing while mastery is low or uncertainty is high. Set `useBandit:true` only for controlled experiments. The optional LinUCB component is not a recommendation to explore on production learners without an approved experiment design.

### 3.5 Record intervention outcome

Use the `intervention.id` returned by the previous endpoint:

```bash
curl -X POST http://127.0.0.1:5050/api/policy/outcomes \
  -H 'content-type: application/json' \
  -d '{"learnerId":"learner-17","interventionId":"INTERVENTION_ID","transferCorrect":true,"measurementDelayHours":24}'
```

The recorded outcome updates procedural memory and the persisted LinUCB model. The reward is a research proxy. It is not a causal estimate of intervention effectiveness.

### 3.6 Consolidate memory

```bash
curl -X POST http://127.0.0.1:5050/api/consolidate \
  -H 'content-type: application/json' \
  -d '{"learnerId":"learner-17"}'
```

Consolidation recalculates episode utility, refreshes concept summaries, and archives old low-utility episodes. Original events remain available as the evidence ledger. Archived episodes are excluded from normal retrieval.

### 3.7 Read and delete learner data

```bash
curl http://127.0.0.1:5050/api/learners/learner-17/state
curl -X DELETE http://127.0.0.1:5050/api/learners/learner-17
```

Deletion removes the learner's events, episodes, beliefs, misconception hypotheses, interventions, outcomes, and dependent episode references from this store. Production deployments must also handle backups, logs, caches, exports, and any external embedding/vector databases.

## 4. Architecture and algorithms

```text
                LEARNER INTERACTION
                         |
                         v
                 IMMUTABLE EVENT LEDGER
                         |
                         v
                 ADAPTIVE EPISODE BUILDER
                         |
          +--------------+----------------+
          |              |                |
          v              v                v
     EPISODIC       BAYESIAN BELIEF   CURRICULUM GRAPH
      MEMORY          MEMORY          + MISCONCEPTIONS
          |              |                |
          +--------------+----------------+
                         |
                         v
                HYBRID RETRIEVAL
             BM25 + DENSE + GRAPH PPR
                         |
                         v
               FEATURE RERANKING + MMR
                         |
                         v
                EVIDENCE CONTEXT PACK
                         |
                         v
            RULE POLICY / OPTIONAL LINUCB
                         |
                         v
               INTERVENTION RECORD
                         |
                         v
              OBSERVED LEARNING OUTCOME
                         |
                         v
               PROCEDURAL MEMORY
                         |
                         v
                 CONSOLIDATION
```

### Mathematical components

- **Mastery estimate:** Bayesian posterior update using guess/slip likelihoods, then a small learning transition. Time decay regresses the current estimate toward a concept prior.
- **Uncertainty:** normalized binary entropy. Evidence count is stored separately because confidence from a probability alone does not show how much evidence supports it.
- **Misconception:** odds update from a candidate's evidence strength. The strength-to-likelihood mapping is an explicit heuristic that requires calibration against human labels.
- **Lexical retrieval:** BM25.
- **Dense retrieval:** cosine similarity over Gemini embeddings, or local feature-hash vectors as a no-key fallback. The fallback is not semantic embedding.
- **Graph retrieval:** sparse adjacency-list Personalized PageRank with weighted typed concept edges and episode-to-concept links.
- **Reranking:** normalized weighted feature score. The weights are fixed research baselines; train a learning-to-rank model only after collecting independent query–candidate relevance labels.
- **Diversity:** greedy Maximal Marginal Relevance (MMR).
- **Intervention:** heuristic action utility with cost and safety penalties. Optional LinUCB is implemented for controlled research, not enabled by default.
- **Consolidation:** utility score from retrieval, importance, novelty, transfer evidence, and redundancy. Low-utility old episodes are archived, not erased.

## 5. Important limitations and next research steps

1. **Persistence:** atomic JSON persistence is suitable for a single-process research prototype. It is not a multi-instance database. Replace it with PostgreSQL/SQLite plus a vector store before production or large experiments.
2. **Episode segmentation:** fixed rules are used. Learn or evaluate boundaries against independently annotated episodes.
3. **Misconception inference:** Bayesian evidence strength is heuristic. Build a misconception taxonomy and a human-annotated dataset before claiming diagnostic accuracy.
4. **Dense fallback:** local hash vectors are lexical features, not semantic vectors. Enable Gemini embeddings or another evaluated embedding model for semantic retrieval.
5. **Reranker:** weights are hand-set. Train LambdaMART or another ranking model only after independent relevance judgments exist.
6. **Teaching quality:** the action policy is a transparent baseline. Learning gain requires delayed tests, transfer tasks, and preferably controlled intervention studies.
7. **Calibration:** BKT parameters are starting values. Fit and calibrate them on chronological learner-disjoint validation data.
8. **Multi-process safety:** this JSON store is not safe for multiple server instances writing to the same file. Use a transactional database and migrations.
9. **Privacy:** learner records are sensitive educational data. Define retention, consent, access control, encryption, deletion, and audit policies before deployment.
10. **Research comparison:** to claim improvement over HippoRAG-Edu, reproduce its baseline and evaluate both on the same original records, splits, relevance labels, and context budget. The uploaded paper itself states that original-record learner-disjoint evaluation and independent relevance assessment are still needed.

## 6. Gemini API behavior

- Text extraction/tutor language uses `gemini-3.1-flash-lite`.
- Dense vectors use the distinct model `gemini-embedding-2`.
- The Gemini SDK is imported lazily only when an API key and the relevant feature flag are enabled.
- Failed Gemini calls fall back to local algorithms; the ingestion path does not depend on a successful generation call.
- The test suite uses a fake/no-op Gemini configuration.

See Google's current [Gemini 3.1 Flash-Lite model documentation](https://docs.cloud.google.com/gemini/platform/models/gemini/3-1-flash-lite), [JavaScript SDK documentation](https://googleapis.github.io/js-genai/), and [embedding model documentation](https://docs.cloud.google.com/gemini/platform/models/embeddings/get-text-embeddings).
