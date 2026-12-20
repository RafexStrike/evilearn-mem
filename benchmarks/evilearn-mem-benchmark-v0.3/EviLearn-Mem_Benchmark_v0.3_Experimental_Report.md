# EviLearn-Mem Retrieval Benchmark v0.3
## Experimental Report

**Run date:** 20 December 2026  
**Dataset:** `evilearn-synthetic-retrieval-v0.3`  
**Benchmark version:** v0.3  
**Timed repeats:** 20 per query and method  
**Embedding mode:** Deterministic local feature hash; Gemini disabled

---

## 1. Executive Summary

EviLearn-Mem Retrieval Benchmark v0.3 expands the synthetic retrieval evaluation to eight learners, 112 memory episodes, and 32 queries. It introduces four query families—direct, paraphrase, prerequisite, and hard-negative—and reports both aggregate results and descriptive slices by learner and query type.

The full EviLearn-Mem hybrid achieved:

| Metric | Result |
|---|---:|
| nDCG@5 | **0.9034 ± 0.1600** |
| Recall@5 | **1.0000 ± 0.0000** |
| MRR | **0.8750 ± 0.2200** |
| Precision@5 | **0.3500 ± 0.0880** |
| Mean latency | **0.8159 ± 0.1218 ms** |

BM25, the strongest simple baseline, achieved 0.8104 nDCG@5, 0.8750 Recall@5, and 0.8698 MRR. The full hybrid therefore improved aggregate nDCG@5 and Recall@5 against BM25 on this dataset, while its MRR was slightly higher and its measured latency was substantially higher.

The full hybrid achieved perfect Recall@5, but not perfect nDCG@5 or MRR. This distinction matters: it found all labelled relevant episodes within the top five, but did not always place the first relevant episode at rank one or order all relevant episodes ideally.

The no-curriculum-edge ablation achieved 0.8871 nDCG@5 and 0.8750 Recall@5. Compared with the full hybrid, its Recall@5 was lower, and its nDCG@5 was slightly lower. This suggests that explicit curriculum edges may have contributed to retrieval on this dataset, but the current experiment is not sufficient to establish a general causal effect.

**Main conclusion:** v0.3 is a more challenging diagnostic than v0.2. It provides evidence that the full hybrid performs better than the simple baselines on the current synthetic dataset, especially in recall. It does not establish general superiority or educational effectiveness.

---

## 2. Benchmark Objectives

The v0.3 benchmark aims to:

1. Expand evaluation from three learners to eight.
2. Increase the memory collection from 24 to 112 episodes.
3. Evaluate four distinct query families.
4. Introduce synthetic hard-negative distractors.
5. Preserve learner-specific retrieval filtering.
6. Compare the full EviLearn-Mem hybrid against lexical, dense, combined, and chronological baselines.
7. Inspect results by learner and query type, not only through aggregate metrics.
8. Continue testing the contribution of explicit curriculum concept edges through an ablation.

---

## 3. Dataset

### 3.1 Dataset summary

| Property | Value |
|---|---:|
| Dataset identifier | `evilearn-synthetic-retrieval-v0.3` |
| Learners | 8 |
| Episodes | 112 |
| Queries | 32 |
| Concepts | 12 |
| Explicit curriculum edges | 8 |
| Query families | 4 |
| Relevance scale | 0–3 |
| Retrieval cutoff | `2026-12-20T12:00:00.000Z` |
| Top K | 5 |

Each of the eight synthetic learners has 14 episodes and four queries, one for each query family.

### 3.2 Query families

| Query family | Purpose |
|---|---|
| Direct | Tests retrieval when the query directly describes the relevant concept or episode. |
| Paraphrase | Tests retrieval when the query expresses the target idea using different wording. |
| Prerequisite | Tests retrieval involving prerequisite or related concepts in the learner's knowledge structure. |
| Hard-negative | Tests retrieval in the presence of distractors that share vocabulary or topical similarity but are not the intended relevant memory. |

### 3.3 Relevance labels

Query–episode relevance is graded from 0 to 3. The benchmark uses manually authored synthetic labels. These labels provide a consistent target for this diagnostic run, but they have not been independently adjudicated.

### 3.4 Learner isolation

All methods rank only the episodes belonging to the learner associated with each query. This ensures that cross-learner episodes do not become valid retrieval candidates.

### 3.5 Dataset limitations

- The data is synthetic, not collected from real learners.
- The dataset contains only eight learners and 32 queries.
- The relevance labels are manually authored.
- Hard negatives are constructed distractors, not naturally occurring learner records.
- The eight learner slices are descriptive subsets of the same dataset, not independent validation datasets.

---

## 4. Methods Compared

Six methods were evaluated.

### 4.1 Chronological

Ranks episodes by recency. It serves as a simple reference baseline without query-aware relevance scoring.

### 4.2 BM25

Uses lexical matching between query text and episode content. It is the strongest simple baseline in this run.

### 4.3 Dense hash

Uses deterministic local feature-hash representations to estimate similarity. It does not use Gemini embeddings.

### 4.4 BM25 + dense hash

Combines lexical BM25 and deterministic dense feature-hash signals.

### 4.5 Full EviLearn-Mem hybrid

Uses the production `RetrievalService` and its hybrid retrieval pipeline, combining lexical, dense, graph, concept-overlap, misconception, recency, and provenance signals. The run used deterministic local feature hashing; Gemini embeddings were disabled.

### 4.6 Full hybrid without curriculum edges

Runs the full hybrid with explicit curriculum concept edges removed from the supplied graph state.

**Ablation boundary:** episode–concept links and graph propagation remain active. This is an ablation of explicit curriculum edges only, not a complete removal of graph-based retrieval.

---

## 5. Evaluation Metrics

All ranking metrics use a cutoff of five results.

- **nDCG@5:** evaluates ranking quality while accounting for graded relevance and position.
- **Recall@5:** measures the proportion of relevant episodes retrieved in the top five.
- **MRR:** measures how early the first relevant episode appears.
- **Precision@5:** measures the proportion of the five returned episodes that are relevant.
- **Latency:** measured after one warm-up pass per query and method, using 20 timed repeats per query.

The reported standard deviations are across query cases. They are not standard deviations across independent datasets or independent learner populations.

---

## 6. Aggregate Results

## Aggregate results

Values are mean ± sample standard deviation across query cases. Latency is averaged over timed repeats within each query, then summarized across queries.

| Method | nDCG@5 | Recall@5 | MRR | Precision@5 | Latency ms |
|---|---:|---:|---:|---:|---:|
| chronological | 0.0967 ± 0.1702 | 0.2500 ± 0.4399 | 0.1232 ± 0.0484 | 0.0500 ± 0.0880 | 0.0063 ± 0.0086|
| bm25 | 0.8104 ± 0.1588 | 0.8750 ± 0.2200 | 0.8698 ± 0.2308 | 0.3000 ± 0.1016 | 0.0928 ± 0.0220 |
| dense-hash | 0.5460 ± 0.2921 | 0.8438 ± 0.2961 | 0.5996 ± 0.4073 | 0.2875 ± 0.1238 | 0.1267 ± 0.0629 |
| bm25+dense-hash | 0.7691 ± 0.1916 | 0.8750 ± 0.2200 | 0.8125 ± 0.2863 | 0.3000 ± 0.1016 | 0.1900 ± 0.0360 |
| full-evilearn-hybrid | 0.9034 ± 0.1600 | 1.0000 ± 0.0000 | 0.8750 ± 0.2200 | 0.3500 ± 0.0880 | 0.8159 ±0.1218 |
| full-hybrid-no-curriculum-edges | 0.8871 ± 0.1541 | 0.8750 ± 0.2200 | 0.8750 ± 0.2200 | 0.3000 ± 0.1016| 0.7803 ± 0.1188 |


### 6.1 Interpretation

**Full hybrid versus BM25.** The full hybrid improves nDCG@5 from 0.8104 to 0.9034 and Recall@5 from 0.8750 to 1.0000. MRR is 0.8750 for the full hybrid compared with 0.8698 for BM25. These are observed differences on this benchmark, not evidence of general superiority.

**Dense hash.** Dense hash performs substantially worse than BM25 on nDCG@5 and MRR. Its recall remains relatively high, but its ranking order is less reliable, especially for paraphrase queries.

**BM25 + dense hash.** The combined baseline does not outperform BM25 on aggregate nDCG@5, Recall@5, or MRR. Simply combining these two signals does not produce the same result as the full hybrid.

**Latency.** The full hybrid has higher mean latency than the simple baselines. Its mean is 0.8159 ms, compared with 0.0928 ms for BM25. This is a measurement from the current runtime and candidate size, not a production latency guarantee.

**Curriculum-edge ablation.** Removing explicit curriculum edges reduces nDCG@5 from 0.9034 to 0.8871 and Recall@5 from 1.0000 to 0.8750. This is a potentially useful signal, but the small synthetic dataset and limited ablation design prevent a broad conclusion.

---

## 7. Per-Learner and Query-Type Analysis

The following tables are descriptive summaries of the same 32 queries. They should not be interpreted as independent validation datasets.

## Per-learner and query-type slices

These slices are descriptive summaries of the same 32 queries, not independent validation datasets.

### chronological

#### By learner

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| learner-a | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0077 ± 0.0039 |
| learner-b | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0062 ± 0.0024 |
| learner-c | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0181 ± 0.0218 |
| learner-d | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0031 ± 0.0002 |
| learner-e | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0031 ± 0.0003 |
| learner-f | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0034 ± 0.0009 |
| learner-g | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0029 ± 0.0001 |
| learner-h | 4 | 0.0967 ± 0.1934 | 0.2500 ± 0.5000 | 0.1232 ± 0.0550 | 0.0058 ± 0.0050 |

#### By query type

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| direct | 8 | 0.0000 ± 0.0000 | 0.0000 ± 0.0000 | 0.0769 ± 0.0000 | 0.0053 ± 0.0037 |
| paraphrase | 8 | 0.0000 ± 0.0000 | 0.0000 ± 0.0000 | 0.0909 ± 0.0000 | 0.0047 ± 0.0022 |
| prerequisite | 8 | 0.0000 ± 0.0000 | 0.0000 ± 0.0000 | 0.1250 ± 0.0000 | 0.0096 ± 0.0166 |
| hard-negative | 8 | 0.3869 ± 0.0000 | 1.0000 ± 0.0000 | 0.2000 ± 0.0000 | 0.0056 ± 0.0038 |

### bm25

#### By learner

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| learner-a | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.1143 ± 0.0140 |
| learner-b | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.0952 ± 0.0115 |
| learner-c | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.1237 ± 0.0432 |
| learner-d | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.0801 ± 0.0037 |
| learner-e | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.0798 ± 0.0035 |
| learner-f | 4 | 0.7818 ± 0.2240 | 0.8750 ± 0.2500 | 0.8333 ± 0.3333 | 0.0842 ± 0.0050 |
| learner-g | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.0857 ± 0.0029 |
| learner-h | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.0795 ± 0.0051 |

#### By query type

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| direct | 8 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.0981 ± 0.0249 |
| paraphrase | 8 | 0.9173 ± 0.0000 | 0.5000 ± 0.0000 | 1.0000 ± 0.0000 | 0.0995 ± 0.0346 |
| prerequisite | 8 | 0.7098 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.0885 ± 0.0097 |
| hard-negative | 8 | 0.6146 ± 0.0463 | 1.0000 ± 0.0000 | 0.4792 ± 0.0589 | 0.0852 ± 0.0084 |

### dense-hash

#### By learner

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| learner-a | 4 | 0.5670 ± 0.2981 | 0.8750 ± 0.2500 | 0.6000 ± 0.4619 | 0.2108 ± 0.0499 |
| learner-b | 4 | 0.5770 ± 0.2891 | 0.8750 ± 0.2500 | 0.6125 ± 0.4479 | 0.2179 ± 0.0624 |
| learner-c | 4 | 0.4782 ± 0.4130 | 0.7500 ± 0.5000 | 0.5857 ± 0.4789 | 0.1490 ± 0.0530 |
| learner-d | 4 | 0.5670 ± 0.2981 | 0.8750 ± 0.2500 | 0.6000 ± 0.4619 | 0.0863 ± 0.0005 |
| learner-e | 4 | 0.5670 ± 0.2981 | 0.8750 ± 0.2500 | 0.6000 ± 0.4619 | 0.0858 ± 0.0004 |
| learner-f | 4 | 0.5670 ± 0.2922 | 0.8750 ± 0.2500 | 0.6125 ± 0.4479 | 0.0898 ± 0.0071 |
| learner-g | 4 | 0.4782 ± 0.4130 | 0.7500 ± 0.5000 | 0.5857 ± 0.4789 | 0.0884 ± 0.0009 |
| learner-h | 4 | 0.5670 ± 0.2981 | 0.8750 ± 0.2500 | 0.6000 ± 0.4619 | 0.0854 ± 0.0003 |

#### By query type

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| direct | 8 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.1362 ± 0.0736 |
| paraphrase | 8 | 0.2762 ± 0.1714 | 0.3750 ± 0.2315 | 0.1982 ± 0.0405 | 0.1204 ± 0.0538 |
| prerequisite | 8 | 0.5211 ± 0.0142 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.1252 ± 0.0564 |
| hard-negative | 8 | 0.3869 ± 0.0000 | 1.0000 ± 0.0000 | 0.2000 ± 0.0000 | 0.1250 ± 0.0766 |

### bm25+dense-hash

#### By learner

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| learner-a | 4 | 0.7818 ± 0.2240 | 0.8750 ± 0.2500 | 0.8333 ± 0.3333 | 0.2625 ± 0.0646 |
| learner-b | 4 | 0.7818 ± 0.2240 | 0.8750 ± 0.2500 | 0.8333 ± 0.3333 | 0.1825 ± 0.0136 |
| learner-c | 4 | 0.6971 ± 0.2197 | 0.8750 ± 0.2500 | 0.7083 ± 0.3436 | 0.1823 ± 0.0029 |
| learner-d | 4 | 0.7818 ± 0.2240 | 0.8750 ± 0.2500 | 0.8333 ± 0.3333 | 0.1758 ± 0.0048 |
| learner-e | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.1743 ± 0.0081 |
| learner-f | 4 | 0.6671 ± 0.2477 | 0.8750 ± 0.2500 | 0.6667 ± 0.3849 | 0.1791 ± 0.0040 |
| learner-g | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.1916 ± 0.0231 |
| learner-h | 4 | 0.8145 ± 0.1729 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.1716 ± 0.0049 |

#### By query type

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| direct | 8 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.1816 ± 0.0129 |
| paraphrase | 8 | 0.8177 ± 0.1873 | 0.5000 ± 0.0000 | 0.8542 ± 0.2737 | 0.1994 ± 0.0479 |
| prerequisite | 8 | 0.7098 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.2003 ± 0.0512 |
| hard-negative | 8 | 0.5491 ± 0.0678 | 1.0000 ± 0.0000 | 0.3958 ± 0.0863 | 0.1785 ± 0.0149 |

### full-evilearn-hybrid

#### By learner

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| learner-a | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 1.0428 ± 0.1200 |
| learner-b | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 0.9458 ± 0.0757 |
| learner-c | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 0.7915 ± 0.0646 |
| learner-d | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 0.7952 ± 0.0602 |
| learner-e | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 0.7302 ± 0.0064 |
| learner-f | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 0.7333 ± 0.0023 |
| learner-g | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 0.7411 ± 0.0075 |
| learner-h | 4 | 0.9034 ± 0.1819 | 1.0000 ± 0.0000 | 0.8750 ± 0.2500 | 0.7477 ± 0.0146 |

#### By query type

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| direct | 8 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.8428 ± 0.1642 |
| paraphrase | 8 | 0.9828 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.8161 ± 0.1347 |
| prerequisite | 8 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.8119 ± 0.1185 |
| hard-negative | 8 | 0.6309 ± 0.0000 | 1.0000 ± 0.0000 | 0.5000 ± 0.0000 | 0.7929 ± 0.0713 |

### full-hybrid-no-curriculum-edges

#### By learner

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| learner-a | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.8085 ± 0.0561 |
| learner-b | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.7044 ± 0.0133 |
| learner-c | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.6983 ± 0.0104 |
| learner-d | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 1.0202 ± 0.1990 |
| learner-e | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.7573 ± 0.0375 |
| learner-f | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.7384 ± 0.0220 |
| learner-g | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.7711 ± 0.0313 |
| learner-h | 4 | 0.8871 ± 0.1751 | 0.8750 ± 0.2500 | 0.8750 ± 0.2500 | 0.7447 ± 0.0263 |

#### By query type

| Slice | Queries | nDCG@5 | Recall@5 | MRR | Latency ms |
|---|---:|---:|---:|---:|---:|
| direct | 8 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.7980 ± 0.1543 |
| paraphrase | 8 | 0.9173 ± 0.0000 | 0.5000 ± 0.0000 | 1.0000 ± 0.0000 | 0.8144 ± 0.1693 |
| prerequisite | 8 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 1.0000 ± 0.0000 | 0.7668 ± 0.0645 |
| hard-negative | 8 | 0.6309 ± 0.0000 | 1.0000 ± 0.0000 | 0.5000 ± 0.0000 | 0.7422 ± 0.0486 |


---

## 8. Key Findings by Query Family

### 8.1 Direct queries

The full hybrid and the BM25, dense-hash, and combined baselines all achieve perfect scores for direct queries in this run. Direct queries are therefore relatively easy for several methods and do not strongly distinguish the hybrid from the baselines.

### 8.2 Paraphrase queries

The full hybrid achieves 0.9828 nDCG@5, 1.0000 Recall@5, and 1.0000 MRR. BM25 achieves 0.9173 nDCG@5 but only 0.5000 Recall@5. Dense hash performs poorly on this family, with 0.2762 nDCG@5 and 0.3750 Recall@5.

This is one of the clearest areas where the full hybrid improves over the simple baselines in the current dataset.

### 8.3 Prerequisite queries

The full hybrid achieves perfect nDCG@5, Recall@5, and MRR. BM25 and BM25+dense-hash both achieve 0.7098 nDCG@5, with perfect Recall@5 and MRR.

The full hybrid's ranking quality is stronger on these cases. This is consistent with the intended role of learner-conditioned concept and graph signals, but the benchmark does not isolate which individual component caused the difference.

### 8.4 Hard-negative queries

Hard-negative queries are the most important remaining weakness. The full hybrid achieves 0.6309 nDCG@5 and 1.0000 Recall@5, but MRR is only 0.5000. It retrieves all labelled relevant episodes in the top five, yet the first relevant result is not consistently at rank one.

BM25 achieves 0.6146 nDCG@5, 1.0000 Recall@5, and 0.4792 MRR. The hybrid's improvement is modest. This indicates that the current hybrid still has difficulty distinguishing the intended relevant memory from highly similar distractors.

---

## 9. Curriculum-Edge Ablation

The full hybrid and the no-curriculum-edge variant produce the following aggregate comparison:

| Metric | Full hybrid | No curriculum edges |
|---|---:|---:|
| nDCG@5 | 0.9034 | 0.8871 |
| Recall@5 | 1.0000 | 0.8750 |
| MRR | 0.8750 | 0.8750 |
| Precision@5 | 0.3500 | 0.3000 |
| Latency (ms) | 0.8159 | 0.7803 |

The full hybrid performs better on nDCG@5, Recall@5, and Precision@5. MRR is identical. The results suggest that explicit curriculum edges may help retrieve additional relevant episodes or improve their ordering in this test set.

However, this is not a definitive component-level conclusion. The ablation retains episode–concept links and graph propagation, and the dataset is small and synthetic. A stronger test should include more prerequisite-dependent cases, independently annotated relevance, and separate ablations of each graph component.

---

## 10. Limitations and Threats to Validity

1. **Synthetic data:** the benchmark does not use real learner histories.
2. **Small query count:** 32 queries are not enough to establish broad generalization.
3. **Manual relevance labels:** labels were not independently adjudicated.
4. **Repeated query structure:** each learner has the same four query families, which may make the dataset more regular than real learner interactions.
5. **Synthetic hard negatives:** constructed distractors may not capture the full difficulty of real retrieval ambiguity.
6. **No statistical significance claim:** standard deviations across query cases do not establish statistical significance.
7. **No learning-outcome evaluation:** retrieval scores do not show improved learning, retention, or reduced repeated mistakes.
8. **Embedding limitation:** Gemini embeddings were disabled; deterministic local feature hashing was used.
9. **Ablation scope:** the no-curriculum-edge variant retains episode–concept links and graph propagation.
10. **Latency scope:** measurements depend on the runtime and machine and should not be treated as production service-level estimates.
11. **No external benchmark comparison:** the results do not establish superiority over published external systems.

---

## 11. Recommendations for v0.4

The next version should not merely add more synthetic learners and queries. It should address the evaluation weaknesses revealed by v0.3.

### 11.1 Make hard negatives more discriminative

- Add distractors that share surface vocabulary but represent a different concept.
- Include episodes that are semantically related but not relevant to the learner's current question.
- Include conflicting or outdated learner beliefs.
- Measure false-positive ranking behavior, not only whether a relevant episode appears in the top five.

### 11.2 Strengthen paraphrase evaluation

- Use more diverse paraphrase structures.
- Avoid repeating the same query template across learners.
- Include queries with implicit references to prior mistakes or learning events.
- Keep query construction separate from retrieval implementation.

### 11.3 Improve annotation quality

- Use at least two independent annotators.
- Document the relevance-labeling rubric.
- Adjudicate disagreements.
- Report inter-annotator agreement where appropriate.

### 11.4 Improve evaluation splits

- Use learner-disjoint splits.
- Use chronological splits to prevent future information from influencing earlier retrieval.
- Keep a held-out test set that is not used during system tuning.
- Report per-learner performance without treating each slice as an independent dataset.

### 11.5 Expand ablations

Test the individual contribution of:

- Explicit curriculum concept edges
- Episode–concept graph links
- Learner-conditioned graph propagation
- Misconception matching
- Concept overlap
- Dense retrieval
- Recency and provenance

Change one component at a time while keeping the other settings fixed.

### 11.6 Evaluate downstream tutor impact

Retrieval quality is only an intermediate objective. A separate experiment should test whether retrieved learner memories improve tutor decisions, such as selecting remediation, avoiding repeated explanations, or identifying prerequisite gaps.

---

## 12. Final Conclusion

EviLearn-Mem v0.3 is a more demanding synthetic retrieval benchmark than v0.2. It expands the dataset to eight learners, 112 episodes, and 32 queries, and introduces direct, paraphrase, prerequisite, and hard-negative query families.

The full hybrid achieved 0.9034 nDCG@5 and 1.0000 Recall@5. It outperformed BM25 on aggregate nDCG@5 and Recall@5 in this run, with a higher measured latency. Its strongest relative results appear on paraphrase and prerequisite queries. Hard-negative queries remain difficult, with nDCG@5 of 0.6309 and MRR of 0.5000.

The curriculum-edge ablation performed slightly worse than the full hybrid, suggesting a possible contribution from explicit curriculum edges. However, the ablation is narrow and the dataset remains synthetic and manually labelled.

**The defensible claim is:** EviLearn-Mem's full hybrid retriever performed better than the evaluated simple baselines on the v0.3 synthetic benchmark, particularly in recall and in the paraphrase and prerequisite query families. These results justify more rigorous evaluation; they do not establish general superiority or educational effectiveness.

The next meaningful milestone should be a stronger evaluation protocol with independently annotated relevance, learner-disjoint and chronological splits, more realistic hard negatives, and a downstream tutor-impact experiment—not an endless sequence of larger synthetic benchmark versions.

---

## Appendix A. Per-Query Rankings

The following tables preserve all per-query ranking metrics and top-five episode IDs from the 20-repeat run.

## Per-query rankings

### chronological

| Query | Learner | Type | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---|---:|---:|---:|---|
| learner-a-q01 | learner-a | direct | 0.0000 | 0.0000 | 0.0769 | learner-a-e14, learner-a-e13, learner-a-e12, learner-a-e11, learner-a-e10 |
| learner-a-q02 | learner-a | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-a-e14, learner-a-e13, learner-a-e12, learner-a-e11, learner-a-e10 |
| learner-a-q03 | learner-a | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-a-e14, learner-a-e13, learner-a-e12, learner-a-e11, learner-a-e10 |
| learner-a-q04 | learner-a | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-a-e14, learner-a-e13, learner-a-e12, learner-a-e11, learner-a-e10 |
| learner-b-q01 | learner-b | direct | 0.0000 | 0.0000 | 0.0769 | learner-b-e14, learner-b-e13, learner-b-e12, learner-b-e11, learner-b-e10 |
| learner-b-q02 | learner-b | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-b-e14, learner-b-e13, learner-b-e12, learner-b-e11, learner-b-e10 |
| learner-b-q03 | learner-b | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-b-e14, learner-b-e13, learner-b-e12, learner-b-e11, learner-b-e10 |
| learner-b-q04 | learner-b | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-b-e14, learner-b-e13, learner-b-e12, learner-b-e11, learner-b-e10 |
| learner-c-q01 | learner-c | direct | 0.0000 | 0.0000 | 0.0769 | learner-c-e14, learner-c-e13, learner-c-e12, learner-c-e11, learner-c-e10 |
| learner-c-q02 | learner-c | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-c-e14, learner-c-e13, learner-c-e12, learner-c-e11, learner-c-e10 |
| learner-c-q03 | learner-c | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-c-e14, learner-c-e13, learner-c-e12, learner-c-e11, learner-c-e10 |
| learner-c-q04 | learner-c | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-c-e14, learner-c-e13, learner-c-e12, learner-c-e11, learner-c-e10 |
| learner-d-q01 | learner-d | direct | 0.0000 | 0.0000 | 0.0769 | learner-d-e14, learner-d-e13, learner-d-e12, learner-d-e11, learner-d-e10 |
| learner-d-q02 | learner-d | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-d-e14, learner-d-e13, learner-d-e12, learner-d-e11, learner-d-e10 |
| learner-d-q03 | learner-d | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-d-e14, learner-d-e13, learner-d-e12, learner-d-e11, learner-d-e10 |
| learner-d-q04 | learner-d | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-d-e14, learner-d-e13, learner-d-e12, learner-d-e11, learner-d-e10 |
| learner-e-q01 | learner-e | direct | 0.0000 | 0.0000 | 0.0769 | learner-e-e14, learner-e-e13, learner-e-e12, learner-e-e11, learner-e-e10 |
| learner-e-q02 | learner-e | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-e-e14, learner-e-e13, learner-e-e12, learner-e-e11, learner-e-e10 |
| learner-e-q03 | learner-e | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-e-e14, learner-e-e13, learner-e-e12, learner-e-e11, learner-e-e10 |
| learner-e-q04 | learner-e | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-e-e14, learner-e-e13, learner-e-e12, learner-e-e11, learner-e-e10 |
| learner-f-q01 | learner-f | direct | 0.0000 | 0.0000 | 0.0769 | learner-f-e14, learner-f-e13, learner-f-e12, learner-f-e11, learner-f-e10 |
| learner-f-q02 | learner-f | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-f-e14, learner-f-e13, learner-f-e12, learner-f-e11, learner-f-e10 |
| learner-f-q03 | learner-f | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-f-e14, learner-f-e13, learner-f-e12, learner-f-e11, learner-f-e10 |
| learner-f-q04 | learner-f | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-f-e14, learner-f-e13, learner-f-e12, learner-f-e11, learner-f-e10 |
| learner-g-q01 | learner-g | direct | 0.0000 | 0.0000 | 0.0769 | learner-g-e14, learner-g-e13, learner-g-e12, learner-g-e11, learner-g-e10 |
| learner-g-q02 | learner-g | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-g-e14, learner-g-e13, learner-g-e12, learner-g-e11, learner-g-e10 |
| learner-g-q03 | learner-g | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-g-e14, learner-g-e13, learner-g-e12, learner-g-e11, learner-g-e10 |
| learner-g-q04 | learner-g | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-g-e14, learner-g-e13, learner-g-e12, learner-g-e11, learner-g-e10 |
| learner-h-q01 | learner-h | direct | 0.0000 | 0.0000 | 0.0769 | learner-h-e14, learner-h-e13, learner-h-e12, learner-h-e11, learner-h-e10 |
| learner-h-q02 | learner-h | paraphrase | 0.0000 | 0.0000 | 0.0909 | learner-h-e14, learner-h-e13, learner-h-e12, learner-h-e11, learner-h-e10 |
| learner-h-q03 | learner-h | prerequisite | 0.0000 | 0.0000 | 0.1250 | learner-h-e14, learner-h-e13, learner-h-e12, learner-h-e11, learner-h-e10 |
| learner-h-q04 | learner-h | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-h-e14, learner-h-e13, learner-h-e12, learner-h-e11, learner-h-e10 |

### bm25

| Query | Learner | Type | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---|---:|---:|---:|---|
| learner-a-q01 | learner-a | direct | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e07, learner-a-e04, learner-a-e10 |
| learner-a-q02 | learner-a | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-a-e03, learner-a-e12, learner-a-e14, learner-a-e13, learner-a-e01 |
| learner-a-q03 | learner-a | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-a-e07, learner-a-e06, learner-a-e01, learner-a-e02, learner-a-e03 |
| learner-a-q04 | learner-a | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-a-e14, learner-a-e10, learner-a-e13, learner-a-e02, learner-a-e01 |
| learner-b-q01 | learner-b | direct | 1.0000 | 1.0000 | 1.0000 | learner-b-e01, learner-b-e02, learner-b-e07, learner-b-e04, learner-b-e10 |
| learner-b-q02 | learner-b | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-b-e03, learner-b-e12, learner-b-e14, learner-b-e13, learner-b-e01 |
| learner-b-q03 | learner-b | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e06, learner-b-e01, learner-b-e02, learner-b-e03 |
| learner-b-q04 | learner-b | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-b-e14, learner-b-e10, learner-b-e13, learner-b-e02, learner-b-e01 |
| learner-c-q01 | learner-c | direct | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e02, learner-c-e10, learner-c-e07, learner-c-e04 |
| learner-c-q02 | learner-c | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-c-e03, learner-c-e12, learner-c-e14, learner-c-e13, learner-c-e02 |
| learner-c-q03 | learner-c | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e06, learner-c-e02, learner-c-e01, learner-c-e09 |
| learner-c-q04 | learner-c | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-c-e14, learner-c-e10, learner-c-e13, learner-c-e08, learner-c-e05 |
| learner-d-q01 | learner-d | direct | 1.0000 | 1.0000 | 1.0000 | learner-d-e01, learner-d-e02, learner-d-e07, learner-d-e04, learner-d-e10 |
| learner-d-q02 | learner-d | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-d-e03, learner-d-e12, learner-d-e14, learner-d-e13, learner-d-e01 |
| learner-d-q03 | learner-d | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-d-e07, learner-d-e06, learner-d-e01, learner-d-e02, learner-d-e03 |
| learner-d-q04 | learner-d | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-d-e14, learner-d-e10, learner-d-e13, learner-d-e02, learner-d-e01 |
| learner-e-q01 | learner-e | direct | 1.0000 | 1.0000 | 1.0000 | learner-e-e01, learner-e-e02, learner-e-e07, learner-e-e04, learner-e-e10 |
| learner-e-q02 | learner-e | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-e-e03, learner-e-e12, learner-e-e14, learner-e-e13, learner-e-e01 |
| learner-e-q03 | learner-e | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-e-e07, learner-e-e06, learner-e-e01, learner-e-e02, learner-e-e03 |
| learner-e-q04 | learner-e | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-e-e14, learner-e-e10, learner-e-e13, learner-e-e02, learner-e-e01 |
| learner-f-q01 | learner-f | direct | 1.0000 | 1.0000 | 1.0000 | learner-f-e01, learner-f-e02, learner-f-e13, learner-f-e14, learner-f-e07 |
| learner-f-q02 | learner-f | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-f-e03, learner-f-e14, learner-f-e13, learner-f-e12, learner-f-e01 |
| learner-f-q03 | learner-f | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-f-e07, learner-f-e06, learner-f-e14, learner-f-e13, learner-f-e01 |
| learner-f-q04 | learner-f | hard-negative | 0.5000 | 1.0000 | 0.3333 | learner-f-e14, learner-f-e13, learner-f-e10, learner-f-e02, learner-f-e06 |
| learner-g-q01 | learner-g | direct | 1.0000 | 1.0000 | 1.0000 | learner-g-e01, learner-g-e02, learner-g-e10, learner-g-e07, learner-g-e04 |
| learner-g-q02 | learner-g | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-g-e03, learner-g-e12, learner-g-e14, learner-g-e13, learner-g-e01 |
| learner-g-q03 | learner-g | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-g-e07, learner-g-e06, learner-g-e01, learner-g-e02, learner-g-e03 |
| learner-g-q04 | learner-g | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-g-e14, learner-g-e10, learner-g-e13, learner-g-e08, learner-g-e02 |
| learner-h-q01 | learner-h | direct | 1.0000 | 1.0000 | 1.0000 | learner-h-e01, learner-h-e02, learner-h-e07, learner-h-e04, learner-h-e10 |
| learner-h-q02 | learner-h | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-h-e03, learner-h-e12, learner-h-e14, learner-h-e13, learner-h-e01 |
| learner-h-q03 | learner-h | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-h-e07, learner-h-e06, learner-h-e01, learner-h-e02, learner-h-e03 |
| learner-h-q04 | learner-h | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-h-e14, learner-h-e10, learner-h-e13, learner-h-e02, learner-h-e01 |

### dense-hash

| Query | Learner | Type | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---|---:|---:|---:|---|
| learner-a-q01 | learner-a | direct | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e05, learner-a-e10, learner-a-e03 |
| learner-a-q02 | learner-a | paraphrase | 0.3549 | 0.5000 | 0.2000 | learner-a-e14, learner-a-e01, learner-a-e13, learner-a-e09, learner-a-e03 |
| learner-a-q03 | learner-a | prerequisite | 0.5261 | 1.0000 | 1.0000 | learner-a-e07, learner-a-e01, learner-a-e02, learner-a-e06, learner-a-e10 |
| learner-a-q04 | learner-a | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-a-e14, learner-a-e09, learner-a-e13, learner-a-e01, learner-a-e10 |
| learner-b-q01 | learner-b | direct | 1.0000 | 1.0000 | 1.0000 | learner-b-e01, learner-b-e02, learner-b-e05, learner-b-e10, learner-b-e03 |
| learner-b-q02 | learner-b | paraphrase | 0.3951 | 0.5000 | 0.2500 | learner-b-e14, learner-b-e01, learner-b-e13, learner-b-e03, learner-b-e09 |
| learner-b-q03 | learner-b | prerequisite | 0.5261 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e01, learner-b-e02, learner-b-e06, learner-b-e10 |
| learner-b-q04 | learner-b | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-b-e01, learner-b-e14, learner-b-e13, learner-b-e09, learner-b-e10 |
| learner-c-q01 | learner-c | direct | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e02, learner-c-e05, learner-c-e10, learner-c-e09 |
| learner-c-q02 | learner-c | paraphrase | 0.0000 | 0.0000 | 0.1429 | learner-c-e14, learner-c-e13, learner-c-e01, learner-c-e09, learner-c-e12 |
| learner-c-q03 | learner-c | prerequisite | 0.5261 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e02, learner-c-e01, learner-c-e06, learner-c-e10 |
| learner-c-q04 | learner-c | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-c-e14, learner-c-e09, learner-c-e13, learner-c-e01, learner-c-e10 |
| learner-d-q01 | learner-d | direct | 1.0000 | 1.0000 | 1.0000 | learner-d-e01, learner-d-e02, learner-d-e05, learner-d-e10, learner-d-e03 |
| learner-d-q02 | learner-d | paraphrase | 0.3549 | 0.5000 | 0.2000 | learner-d-e14, learner-d-e01, learner-d-e13, learner-d-e09, learner-d-e03 |
| learner-d-q03 | learner-d | prerequisite | 0.5261 | 1.0000 | 1.0000 | learner-d-e07, learner-d-e01, learner-d-e02, learner-d-e06, learner-d-e10 |
| learner-d-q04 | learner-d | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-d-e14, learner-d-e09, learner-d-e13, learner-d-e01, learner-d-e10 |
| learner-e-q01 | learner-e | direct | 1.0000 | 1.0000 | 1.0000 | learner-e-e01, learner-e-e02, learner-e-e05, learner-e-e10, learner-e-e03 |
| learner-e-q02 | learner-e | paraphrase | 0.3549 | 0.5000 | 0.2000 | learner-e-e01, learner-e-e14, learner-e-e13, learner-e-e09, learner-e-e03 |
| learner-e-q03 | learner-e | prerequisite | 0.5261 | 1.0000 | 1.0000 | learner-e-e07, learner-e-e01, learner-e-e02, learner-e-e06, learner-e-e10 |
| learner-e-q04 | learner-e | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-e-e09, learner-e-e01, learner-e-e14, learner-e-e13, learner-e-e10 |
| learner-f-q01 | learner-f | direct | 1.0000 | 1.0000 | 1.0000 | learner-f-e01, learner-f-e02, learner-f-e14, learner-f-e13, learner-f-e05 |
| learner-f-q02 | learner-f | paraphrase | 0.3951 | 0.5000 | 0.2500 | learner-f-e14, learner-f-e13, learner-f-e01, learner-f-e03, learner-f-e09 |
| learner-f-q03 | learner-f | prerequisite | 0.4859 | 1.0000 | 1.0000 | learner-f-e07, learner-f-e01, learner-f-e02, learner-f-e13, learner-f-e06 |
| learner-f-q04 | learner-f | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-f-e14, learner-f-e13, learner-f-e01, learner-f-e09, learner-f-e10 |
| learner-g-q01 | learner-g | direct | 1.0000 | 1.0000 | 1.0000 | learner-g-e01, learner-g-e02, learner-g-e05, learner-g-e10, learner-g-e09 |
| learner-g-q02 | learner-g | paraphrase | 0.0000 | 0.0000 | 0.1429 | learner-g-e14, learner-g-e01, learner-g-e09, learner-g-e13, learner-g-e12 |
| learner-g-q03 | learner-g | prerequisite | 0.5261 | 1.0000 | 1.0000 | learner-g-e07, learner-g-e02, learner-g-e01, learner-g-e06, learner-g-e10 |
| learner-g-q04 | learner-g | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-g-e09, learner-g-e14, learner-g-e01, learner-g-e13, learner-g-e10 |
| learner-h-q01 | learner-h | direct | 1.0000 | 1.0000 | 1.0000 | learner-h-e01, learner-h-e02, learner-h-e05, learner-h-e10, learner-h-e03 |
| learner-h-q02 | learner-h | paraphrase | 0.3549 | 0.5000 | 0.2000 | learner-h-e01, learner-h-e14, learner-h-e13, learner-h-e09, learner-h-e03 |
| learner-h-q03 | learner-h | prerequisite | 0.5261 | 1.0000 | 1.0000 | learner-h-e07, learner-h-e01, learner-h-e02, learner-h-e06, learner-h-e10 |
| learner-h-q04 | learner-h | hard-negative | 0.3869 | 1.0000 | 0.2000 | learner-h-e09, learner-h-e01, learner-h-e14, learner-h-e13, learner-h-e10 |

### bm25+dense-hash

| Query | Learner | Type | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---|---:|---:|---:|---|
| learner-a-q01 | learner-a | direct | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e10, learner-a-e04, learner-a-e03 |
| learner-a-q02 | learner-a | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-a-e03, learner-a-e14, learner-a-e13, learner-a-e01, learner-a-e12 |
| learner-a-q03 | learner-a | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-a-e07, learner-a-e06, learner-a-e01, learner-a-e02, learner-a-e03 |
| learner-a-q04 | learner-a | hard-negative | 0.5000 | 1.0000 | 0.3333 | learner-a-e14, learner-a-e13, learner-a-e10, learner-a-e01, learner-a-e09 |
| learner-b-q01 | learner-b | direct | 1.0000 | 1.0000 | 1.0000 | learner-b-e01, learner-b-e02, learner-b-e10, learner-b-e04, learner-b-e05 |
| learner-b-q02 | learner-b | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-b-e03, learner-b-e14, learner-b-e13, learner-b-e01, learner-b-e12 |
| learner-b-q03 | learner-b | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-b-e07, learner-b-e06, learner-b-e01, learner-b-e02, learner-b-e04 |
| learner-b-q04 | learner-b | hard-negative | 0.5000 | 1.0000 | 0.3333 | learner-b-e14, learner-b-e13, learner-b-e10, learner-b-e01, learner-b-e09 |
| learner-c-q01 | learner-c | direct | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e02, learner-c-e10, learner-c-e05, learner-c-e13 |
| learner-c-q02 | learner-c | paraphrase | 0.5788 | 0.5000 | 0.5000 | learner-c-e14, learner-c-e03, learner-c-e13, learner-c-e12, learner-c-e01 |
| learner-c-q03 | learner-c | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-c-e07, learner-c-e06, learner-c-e02, learner-c-e01, learner-c-e10 |
| learner-c-q04 | learner-c | hard-negative | 0.5000 | 1.0000 | 0.3333 | learner-c-e14, learner-c-e13, learner-c-e10, learner-c-e09, learner-c-e01 |
| learner-d-q01 | learner-d | direct | 1.0000 | 1.0000 | 1.0000 | learner-d-e01, learner-d-e02, learner-d-e10, learner-d-e04, learner-d-e03 |
| learner-d-q02 | learner-d | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-d-e03, learner-d-e14, learner-d-e13, learner-d-e01, learner-d-e12 |
| learner-d-q03 | learner-d | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-d-e07, learner-d-e06, learner-d-e01, learner-d-e02, learner-d-e03 |
| learner-d-q04 | learner-d | hard-negative | 0.5000 | 1.0000 | 0.3333 | learner-d-e14, learner-d-e13, learner-d-e10, learner-d-e01, learner-d-e09 |
| learner-e-q01 | learner-e | direct | 1.0000 | 1.0000 | 1.0000 | learner-e-e01, learner-e-e02, learner-e-e10, learner-e-e04, learner-e-e03 |
| learner-e-q02 | learner-e | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-e-e03, learner-e-e14, learner-e-e13, learner-e-e01, learner-e-e12 |
| learner-e-q03 | learner-e | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-e-e07, learner-e-e06, learner-e-e01, learner-e-e02, learner-e-e03 |
| learner-e-q04 | learner-e | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-e-e14, learner-e-e10, learner-e-e13, learner-e-e01, learner-e-e09 |
| learner-f-q01 | learner-f | direct | 1.0000 | 1.0000 | 1.0000 | learner-f-e01, learner-f-e02, learner-f-e13, learner-f-e14, learner-f-e10 |
| learner-f-q02 | learner-f | paraphrase | 0.4587 | 0.5000 | 0.3333 | learner-f-e14, learner-f-e13, learner-f-e03, learner-f-e01, learner-f-e12 |
| learner-f-q03 | learner-f | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-f-e07, learner-f-e06, learner-f-e13, learner-f-e01, learner-f-e14 |
| learner-f-q04 | learner-f | hard-negative | 0.5000 | 1.0000 | 0.3333 | learner-f-e14, learner-f-e13, learner-f-e10, learner-f-e01, learner-f-e09 |
| learner-g-q01 | learner-g | direct | 1.0000 | 1.0000 | 1.0000 | learner-g-e01, learner-g-e02, learner-g-e10, learner-g-e05, learner-g-e09 |
| learner-g-q02 | learner-g | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-g-e03, learner-g-e14, learner-g-e12, learner-g-e13, learner-g-e01 |
| learner-g-q03 | learner-g | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-g-e07, learner-g-e06, learner-g-e02, learner-g-e01, learner-g-e10 |
| learner-g-q04 | learner-g | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-g-e14, learner-g-e10, learner-g-e09, learner-g-e13, learner-g-e01 |
| learner-h-q01 | learner-h | direct | 1.0000 | 1.0000 | 1.0000 | learner-h-e01, learner-h-e02, learner-h-e10, learner-h-e04, learner-h-e03 |
| learner-h-q02 | learner-h | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-h-e03, learner-h-e14, learner-h-e13, learner-h-e01, learner-h-e12 |
| learner-h-q03 | learner-h | prerequisite | 0.7098 | 1.0000 | 1.0000 | learner-h-e07, learner-h-e06, learner-h-e01, learner-h-e02, learner-h-e03 |
| learner-h-q04 | learner-h | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-h-e14, learner-h-e10, learner-h-e13, learner-h-e01, learner-h-e09 |

### full-evilearn-hybrid

| Query | Learner | Type | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---|---:|---:|---:|---|
| learner-a-q01 | learner-a | direct | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e03, learner-a-e04, learner-a-e05 |
| learner-a-q02 | learner-a | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-a-e03, learner-a-e05, learner-a-e04, learner-a-e01, learner-a-e02 |
| learner-a-q03 | learner-a | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-a-e06, learner-a-e07, learner-a-e01, learner-a-e02, learner-a-e04 |
| learner-a-q04 | learner-a | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-a-e14, learner-a-e10, learner-a-e11, learner-a-e13, learner-a-e02 |
| learner-b-q01 | learner-b | direct | 1.0000 | 1.0000 | 1.0000 | learner-b-e01, learner-b-e02, learner-b-e03, learner-b-e04, learner-b-e05 |
| learner-b-q02 | learner-b | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-b-e03, learner-b-e05, learner-b-e04, learner-b-e01, learner-b-e02 |
| learner-b-q03 | learner-b | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-b-e06, learner-b-e07, learner-b-e01, learner-b-e02, learner-b-e04 |
| learner-b-q04 | learner-b | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-b-e14, learner-b-e10, learner-b-e11, learner-b-e13, learner-b-e02 |
| learner-c-q01 | learner-c | direct | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e02, learner-c-e03, learner-c-e04, learner-c-e05 |
| learner-c-q02 | learner-c | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-c-e03, learner-c-e05, learner-c-e04, learner-c-e02, learner-c-e01 |
| learner-c-q03 | learner-c | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-c-e06, learner-c-e07, learner-c-e14, learner-c-e13, learner-c-e12 |
| learner-c-q04 | learner-c | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-c-e14, learner-c-e10, learner-c-e11, learner-c-e13, learner-c-e08 |
| learner-d-q01 | learner-d | direct | 1.0000 | 1.0000 | 1.0000 | learner-d-e01, learner-d-e02, learner-d-e03, learner-d-e04, learner-d-e05 |
| learner-d-q02 | learner-d | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-d-e03, learner-d-e05, learner-d-e04, learner-d-e01, learner-d-e02 |
| learner-d-q03 | learner-d | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-d-e06, learner-d-e07, learner-d-e01, learner-d-e02, learner-d-e04 |
| learner-d-q04 | learner-d | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-d-e14, learner-d-e10, learner-d-e11, learner-d-e13, learner-d-e02 |
| learner-e-q01 | learner-e | direct | 1.0000 | 1.0000 | 1.0000 | learner-e-e01, learner-e-e02, learner-e-e03, learner-e-e04, learner-e-e05 |
| learner-e-q02 | learner-e | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-e-e03, learner-e-e05, learner-e-e04, learner-e-e01, learner-e-e02 |
| learner-e-q03 | learner-e | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-e-e06, learner-e-e07, learner-e-e01, learner-e-e02, learner-e-e04 |
| learner-e-q04 | learner-e | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-e-e14, learner-e-e10, learner-e-e11, learner-e-e13, learner-e-e02 |
| learner-f-q01 | learner-f | direct | 1.0000 | 1.0000 | 1.0000 | learner-f-e01, learner-f-e02, learner-f-e03, learner-f-e13, learner-f-e04 |
| learner-f-q02 | learner-f | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-f-e03, learner-f-e05, learner-f-e04, learner-f-e01, learner-f-e02 |
| learner-f-q03 | learner-f | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-f-e06, learner-f-e07, learner-f-e14, learner-f-e13, learner-f-e01 |
| learner-f-q04 | learner-f | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-f-e14, learner-f-e10, learner-f-e11, learner-f-e13, learner-f-e02 |
| learner-g-q01 | learner-g | direct | 1.0000 | 1.0000 | 1.0000 | learner-g-e01, learner-g-e02, learner-g-e03, learner-g-e04, learner-g-e05 |
| learner-g-q02 | learner-g | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-g-e03, learner-g-e05, learner-g-e04, learner-g-e02, learner-g-e01 |
| learner-g-q03 | learner-g | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-g-e06, learner-g-e07, learner-g-e02, learner-g-e14, learner-g-e01 |
| learner-g-q04 | learner-g | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-g-e14, learner-g-e10, learner-g-e11, learner-g-e13, learner-g-e08 |
| learner-h-q01 | learner-h | direct | 1.0000 | 1.0000 | 1.0000 | learner-h-e01, learner-h-e02, learner-h-e03, learner-h-e04, learner-h-e05 |
| learner-h-q02 | learner-h | paraphrase | 0.9828 | 1.0000 | 1.0000 | learner-h-e03, learner-h-e05, learner-h-e04, learner-h-e01, learner-h-e02 |
| learner-h-q03 | learner-h | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-h-e06, learner-h-e07, learner-h-e01, learner-h-e02, learner-h-e04 |
| learner-h-q04 | learner-h | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-h-e14, learner-h-e10, learner-h-e11, learner-h-e13, learner-h-e02 |

### full-hybrid-no-curriculum-edges

| Query | Learner | Type | nDCG@5 | Recall@5 | MRR | Top 5 IDs |
|---|---|---|---:|---:|---:|---|
| learner-a-q01 | learner-a | direct | 1.0000 | 1.0000 | 1.0000 | learner-a-e01, learner-a-e02, learner-a-e07, learner-a-e04, learner-a-e13 |
| learner-a-q02 | learner-a | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-a-e03, learner-a-e14, learner-a-e13, learner-a-e12, learner-a-e01 |
| learner-a-q03 | learner-a | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-a-e06, learner-a-e07, learner-a-e01, learner-a-e02, learner-a-e04 |
| learner-a-q04 | learner-a | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-a-e14, learner-a-e10, learner-a-e13, learner-a-e02, learner-a-e01 |
| learner-b-q01 | learner-b | direct | 1.0000 | 1.0000 | 1.0000 | learner-b-e01, learner-b-e02, learner-b-e07, learner-b-e04, learner-b-e13 |
| learner-b-q02 | learner-b | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-b-e03, learner-b-e14, learner-b-e13, learner-b-e12, learner-b-e01 |
| learner-b-q03 | learner-b | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-b-e06, learner-b-e07, learner-b-e01, learner-b-e02, learner-b-e04 |
| learner-b-q04 | learner-b | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-b-e14, learner-b-e10, learner-b-e13, learner-b-e02, learner-b-e01 |
| learner-c-q01 | learner-c | direct | 1.0000 | 1.0000 | 1.0000 | learner-c-e01, learner-c-e02, learner-c-e13, learner-c-e10, learner-c-e11 |
| learner-c-q02 | learner-c | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-c-e03, learner-c-e14, learner-c-e13, learner-c-e12, learner-c-e11 |
| learner-c-q03 | learner-c | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-c-e06, learner-c-e07, learner-c-e14, learner-c-e13, learner-c-e12 |
| learner-c-q04 | learner-c | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-c-e14, learner-c-e10, learner-c-e13, learner-c-e08, learner-c-e11 |
| learner-d-q01 | learner-d | direct | 1.0000 | 1.0000 | 1.0000 | learner-d-e01, learner-d-e02, learner-d-e07, learner-d-e04, learner-d-e13 |
| learner-d-q02 | learner-d | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-d-e03, learner-d-e14, learner-d-e13, learner-d-e12, learner-d-e01 |
| learner-d-q03 | learner-d | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-d-e06, learner-d-e07, learner-d-e01, learner-d-e02, learner-d-e04 |
| learner-d-q04 | learner-d | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-d-e14, learner-d-e10, learner-d-e13, learner-d-e02, learner-d-e01 |
| learner-e-q01 | learner-e | direct | 1.0000 | 1.0000 | 1.0000 | learner-e-e01, learner-e-e02, learner-e-e07, learner-e-e04, learner-e-e10 |
| learner-e-q02 | learner-e | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-e-e03, learner-e-e12, learner-e-e14, learner-e-e13, learner-e-e01 |
| learner-e-q03 | learner-e | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-e-e06, learner-e-e07, learner-e-e01, learner-e-e02, learner-e-e04 |
| learner-e-q04 | learner-e | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-e-e14, learner-e-e10, learner-e-e13, learner-e-e02, learner-e-e01 |
| learner-f-q01 | learner-f | direct | 1.0000 | 1.0000 | 1.0000 | learner-f-e01, learner-f-e02, learner-f-e13, learner-f-e14, learner-f-e07 |
| learner-f-q02 | learner-f | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-f-e03, learner-f-e14, learner-f-e13, learner-f-e12, learner-f-e01 |
| learner-f-q03 | learner-f | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-f-e06, learner-f-e07, learner-f-e14, learner-f-e13, learner-f-e01 |
| learner-f-q04 | learner-f | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-f-e14, learner-f-e10, learner-f-e13, learner-f-e02, learner-f-e06 |
| learner-g-q01 | learner-g | direct | 1.0000 | 1.0000 | 1.0000 | learner-g-e01, learner-g-e02, learner-g-e10, learner-g-e13, learner-g-e07 |
| learner-g-q02 | learner-g | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-g-e03, learner-g-e14, learner-g-e12, learner-g-e13, learner-g-e07 |
| learner-g-q03 | learner-g | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-g-e06, learner-g-e07, learner-g-e02, learner-g-e14, learner-g-e01 |
| learner-g-q04 | learner-g | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-g-e14, learner-g-e10, learner-g-e13, learner-g-e08, learner-g-e11 |
| learner-h-q01 | learner-h | direct | 1.0000 | 1.0000 | 1.0000 | learner-h-e01, learner-h-e02, learner-h-e07, learner-h-e04, learner-h-e10 |
| learner-h-q02 | learner-h | paraphrase | 0.9173 | 0.5000 | 1.0000 | learner-h-e03, learner-h-e12, learner-h-e14, learner-h-e13, learner-h-e01 |
| learner-h-q03 | learner-h | prerequisite | 1.0000 | 1.0000 | 1.0000 | learner-h-e06, learner-h-e07, learner-h-e01, learner-h-e02, learner-h-e04 |
| learner-h-q04 | learner-h | hard-negative | 0.6309 | 1.0000 | 0.5000 | learner-h-e14, learner-h-e10, learner-h-e13, learner-h-e02, learner-h-e01 |


---

## Appendix B. Reproduction

## Reproduction

```bash
npm run benchmark:retrieval:v0.3
```

Optional timing repeats:

```bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.3
```

JSON report: `benchmarks/evilearn-mem-benchmark-v0.3/reports/retrieval-v0.3-results.json`

JSON report: /home/rafi/Projects/evilearn/evilearn-mem/benchmarks/evilearn-mem-benchmark-v0.3/reports/retrieval-v0.3-results.json
                                                                                                      ▴5▿2
◄ 1s ◎ cd benchmarks/evilearn-mem-benchmark-v0.3               □ evilearn-mem △⎪●◦◌◦⎥ node ◫ 26.15.0 13:40
       node --test evaluators/*.test.js
✔ dataset has the expected multi-learner scale (4.999931ms)
✔ every relevance ID exists and belongs to the query learner (0.434817ms)
✔ all episode concept IDs and query concept IDs resolve (0.269145ms)
✔ query families are represented (0.658146ms)
✔ DCG discounts relevant items at lower ranks (1.22929ms)
✔ nDCG is one for an ideal graded ranking (0.384758ms)
✔ irrelevant results do not count as hits (0.156103ms)
✔ summary reports sample standard deviation and n (0.41214ms)
ℹ tests 8
ℹ suites 0
ℹ pass 8
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 80.145785
                                                                                                      ▴5▿2
◄ 0s ◎        

---

## Appendix C. Interpretation Guardrails

- Treat these results as synthetic diagnostic evidence.
- Do not claim statistical significance.
- Do not claim general superiority over BM25 or external systems.
- Do not claim improved learning outcomes.
- State that hard negatives are synthetic distractors.
- State that Gemini embeddings were disabled and deterministic local feature hashing was used.
- Describe the curriculum-edge ablation accurately: episode–concept links and graph propagation remain.
- State that standard deviations are across query cases, not independent dataset samples.
