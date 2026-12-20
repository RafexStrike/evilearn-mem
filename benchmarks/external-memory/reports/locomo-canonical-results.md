# LoCoMo — Retrieval evaluation

Episodes: 5882 | Queries: 1977 | k=5 | timed repeats=10

No LLM calls were made. Results evaluate retrieval evidence IDs, not answer generation.

| Method | Recall@5 | Precision@5 | MRR | nDCG@5 | Mean latency (ms) |
|---|---:|---:|---:|---:|---:|
| chronological | 0.0122 | 0.0045 | 0.0173 | 0.0074 | 0.590 |
| bm25 | 0.4320 | 0.0975 | 0.3470 | 0.3408 | 4.984 |
| dense-hash | 0.0961 | 0.0215 | 0.0842 | 0.0680 | 4.480 |
| evilearn-hybrid | 0.4320 | 0.0975 | 0.3262 | 0.3408 | 15.819 |

## Interpretation warnings

- The adapter's evidence mapping determines the meaning of relevance. Review conversion notes before comparing scores.
- LoCoMo QA evidence and LongMemEval evidence are not necessarily equivalent granularities.
- MemoryAgentBench native task formats require a task-specific mapping into the documented normalized input.
- These are retrieval-only results. They are not the original benchmarks' end-to-end scores.