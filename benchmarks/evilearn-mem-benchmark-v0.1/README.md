# EviLearn-Mem Benchmark v0.1

## Scope

Version 0.1 evaluates episodic retrieval only. It is an internal, reproducible diagnostic harness built around the current repository implementation. It does not yet benchmark Bayesian mastery estimation, misconception detection, consolidation, tutoring-policy learning, or end-to-end learning gains.

## Layout

- `datasets/`: versioned benchmark cases and relevance labels.
- `baselines/`: simple ranking controls.
- `evaluators/`: ranking metrics and evaluator tests.
- `experiments/`: reserved for experiment configurations and later extensions.
- `reports/`: generated Markdown and JSON results.
- `run.js`: executes every configured ranker against the same queries.

## Dataset v0.1

`retrieval-v0.1.json` contains 16 synthetic learner episodes, 8 queries, concept nodes, typed concept edges, and graded relevance labels (0–3). It contains no real learner data. Labels were authored for controlled smoke testing and have not been independently adjudicated. It is not a substitute for a public educational dataset or human-rated retrieval benchmark.

## Methods

1. `chronological`: most recently updated episodes first.
2. `bm25`: lexical retrieval using the production BM25 implementation.
3. `dense-hash`: cosine ranking over the production deterministic feature-hash vectors. This is not a pretrained semantic embedding model.
4. `bm25+dense-hash`: equal-weight min-max normalized lexical and hashed-vector scores.
5. `full-evilearn-hybrid`: the actual `RetrievalService`, including BM25, dense-hash, learner-graph PPR, concept overlap, recency, provenance, and MMR selection.

Gemini embeddings are deliberately disabled to keep the benchmark deterministic and offline. The production service is not modified to expose benchmark-only scoring paths.

## Metrics

- Recall@5: fraction of all relevant episodes present in the top five.
- Precision@5: fraction of the top five that are relevant.
- MRR: reciprocal rank of the first relevant episode.
- nDCG@5: graded ranking quality using relevance grades 0–3.
- Latency: wall-clock time per query measured with `performance.now()`; reported as mean and sample standard deviation across query cases.

## Run

Requires the repository's supported Node.js version (22+):

```bash
npm test
npm run benchmark:retrieval
```

The runner overwrites `reports/retrieval-v0.1-results.json` and `.md`.

## Reproducibility and limitations

The data, query set, labels, cutoff timestamp, and ranker definitions are version-controlled. All methods receive the same episode corpus and query set. The run uses one pass per query, one synthetic learner, and eight queries. Latency is sensitive to machine load and JIT warm-up. The reported standard deviation is across different query cases, not repeated timing trials.

Do not interpret a higher score here as evidence of real-world superiority: the dataset is small, synthetic, and authored with the system's concept vocabulary in mind. The full system also receives concept IDs, while text-only baselines receive query text. That is an intentional feature-availability comparison, not a strictly input-matched ablation. Future versions should add independent human labels, multiple learners, harder lexical distractors, query splits, repeated timing trials, and matched-feature ablations before making research claims.
