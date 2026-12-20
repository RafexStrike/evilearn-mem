# EviLearn-Mem Retrieval Benchmark v0.2
## Experimental Report

**Run date:** 20 December 2026  
**Dataset:** `evilearn-synthetic-retrieval-v0.2`  
**Benchmark version:** v0.2  
**Timed repeats:** 20 per query and method  
**Embedding mode:** Deterministic local feature hash; Gemini embeddings disabled

---

## 1. Executive Summary

EviLearn-Mem Retrieval Benchmark v0.2 evaluates retrieval quality across three synthetic learners, 24 memory episodes, and 12 retrieval queries. It compares six retrieval methods: chronological ordering, BM25, dense feature-hash similarity, a BM25/dense-hash combination, the full EviLearn-Mem hybrid retriever, and a curriculum-edge ablation of that hybrid.

The full EviLearn-Mem hybrid achieved:

| Metric | Result |
|---|---:|
| nDCG@5 | **1.0000 ± 0.0000** |
| Recall@5 | **1.0000 ± 0.0000** |
| MRR | **1.0000 ± 0.0000** |
| Precision@5 | **0.2333 ± 0.0778** |
| Mean latency | **0.5817 ± 0.1334 ms** |

BM25 was the strongest non-hybrid baseline, with nDCG@5 of 0.9823 and MRR of 1.0000. The full hybrid therefore showed a modest aggregate ranking-quality improvement over BM25 on this dataset, while requiring higher retrieval time.

The `full-hybrid-no-curriculum-edges` ablation produced the same aggregate ranking metrics as the full hybrid, with a lower mean latency of 0.4194 ms. In this particular experiment, removing explicit curriculum concept edges did not change the measured top-five ranking metrics. This does not establish that curriculum edges are generally unnecessary: the dataset is small, synthetic, and manually labelled, and the ablation retains episode–concept graph links and other graph propagation.

**Main conclusion:** v0.2 demonstrates that the current EviLearn-Mem hybrid can retrieve the manually labelled relevant episodes in this small synthetic test set. It does not establish general superiority, educational effectiveness, or statistical significance.

---

## 2. Objectives

The v0.2 benchmark extends the initial retrieval evaluation in several ways:

1. Evaluate retrieval across multiple learner profiles rather than a single learner.
2. Check that retrieved memories belong to the learner associated with the query.
3. Compare the hybrid retriever against lexical, dense, combined, and chronological baselines.
4. Include an ablation that removes explicit curriculum concept edges while retaining the rest of the hybrid retrieval pipeline.
5. Measure ranking quality and retrieval latency.
6. Record per-query rankings so aggregate results can be inspected rather than treated as a black box.

The benchmark is designed as a diagnostic evaluation of retrieval behavior. It is not a test of whether the tutor improves learning outcomes.

---

## 3. Dataset

### 3.1 Dataset summary

| Property | Value |
|---|---:|
| Dataset identifier | `evilearn-synthetic-retrieval-v0.2` |
| Learners | 3 |
| Episodes | 24 |
| Queries | 12 |
| Concept nodes | 10 |
| Explicit curriculum concept edges | 6 |
| Relevance scale | 0–3 |
| Retrieval cutoff | `2026-12-20T12:00:00.000Z` |
| Evaluation cutoff | Top 5 |

The dataset contains three synthetic learners, each with eight memory episodes. The queries cover topics including callbacks, asynchronous execution, the event loop, promises, scope, closures, HTTP, transactions, SQL joins, and authentication.

### 3.2 Relevance labels

Each query has manually authored graded relevance labels from 0 to 3. Higher values indicate that an episode is more relevant to the query.

These labels are benchmark annotations, not independent human adjudications. The benchmark therefore measures agreement with the authored labels; it does not establish that the labels represent a broader educational ground truth.

### 3.3 Learner isolation

Each query is associated with one learner. The benchmark evaluates each method against that learner's candidate episodes. The simple baselines are explicitly given learner-filtered candidates, while the full retrieval service applies its learner filter.

This is important because a learner-memory retrieval system must not return another learner's private memory as a relevant result.

### 3.4 Dataset limitations

- The dataset is synthetic and contains only 24 episodes.
- There are only 12 query cases.
- Relevance labels were manually authored and were not independently adjudicated.
- The benchmark does not include real learner histories or classroom observations.
- The results may reflect the wording and construction of this particular dataset.

---

## 4. Methods Compared

Six methods were evaluated.

### 4.1 Chronological

Ranks episodes by recency rather than query relevance. This provides a simple reference point for determining whether query-aware retrieval is useful.

### 4.2 BM25

Uses lexical matching between the query and episode text. It is a strong sparse-retrieval baseline and performed particularly well on this dataset.

### 4.3 Dense hash

Uses deterministic local feature-hash representations to estimate semantic similarity. It does not use Gemini embeddings.

### 4.4 BM25 + dense hash

Combines lexical and dense feature-hash signals. This tests whether combining the two simpler retrieval signals improves ranking over either one alone.

### 4.5 Full EviLearn-Mem hybrid

Uses the production `RetrievalService` and its hybrid retrieval pipeline. The configured scoring signals include:

- Lexical similarity
- Dense similarity
- Learner-conditioned graph propagation
- Concept overlap
- Misconception matching
- Recency
- Provenance

The full service also applies its retrieval filtering and ranking behavior. Gemini embeddings were disabled for this run, so the dense signal used the deterministic local feature-hash fallback.

### 4.6 Full hybrid without curriculum edges

Runs the full hybrid retriever with explicit curriculum concept edges removed from the supplied graph state.

**Ablation boundary:** this does not disable all graph propagation. Episode–concept links remain, and the other retrieval features remain active. The experiment therefore isolates the effect of explicit curriculum concept edges only; it is not a no-graph or no-PPR baseline.

---

## 5. Evaluation Metrics

All ranking metrics are evaluated at a cutoff of five retrieved episodes.

### 5.1 nDCG@5

Normalized Discounted Cumulative Gain measures ranking quality while accounting for graded relevance. It rewards placing highly relevant episodes near the top of the result list.

### 5.2 Recall@5

Measures the proportion of relevant episodes retrieved within the top five.

### 5.3 MRR

Mean Reciprocal Rank measures how early the first relevant episode appears. A value of 1.0 means the first result is relevant for every evaluated query.

### 5.4 Precision@5

Measures the proportion of the five retrieved episodes that are relevant.

### 5.5 Latency

The runner performs one warm-up pass per query and method, excluded from latency measurement. It then performs 20 timed repeats per query. The report summarizes the mean latency for each query and then reports the mean and sample standard deviation across query cases.

Latency is environment-dependent and should be interpreted as a measurement from this run, not a general performance guarantee.

### 5.6 Standard deviation

The reported standard deviations are across the 12 query cases. They are not standard deviations across independent datasets or independent learner populations.

---

## 6. Aggregate Results

Values are mean ± sample standard deviation across query cases. Latency is the mean of timed repeats within each query, then summarized across queries.

| Method | nDCG@5 | Recall@5 | MRR | Precision@5 | Latency (ms) |
|---|---:|---:|---:|---:|---:|
| Chronological | 0.4024 ± 0.2848 | 0.7500 ± 0.4523 | 0.3334 ± 0.2444 | 0.1667 ± 0.1155 | 0.0034 ± 0.0013 |
| BM25 | 0.9823 ± 0.0614 | 0.9583 ± 0.1443 | 1.0000 ± 0.0000 | 0.2167 ± 0.0577 | 0.0535 ± 0.0145 |
| Dense hash | 0.8483 ± 0.1972 | 0.9583 ± 0.1443 | 0.8194 ± 0.2702 | 0.2167 ± 0.0577 | 0.1301 ± 0.0408 |
| BM25 + dense hash | 0.9515 ± 0.1181 | 0.9583 ± 0.1443 | 0.9583 ± 0.1443 | 0.2167 ± 0.0577 | 0.1253 ± 0.0431 |
| **Full EviLearn-Mem hybrid** | **1.0000 ± 0.0000** | **1.0000 ± 0.0000** | **1.0000 ± 0.0000** | **0.2333 ± 0.0778** | **0.5817 ± 0.1334** |
| Full hybrid without curriculum edges | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.2333 ± 0.0778 | 0.4194 ± 0.0594 |

### 6.1 Key observations

**The full hybrid reached perfect measured nDCG@5, Recall@5, and MRR.** It retrieved all relevant episodes within the top five and ranked the first relevant episode first for every query in this test set.

**BM25 was already a very strong baseline.** It achieved 0.9823 nDCG@5 and 1.0000 MRR. The gap between BM25 and the full hybrid is therefore small in aggregate nDCG@5.

**Dense hash was weaker than BM25 on ranking quality.** It achieved 0.8483 nDCG@5 and 0.8194 MRR, although its Recall@5 was 0.9583.

**Combining BM25 and dense hash did not outperform BM25 alone on this dataset.** Its nDCG@5 was 0.9515 and MRR was 0.9583.

**The full hybrid had higher latency.** Its mean latency was 0.5817 ms, compared with 0.0535 ms for BM25. This is a measured difference in this execution environment; it should not be generalized without repeated runs on controlled hardware.

**Removing explicit curriculum edges did not change the aggregate ranking metrics.** The ablation matched the full hybrid on all four ranking metrics and had lower measured latency. This is a result about this dataset and this specific ablation, not proof that curriculum edges have no value in other settings.

---

## 7. Per-Query Results

The tables below preserve the per-query metrics and top-five episode IDs reported by the benchmark runner.

### 7.1 Chronological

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

### 7.2 BM25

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

### 7.3 Dense hash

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

### 7.4 BM25 + dense hash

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

### 7.5 Full EviLearn-Mem hybrid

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

### 7.6 Full hybrid without curriculum edges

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

---

## 8. Analysis

### 8.1 Hybrid retrieval versus BM25

BM25 is a demanding baseline in this experiment. Its mean nDCG@5 of 0.9823 and MRR of 1.0000 show that lexical matching already places a relevant episode first for every query, while missing or misordering some additional relevant episodes in the top five.

The full hybrid reaches 1.0000 on both nDCG@5 and Recall@5. This is a measurable improvement against the manually authored relevance labels in this benchmark. However, the difference is small, and the limited dataset does not support a claim that the hybrid will outperform BM25 on unseen learners or real educational histories.

### 8.2 Dense retrieval

Dense hash achieves high recall but lower MRR and nDCG than BM25. This indicates that it often finds relevant episodes but does not always rank the best match first. In this dataset, lexical overlap is a particularly effective signal.

The combined BM25 + dense-hash method does not improve on BM25's aggregate ranking scores. This suggests that simply combining lexical and deterministic feature-hash similarity is not sufficient to improve ranking on these queries.

### 8.3 Curriculum-edge ablation

The full hybrid and the no-curriculum-edge variant have identical aggregate ranking scores:

- nDCG@5: 1.0000
- Recall@5: 1.0000
- MRR: 1.0000
- Precision@5: 0.2333

The ablation has a lower mean latency in this run. Because the full hybrid already reaches the ceiling on the ranking metrics, this benchmark cannot show whether curriculum edges would help on more difficult queries.

The correct interpretation is narrow: **explicit curriculum concept edges did not change the measured ranking metrics on this v0.2 dataset.** A larger dataset with queries that require prerequisite or multi-hop concept relationships is needed to evaluate their contribution properly.

### 8.4 Precision@5

Precision@5 is relatively low for all methods, including the full hybrid. This is not inconsistent with perfect Recall@5: the top-five result list can contain all relevant episodes while also containing non-relevant episodes.

The full hybrid's Precision@5 of 0.2333 reflects the ratio of relevant retrieved episodes to the five returned candidates, averaged across queries. This metric should be considered alongside graded ranking metrics rather than interpreted alone.

### 8.5 Latency

The full hybrid's measured mean latency is higher than the simpler baselines. This is expected to be a relevant engineering trade-off because the hybrid combines more retrieval signals and graph-based processing.

The absolute values are very small and environment-sensitive. They should not be used as production latency estimates without a controlled benchmark protocol, larger candidate pools, and repeated measurements across hardware and runtime conditions.

---

## 9. Limitations and Threats to Validity

1. **Synthetic data:** The benchmark uses synthetic learner histories, not real educational data.
2. **Small sample:** Three learners, 24 episodes, and 12 queries are insufficient to establish broad generalization.
3. **Manual relevance labels:** Labels were authored for the benchmark and were not independently adjudicated.
4. **Potential construction bias:** Query and episode wording may favor lexical or other signals in ways that do not reflect real learner interactions.
5. **No statistical significance claim:** Standard deviations across query cases do not substitute for independent samples or statistical testing.
6. **No learning-outcome evaluation:** Retrieval scores do not show that students learn more, retain knowledge longer, or make fewer repeated mistakes.
7. **Embedding limitation:** Gemini embeddings were disabled; dense retrieval used deterministic local feature hashing.
8. **Ablation scope:** The no-curriculum-edge variant retains episode–concept links and graph propagation. It does not isolate all graph-related retrieval effects.
9. **Latency scope:** Results depend on the local runtime and machine and should not be treated as production service-level measurements.
10. **No external benchmark comparison:** These results do not establish superiority over external systems or published educational-memory benchmarks.

---

## 10. Reproducibility

The run used the following command:

```bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.2
```

The standard command is:

```bash
npm run benchmark:retrieval:v0.2
```

The runner performs one warm-up pass per query and method, then uses the configured number of timed repeats. The generated JSON report was written to:

```text
benchmarks/evilearn-mem-benchmark-v0.2/reports/retrieval-v0.2-results.json
```

The Markdown run output was printed by the benchmark runner. The report's values above are transcribed from that captured run output.

---

## 11. Recommendations for v0.3

The next benchmark should prioritize evaluation quality over simply increasing the number of methods.

### 11.1 Improve the dataset

- Expand the number of learners, episodes, and queries substantially.
- Include more varied learner histories and query formulations.
- Include cases where the relevant episode is not lexically similar to the query.
- Include prerequisite-dependent and multi-hop concept retrieval cases.
- Include repeated-mistake and misconception-recurrence cases.
- Add hard negatives: episodes that share vocabulary but are not actually relevant.

### 11.2 Improve relevance annotation

- Have at least two independent annotators label query–episode relevance.
- Record disagreements and resolve them using a documented adjudication process.
- Keep the annotation guidelines fixed and publish them with the dataset.
- Separate dataset construction from system tuning to reduce leakage.

### 11.3 Strengthen evaluation design

- Use learner-disjoint evaluation splits.
- Use chronological splits so future learner events cannot influence past retrieval.
- Include more challenging queries and avoid ceiling effects.
- Report per-learner results as well as aggregate results.
- Add confidence intervals or appropriate paired statistical tests only when the sample size and evaluation design justify them.

### 11.4 Improve ablation coverage

Evaluate separate removal or replacement of:

- Explicit curriculum concept edges
- Episode–concept graph links
- Learner-conditioned graph propagation
- Misconception matching
- Concept-overlap scoring
- Dense retrieval
- Recency and provenance signals

Each ablation should change one component at a time while holding the rest of the configuration constant.

### 11.5 Evaluate practical system behavior

- Measure latency over larger memory collections.
- Track memory and CPU consumption.
- Test retrieval under realistic learner-history growth.
- Evaluate whether retrieved memories improve tutor decisions in a separate downstream experiment.

---

## 12. Final Conclusion

EviLearn-Mem v0.2 achieved perfect measured nDCG@5, Recall@5, and MRR on its 12-query synthetic retrieval dataset. It outperformed the BM25 baseline on aggregate nDCG@5 by a small margin, while BM25 remained very strong. The full hybrid also incurred higher measured latency.

The curriculum-edge ablation matched the full hybrid's ranking metrics, but this result is limited to the current dataset and ablation design. Since episode–concept links and graph propagation remained active, the experiment does not show that graph-based retrieval as a whole is unnecessary.

**The defensible claim is:** EviLearn-Mem's hybrid retriever performed very well against the manually authored relevance labels in this small, synthetic, learner-filtered benchmark. The results justify further evaluation, not a claim of general superiority or educational effectiveness.

A stronger research claim requires a larger and independently annotated dataset, learner-disjoint and chronological evaluation, more discriminative ablations, and a separate downstream study of tutor or learning outcomes.

---

## Appendix A. Run Guardrails

The following guardrails must accompany any presentation of these results:

- Treat the results as synthetic diagnostic evidence.
- Do not claim statistical significance.
- Do not claim general superiority over BM25 or other systems.
- Do not claim educational effectiveness or improved learning outcomes.
- Do not describe the curriculum-edge ablation as disabling all graph propagation.
- State that Gemini embeddings were disabled and deterministic local feature hashing was used.
- State that standard deviations are across query cases, not independent dataset samples.

## Appendix B. Result Files

The benchmark runner writes its machine-readable results to:

```text
benchmarks/evilearn-mem-benchmark-v0.2/reports/retrieval-v0.2-results.json
```

This report is based on the captured terminal output from the 20-repeat run dated 20 December 2026.
