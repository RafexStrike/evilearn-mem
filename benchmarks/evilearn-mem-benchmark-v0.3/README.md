# EviLearn-Mem Retrieval Benchmark v0.3

## Purpose

v0.3 expands the v0.2 retrieval diagnostic from three learners and 24 episodes to eight synthetic learners and 112 episodes. It adds explicit query-family labels, lexical hard-negative distractors, per-learner and per-query-type result slices, and dataset integrity tests.

This remains a benchmark package only. It does not modify production source files.

## Directory

```text
evilearn-mem-benchmark-v0.3/
├── baselines/
│   └── rankers.js
├── datasets/
│   └── retrieval-v0.3.json
├── evaluators/
│   ├── dataset.test.js
│   ├── ranking.js
│   └── ranking.test.js
├── experiments/
│   └── README.md
├── reports/
├── README.md
└── run.js
```

## Changes from v0.2

- Eight synthetic learners rather than three.
- 112 episodes (14 per learner) rather than 24.
- 32 queries (four per learner) rather than 12.
- Four query families: direct, paraphrase, prerequisite-oriented, and hard-negative.
- Hard-negative episodes with overlapping topical vocabulary but different evidence.
- Per-learner and per-query-type metric slices.
- Dataset integrity tests for relevance IDs, learner ownership, and concept references.
- Default 10 timed repeats per query and method, after one excluded warm-up pass.

## Dataset design

The dataset covers 12 concept areas: callbacks, asynchronous JavaScript, event loop, promises, lexical scope, closures, HTTP, authentication, database transactions, SQL joins, caching, and error handling.

Each learner has 12 concept-focused episodes and two synthetic distractor episodes. Queries have manually authored graded relevance labels from 0 to 3. Query-family labels are intended to support descriptive error analysis.

**Important:** all learners, episodes, queries, and relevance labels are synthetic and manually authored. They are not real learner records, independently adjudicated labels, or a representative learner population. Repeated template structure across learner profiles may make this benchmark easier than real-world retrieval.

## Methods

1. `chronological`
2. `bm25`
3. `dense-hash`
4. `bm25+dense-hash`
5. `full-evilearn-hybrid`
6. `full-hybrid-no-curriculum-edges`

The full method calls the production `RetrievalService`. Gemini embeddings are disabled; the service uses deterministic local feature hashing.

The final method removes only `conceptEdges` from the state supplied to the service. Episode-to-concept graph links remain. It tests explicit curriculum-edge contribution, not the complete contribution of PPR or all graph structure.

All methods rank only episodes belonging to the query learner. This prevents cross-learner episodes from entering candidate rankings, but it is not a privacy/security test of a deployed system.

## Metrics

At K=5:

- nDCG@5
- Recall@5
- MRR
- Precision@5
- Mean latency

The report includes aggregate metrics and descriptive slices by learner and query type. Means and sample standard deviations are calculated across query cases. Those standard deviations are not independent-sample uncertainty estimates.

## Integration

Copy this folder into:

`benchmarks/evilearn-mem-benchmark-v0.3/`

Add the following entry to the root `package.json` scripts object, preserving the existing v0.1 and v0.2 entries:

```json
"benchmark:retrieval:v0.3": "node benchmarks/evilearn-mem-benchmark-v0.3/run.js"
```

## Run

```bash
npm run benchmark:retrieval:v0.3
```

Optional repeat count:

```bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.3
```

The runner accepts integer repeat counts from 1 through 100. Default is 10 timed repeats per query and method, plus one warm-up pass.

Run benchmark package tests from its directory:

```bash
node --test evaluators/*.test.js
```

The runner writes:

- `reports/retrieval-v0.3-results.json`
- `reports/retrieval-v0.3-results.md`

## Interpretation limits

- Synthetic diagnostic data is not evidence of educational effectiveness.
- Manual relevance labels can encode author expectations and construction bias.
- Eight synthetic learners do not constitute a learner-disjoint generalization study.
- Query-family slices are diagnostic subsets of the same dataset, not external validation sets.
- No statistical significance or general superiority claim should be made.
- The no-curriculum-edge ablation retains episode–concept links and graph propagation.
- Latency depends on hardware, runtime, candidate count, and execution conditions.
