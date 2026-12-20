# EviLearn-Mem Benchmark v0.2

## Purpose

Version 0.2 extends the v0.1 episodic-retrieval diagnostic with a multi-learner synthetic corpus, learner-filtered candidate pools, repeated timing with warm-up, per-query output, and a controlled curriculum-edge ablation.

It is a benchmark package only. It does not modify production source files.

## Directory

```text
evilearn-mem-benchmark-v0.2/
├── baselines/
│   └── rankers.js
├── datasets/
│   └── retrieval-v0.2.json
├── evaluators/
│   ├── ranking.js
│   └── ranking.test.js
├── experiments/
├── reports/
├── README.md
└── run.js
```

## What changed from v0.1

- Three synthetic learners rather than one.
- 24 episodes and 12 queries.
- Query-specific learner identity; all methods rank only that learner’s episodes.
- Additional concept families and explicit curriculum edges.
- Lexical variation and cross-learner distractors.
- One warm-up pass and configurable repeated latency trials.
- Per-query rankings in the JSON and Markdown reports.
- A curriculum-edge ablation using the production `RetrievalService`.

## Methods

1. `chronological`
2. `bm25`
3. `dense-hash`
4. `bm25+dense-hash`
5. `full-evilearn-hybrid`
6. `full-hybrid-no-curriculum-edges`

The final method removes only `conceptEdges` from the state supplied to the service. Episode-to-concept graph links remain. It therefore tests the contribution of explicit curriculum graph edges, not the complete contribution of PPR or all graph structure.

## Metrics

- Recall@5
- Precision@5
- MRR
- nDCG@5
- Mean latency per query

The evaluator reports means and sample standard deviations across query cases. Latency is averaged over repeated timed trials after a warm-up pass.

## Integration

Copy this folder into the repository at:

`benchmarks/evilearn-mem-benchmark-v0.2/`

Then add this script to the root `package.json` scripts object:

```json
"benchmark:retrieval:v0.2": "node benchmarks/evilearn-mem-benchmark-v0.2/run.js"
```

Do not replace the existing v0.1 script.

## Run

```bash
npm run benchmark:retrieval:v0.2
```

Optional repeat count (default 5 timed runs per query and method):

```bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.2
```

The runner writes:

- `reports/retrieval-v0.2-results.json`
- `reports/retrieval-v0.2-results.md`

## Important limitations

This remains a manually authored synthetic benchmark. Relevance labels are not independently adjudicated. The three learner profiles do not constitute a representative learner population. The benchmark is useful for engineering diagnostics and controlled ablations, not claims of general retrieval superiority or improved learning outcomes.

The no-curriculum-edges ablation is not a full PPR-off ablation. The production service has no public switch for disabling PPR, and changing its implementation would violate the goal of keeping the benchmark package self-contained and production code untouched.
