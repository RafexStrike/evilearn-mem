# EviLearn-Mem Retrieval Benchmark v0.3 — Run Report

Generated: 2026-12-20T07:40:34.664Z

## Run configuration

- Dataset: `evilearn-synthetic-retrieval-v0.3`
- Learners: 8
- Episodes: 112
- Queries: 32
- Concepts: 12
- Explicit curriculum edges: 8
- Cutoff: 2026-12-20T12:00:00.000Z
- Top K: 5
- Warm-up: 1 pass per query and method (excluded from latency)
- Timed repeats: 20 per query
- Embeddings: deterministic local feature hash; Gemini disabled

## Aggregate results

Values are mean ± sample standard deviation across query cases. Latency is averaged over timed repeats within each query, then summarized across queries.

| Method | nDCG@5 | Recall@5 | MRR | Precision@5 | Latency ms |
|---|---:|---:|---:|---:|---:|
| chronological | 0.0967 ± 0.1702 | 0.2500 ± 0.4399 | 0.1232 ± 0.0484 | 0.0500 ± 0.0880 | 0.0063 ± 0.0086 |
| bm25 | 0.8104 ± 0.1588 | 0.8750 ± 0.2200 | 0.8698 ± 0.2308 | 0.3000 ± 0.1016 | 0.0928 ± 0.0220 |
| dense-hash | 0.5460 ± 0.2921 | 0.8438 ± 0.2961 | 0.5996 ± 0.4073 | 0.2875 ± 0.1238 | 0.1267 ± 0.0629 |
| bm25+dense-hash | 0.7691 ± 0.1916 | 0.8750 ± 0.2200 | 0.8125 ± 0.2863 | 0.3000 ± 0.1016 | 0.1900 ± 0.0360 |
| full-evilearn-hybrid | 0.9034 ± 0.1600 | 1.0000 ± 0.0000 | 0.8750 ± 0.2200 | 0.3500 ± 0.0880 | 0.8159 ± 0.1218 |
| full-hybrid-no-curriculum-edges | 0.8871 ± 0.1541 | 0.8750 ± 0.2200 | 0.8750 ± 0.2200 | 0.3000 ± 0.1016 | 0.7803 ± 0.1188 |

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

## Interpretation guardrails

- These are synthetic diagnostic results, not evidence of educational effectiveness.
- All methods rank only the query learner's episodes.
- Hard negatives are synthetic distractors, not naturally occurring learner records.
- The no-curriculum-edges ablation removes explicit curriculum edges only; episode–concept links and graph propagation remain.
- Standard deviations are across query cases, not independent dataset samples.
- The dataset is small and manually labelled; do not claim statistical significance or general superiority.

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

## Reproduction

```bash
npm run benchmark:retrieval:v0.3
```

Optional timing repeats:

```bash
BENCHMARK_REPEATS=20 npm run benchmark:retrieval:v0.3
```

JSON report: `benchmarks/evilearn-mem-benchmark-v0.3/reports/retrieval-v0.3-results.json`
