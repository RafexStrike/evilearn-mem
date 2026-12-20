# EviLearn-Mem Retrieval Benchmark v0.2 — Run Report

Generated: 2026-12-20T07:07:43.405Z

## Run configuration

- Dataset: `evilearn-synthetic-retrieval-v0.2`
- Learners: 3
- Episodes: 24
- Queries: 12
- Cutoff: 2026-12-20T12:00:00.000Z
- Top K: 5
- Warm-up: 1 pass per query and method (excluded from latency)
- Timed repeats: 20 per query
- Embeddings: deterministic local feature hash; Gemini disabled

## Aggregate results

Values are mean ± sample standard deviation across query cases. Latency is the mean of timed repeats within each query, then summarized across queries.

| Method | nDCG@5 | Recall@5 | MRR | Precision@5 | Latency ms |
|---|---:|---:|---:|---:|---:|
| chronological | 0.4024 ± 0.2848 | 0.7500 ± 0.4523 | 0.3334 ± 0.2444 | 0.1667 ± 0.1155 | 0.0034 ± 0.0013 |
| bm25 | 0.9823 ± 0.0614 | 0.9583 ± 0.1443 | 1.0000 ± 0.0000 | 0.2167 ± 0.0577 | 0.0535 ± 0.0145 |
| dense-hash | 0.8483 ± 0.1972 | 0.9583 ± 0.1443 | 0.8194 ± 0.2702 | 0.2167 ± 0.0577 | 0.1301 ± 0.0408 |
| bm25+dense-hash | 0.9515 ± 0.1181 | 0.9583 ± 0.1443 | 0.9583 ± 0.1443 | 0.2167 ± 0.0577 | 0.1253 ± 0.0431 |
| full-evilearn-hybrid | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.2333 ± 0.0778 | 0.5817 ± 0.1334 |
| full-hybrid-no-curriculum-edges | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.2333 ± 0.0778 | 0.4194 ± 0.0594 |

## Interpretation guardrails

- These are synthetic diagnostic results, not evidence of educational effectiveness.
- The full method is evaluated on learner-filtered candidates, as are the simple baselines.
- `full-hybrid-no-curriculum-edges` removes explicit curriculum edges only. It does not disable all graph propagation because episode–concept links remain.
- Standard deviations are across query cases, not independent dataset samples.
- The dataset is small and labels are manually authored; do not claim statistical significance or general superiority.

## Per-query rankings

### chronological

| Query | Learner | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---:|---:|---:|---|
| q01 | learner-a | 0.0000 | 0.0000 | 0.1429 | learner-a-e08, learner-a-e07, learner-a-e06, learner-a-e05, learner-a-e04 |
| q02 | learner-a | 0.0000 | 0.0000 | 0.1667 | learner-a-e08, learner-a-e07, learner-a-e06, learner-a-e05, learner-a-e04 |
| q03 | learner-a | 0.3869 | 1.0000 | 0.2000 | learner-a-e08, learner-a-e07, learner-a-e06, learner-a-e05, learner-a-e04 |
| q04 | learner-a | 0.4307 | 1.0000 | 0.2500 | learner-a-e08, learner-a-e07, learner-a-e06, learner-a-e05, learner-a-e04 |
| q05 | learner-b | 0.3869 | 1.0000 | 0.2000 | learner-b-e08, learner-b-e07, learner-b-e06, learner-b-e05, learner-b-e04 |
| q06 | learner-b | 0.4307 | 1.0000 | 0.2500 | learner-b-e08, learner-b-e07, learner-b-e06, learner-b-e05, learner-b-e04 |
| q07 | learner-b | 0.5000 | 1.0000 | 0.3333 | learner-b-e08, learner-b-e07, learner-b-e06, learner-b-e05, learner-b-e04 |
| q08 | learner-b | 0.6309 | 1.0000 | 0.5000 | learner-b-e08, learner-b-e07, learner-b-e06, learner-b-e05, learner-b-e04 |
| q09 | learner-c | 0.5000 | 1.0000 | 0.3333 | learner-c-e08, learner-c-e07, learner-c-e06, learner-c-e05, learner-c-e04 |
| q10 | learner-c | 0.6309 | 1.0000 | 0.5000 | learner-c-e08, learner-c-e07, learner-c-e06, learner-c-e05, learner-c-e04 |
| q11 | learner-c | 0.9324 | 1.0000 | 1.0000 | learner-c-e08, learner-c-e07, learner-c-e06, learner-c-e05, learner-c-e04 |
| q12 | learner-c | 0.0000 | 0.0000 | 0.1250 | learner-c-e08, learner-c-e07, learner-c-e06, learner-c-e05, learner-c-e04 |

### bm25

| Query | Learner | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---:|---:|---:|---|
| q01 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e07, learner-a-e04, learner-a-e03 |
| q02 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e03, learner-a-e04, learner-a-e02, learner-a-e07, learner-a-e01 |
| q03 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e04, learner-a-e01, learner-a-e03, learner-a-e02, learner-a-e08 |
| q04 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e05, learner-a-e04, learner-a-e02, learner-a-e08, learner-a-e07 |
| q05 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e04, learner-b-e02, learner-b-e05, learner-b-e06, learner-b-e03 |
| q06 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e05, learner-b-e02, learner-b-e04, learner-b-e01, learner-b-e03 |
| q07 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e06, learner-b-e02, learner-b-e05, learner-b-e01, learner-b-e03 |
| q08 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e02, learner-b-e05, learner-b-e06, learner-b-e03 |
| q09 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e06, learner-c-e03, learner-c-e04, learner-c-e01, learner-c-e07 |
| q10 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e03, learner-c-e05, learner-c-e04, learner-c-e01 |
| q11 | learner-c | 0.7872 | 0.5000 | 1.0000 | learner-c-e08, learner-c-e03, learner-c-e04, learner-c-e01, learner-c-e06 |
| q12 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e03, learner-c-e07, learner-c-e05, learner-c-e04 |

### dense-hash

| Query | Learner | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---:|---:|---:|---|
| q01 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e03, learner-a-e06, learner-a-e07 |
| q02 | learner-a | 0.6309 | 1.0000 | 0.5000 | learner-a-e02, learner-a-e03, learner-a-e07, learner-a-e04, learner-a-e01 |
| q03 | learner-a | 0.6309 | 1.0000 | 0.5000 | learner-a-e02, learner-a-e04, learner-a-e07, learner-a-e03, learner-a-e01 |
| q04 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e05, learner-a-e02, learner-a-e03, learner-a-e04, learner-a-e01 |
| q05 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e04, learner-b-e01, learner-b-e03, learner-b-e06, learner-b-e05 |
| q06 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e05, learner-b-e02, learner-b-e01, learner-b-e08, learner-b-e03 |
| q07 | learner-b | 0.5000 | 1.0000 | 0.3333 | learner-b-e05, learner-b-e02, learner-b-e06, learner-b-e01, learner-b-e03 |
| q08 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e08, learner-b-e06, learner-b-e03, learner-b-e01 |
| q09 | learner-c | 0.6309 | 1.0000 | 0.5000 | learner-c-e02, learner-c-e06, learner-c-e07, learner-c-e08, learner-c-e04 |
| q10 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e03, learner-c-e06, learner-c-e08, learner-c-e01 |
| q11 | learner-c | 0.7872 | 0.5000 | 1.0000 | learner-c-e08, learner-c-e07, learner-c-e01, learner-c-e04, learner-c-e03 |
| q12 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e07, learner-c-e03, learner-c-e05, learner-c-e06 |

### bm25+dense-hash

| Query | Learner | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---:|---:|---:|---|
| q01 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e07, learner-a-e03, learner-a-e06 |
| q02 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e03, learner-a-e02, learner-a-e04, learner-a-e07, learner-a-e01 |
| q03 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e04, learner-a-e02, learner-a-e07, learner-a-e03, learner-a-e01 |
| q04 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e05, learner-a-e02, learner-a-e04, learner-a-e03, learner-a-e01 |
| q05 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e04, learner-b-e05, learner-b-e01, learner-b-e03, learner-b-e06 |
| q06 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e05, learner-b-e02, learner-b-e01, learner-b-e08, learner-b-e03 |
| q07 | learner-b | 0.6309 | 1.0000 | 0.5000 | learner-b-e05, learner-b-e06, learner-b-e02, learner-b-e01, learner-b-e03 |
| q08 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e08, learner-b-e06, learner-b-e02, learner-b-e03 |
| q09 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e06, learner-c-e02, learner-c-e07, learner-c-e08, learner-c-e03 |
| q10 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e03, learner-c-e06, learner-c-e08, learner-c-e01 |
| q11 | learner-c | 0.7872 | 0.5000 | 1.0000 | learner-c-e08, learner-c-e03, learner-c-e07, learner-c-e01, learner-c-e04 |
| q12 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e03, learner-c-e07, learner-c-e05, learner-c-e06 |

### full-evilearn-hybrid

| Query | Learner | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---:|---:|---:|---|
| q01 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e03, learner-a-e07, learner-a-e04 |
| q02 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e03, learner-a-e04, learner-a-e02, learner-a-e05, learner-a-e01 |
| q03 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e04, learner-a-e03, learner-a-e01, learner-a-e02, learner-a-e05 |
| q04 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e05, learner-a-e03, learner-a-e04, learner-a-e02, learner-a-e01 |
| q05 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e04, learner-b-e05, learner-b-e02, learner-b-e06, learner-b-e08 |
| q06 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e05, learner-b-e04, learner-b-e02, learner-b-e08, learner-b-e07 |
| q07 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e06, learner-b-e02, learner-b-e05, learner-b-e08, learner-b-e07 |
| q08 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e08, learner-b-e02, learner-b-e05, learner-b-e06 |
| q09 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e06, learner-c-e08, learner-c-e05, learner-c-e03, learner-c-e04 |
| q10 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e04, learner-c-e03, learner-c-e08, learner-c-e05 |
| q11 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e08, learner-c-e05, learner-c-e06, learner-c-e03, learner-c-e04 |
| q12 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e03, learner-c-e07, learner-c-e08, learner-c-e05 |

### full-hybrid-no-curriculum-edges

| Query | Learner | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---:|---:|---:|---|
| q01 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e07, learner-a-e04, learner-a-e08 |
| q02 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e03, learner-a-e04, learner-a-e02, learner-a-e07, learner-a-e01 |
| q03 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e04, learner-a-e01, learner-a-e03, learner-a-e02, learner-a-e08 |
| q04 | learner-a | 1.0000 | 1.0000 | 1.0000 | learner-a-e05, learner-a-e04, learner-a-e02, learner-a-e08, learner-a-e07 |
| q05 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e04, learner-b-e02, learner-b-e05, learner-b-e06, learner-b-e08 |
| q06 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e05, learner-b-e02, learner-b-e04, learner-b-e08, learner-b-e07 |
| q07 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e06, learner-b-e02, learner-b-e05, learner-b-e08, learner-b-e07 |
| q08 | learner-b | 1.0000 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e02, learner-b-e05, learner-b-e06, learner-b-e08 |
| q09 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e06, learner-c-e03, learner-c-e04, learner-c-e07, learner-c-e01 |
| q10 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e03, learner-c-e08, learner-c-e05, learner-c-e06 |
| q11 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e08, learner-c-e05, learner-c-e03, learner-c-e04, learner-c-e07 |
| q12 | learner-c | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e03, learner-c-e07, learner-c-e08, learner-c-e05 |

## Reproduction

```bash
npm run benchmark:retrieval:v0.2
```

Optional timing repeats:

```bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.2
```
