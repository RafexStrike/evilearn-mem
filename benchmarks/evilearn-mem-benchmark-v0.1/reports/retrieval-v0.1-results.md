# EviLearn-Mem Retrieval Benchmark v0.1

- Dataset: `evilearn-synthetic-retrieval-v0.1` (8 queries, 16 episodes)
- Provenance: Authored synthetic benchmark data; no real learner records or external dataset claims.
- Cutoff: 2026-12-20T12:00:00.000Z
- K: 5
- Repeats: 1 (this is a smoke/diagnostic run, not a statistical evaluation)

## Results

Values are mean ± sample standard deviation across query cases.

### nDCG@5

```text
chronological          0.2043 ± 0.1231
bm25                   0.8839 ± 0.1216
dense-hash             0.4900 ± 0.3832
bm25+dense-hash        0.8570 ± 0.1553
full-evilearn-hybrid   0.9832 ± 0.0254
```

### Recall@5

```text
chronological          0.3542 ± 0.0589
bm25                   0.9167 ± 0.1543
dense-hash             0.5833 ± 0.4272
bm25+dense-hash        0.7917 ± 0.2480
full-evilearn-hybrid   1.0000 ± 0.0000
```

### MRR

```text
chronological          0.4000 ± 0.2587
bm25                   1.0000 ± 0.0000
dense-hash             0.5781 ± 0.3743
bm25+dense-hash        1.0000 ± 0.0000
full-evilearn-hybrid   1.0000 ± 0.0000
```

### Mean latency (ms/query)

```text
chronological          1.2003 ± 3.3785
bm25                   0.9110 ± 1.6842
dense-hash             0.6555 ± 0.3490
bm25+dense-hash        0.4628 ± 0.1681
full-evilearn-hybrid   2.6924 ± 1.4044
```

## Interpretation and limitations

This dataset is synthetic and small. Labels are hand-authored, not independently adjudicated. The full method uses the repository's current BM25 + deterministic feature-hash dense similarity + learner graph PPR + concept and recency features; it does not use Gemini embeddings. Baselines are controlled diagnostic rankers, not published systems. A single run and eight queries cannot support claims of superiority, statistical significance, or real-world educational effectiveness.

The chronological baseline is a simple recency control. BM25 and dense-hash isolate lexical and local hashed-vector signals. BM25+dense-hash is a simple equal-weight combination. Full EviLearn-Hybrid invokes the actual RetrievalService.

## Reproduce

```bash
npm run benchmark:retrieval
```

Machine-dependent latency should be compared only on the same machine and runtime.
