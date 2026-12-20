# EviLearn-Mem Benchmark v0.1

## Experimental Report: Episodic Retrieval Evaluation

**Report version:** 1.0\
**Benchmark version:** 0.1\
**Evaluation date:** 20 December 2026\
**System:** EviLearn-Mem\
**Evaluation scope:** Episodic memory retrieval\
**Dataset:** `evilearn-synthetic-retrieval-v0.1`

------------------------------------------------------------------------

## Executive Summary

This report documents the design, implementation, execution, and initial
results of EviLearn-Mem Benchmark v0.1. The benchmark was created to
establish an initial, reproducible diagnostic baseline for the episodic
retrieval component of EviLearn-Mem.

Five retrieval methods were evaluated against the same synthetic query
set and episode corpus:

1.  Chronological retrieval
2.  BM25 lexical retrieval
3.  Dense Hash retrieval
4.  BM25 + Dense Hash
5.  Full EviLearn Hybrid retrieval

The dataset contains **16 synthetic learner episodes and 8 queries**,
with graded relevance labels from 0 to 3. It was manually authored for
controlled diagnostic testing and contains no real learner records.

The Full EviLearn Hybrid method achieved the highest reported nDCG@5
(**0.9832**, or **98.32%**) and Recall@5 (**1.0000**, or **100%**). BM25
achieved an nDCG@5 of **0.8839** and Recall@5 of **0.9167**. Full
EviLearn also achieved an MRR of 1.0000, but BM25 and BM25 + Dense Hash
achieved the same MRR. Therefore, the observed advantage of Full
EviLearn is in the overall ordering of relevant results, rather than an
improvement in the rank of the first relevant result on these eight
queries.

The Full EviLearn method had a mean measured latency of **2.6924 ms per
query**, compared with **0.9110 ms** for BM25. This is approximately
**2.95 times** the BM25 latency in this run. Latency values are
indicative only: the benchmark used one timing pass per query, and
timing is sensitive to machine load and runtime warm-up.

These results are an initial engineering diagnostic, **not evidence of
general research superiority**. The dataset is small, synthetic,
single-learner, and manually labelled. In addition, Full EviLearn
receives concept identifiers and uses graph-related features that are
not available to the text-only baselines. The comparison is therefore
not a strictly input-matched ablation.

------------------------------------------------------------------------

## 1. Introduction

A learner-memory system must retrieve useful evidence from a learner's
previous interactions. A retrieval mechanism may need to recover earlier
explanations, mistakes, concept-related episodes, and other context that
can inform a later tutoring interaction.

EviLearn-Mem includes an episodic retrieval component. Benchmark v0.1
was developed to check whether this component executes correctly and to
obtain an initial comparison against simpler ranking controls.

The benchmark has a deliberately limited scope. It evaluates **episodic
retrieval only**. It does not evaluate the complete educational
effectiveness of EviLearn-Mem or establish whether the system improves
student learning.

### 1.1 Objectives

The initial benchmark had the following objectives:

-   Establish a runnable evaluation harness inside the EviLearn-Mem
    repository.
-   Compare the production retrieval service with simpler ranking
    methods.
-   Measure ranking quality using standard information-retrieval
    metrics.
-   Record approximate query latency.
-   Preserve the dataset, relevance labels, and generated results for
    reproducibility.
-   Identify methodological limitations that must be addressed in later
    experiments.

### 1.2 Scope

Included in v0.1:

-   Episodic ranking and retrieval.
-   Five retrieval methods.
-   Graded relevance evaluation.
-   Recall, precision, reciprocal-rank, and nDCG metrics.
-   Basic latency measurement.

Not included in v0.1:

-   Bayesian mastery-estimation accuracy or calibration.
-   Misconception-detection precision, recall, or F1.
-   Consolidation quality or memory-retention evaluation.
-   Tutoring-policy learning effectiveness.
-   Student learning gains or human instructional-utility assessment.
-   Evaluation on a public educational dataset.

------------------------------------------------------------------------

## 2. Dataset

### 2.1 Dataset overview

The benchmark uses a manually authored synthetic dataset named
`evilearn-synthetic-retrieval-v0.1`.

  Property                       Value
  ------------------------------ -------------------------------------
  Dataset identifier             `evilearn-synthetic-retrieval-v0.1`
  Episodes                       16
  Queries                        8
  Learner profiles represented   1 synthetic learner
  Relevance scale                0--3
  Data provenance                Manually authored synthetic data
  Real learner records           None
  Evaluation cutoff              `2026-12-20T12:00:00.000Z`
  Retrieval cutoff               Top 5 results (`K = 5`)

The dataset contains synthetic learner episodes, retrieval queries,
concept nodes, typed concept edges, and graded relevance labels. It was
designed to provide a small, controlled input for testing the benchmark
pipeline.

### 2.2 Episodes

An episode represents a stored item from a learner's interaction
history. Episodes form the candidate pool from which a retrieval method
ranks potentially useful past evidence.

The benchmark corpus contains 16 such synthetic episodes. The full
method can use the structured concept information associated with the
benchmark data, in addition to textual and temporal information.

### 2.3 Queries

The dataset contains eight retrieval queries. Each method is evaluated
against the same query set and episode corpus. The small query count
makes the dataset useful for a smoke test and initial diagnostic
comparison, but not for broad conclusions about retrieval quality.

### 2.4 Relevance labels

Candidate episodes have graded relevance labels on a scale from 0 to 3.
These grades allow the evaluation to distinguish between different
levels of relevance rather than treating every relevant item as
identical.

The labels were authored manually for this controlled benchmark. They
have not been independently adjudicated by multiple human annotators.
Consequently, the scores measure agreement with the benchmark's authored
labels, not independently established instructional usefulness.

### 2.5 Data provenance and privacy

All benchmark episodes and queries are synthetic. No real learner
records are included. The dataset is intended for controlled software
evaluation and does not claim to represent the distribution, complexity,
or diversity of real learner histories.

------------------------------------------------------------------------

## 3. Methods Compared

Five ranking methods were evaluated.

### 3.1 Chronological

The chronological baseline ranks episodes by recency, placing the most
recently updated episodes first.

**Purpose:** Establish a simple recency-based control. It tests whether
recent episodes alone provide a useful ranking signal.

### 3.2 BM25

BM25 provides lexical retrieval using the repository's production BM25
implementation.

**Purpose:** Measure how well conventional term-based matching performs
on the benchmark queries.

### 3.3 Dense Hash

Dense Hash ranks episodes using cosine similarity over deterministic
feature-hash vectors generated by the repository's implementation.

This is not a pretrained semantic embedding model. The benchmark
disables Gemini embeddings to keep the evaluation deterministic and
offline.

**Purpose:** Evaluate the contribution of the existing local
feature-hash similarity mechanism.

### 3.4 BM25 + Dense Hash

This method combines BM25 and Dense Hash scores using equal-weight
min-max-normalized scores.

**Purpose:** Provide a simple hybrid baseline combining lexical and
local hashed-vector similarity.

### 3.5 Full EviLearn Hybrid

This method invokes the actual production `RetrievalService`. According
to the benchmark implementation and report, the service uses:

-   BM25 lexical scoring.
-   Deterministic feature-hash dense similarity.
-   Learner-graph Personalized PageRank (PPR).
-   Concept overlap.
-   Recency features.
-   Provenance features.
-   Maximal Marginal Relevance (MMR) selection.

Gemini embeddings are disabled in this benchmark. The production service
was invoked rather than replaced with a benchmark-only approximation.

**Purpose:** Measure the behaviour of the current integrated retrieval
service against the simpler ranking controls.

### 3.6 Comparison caveat

All methods receive the same episode corpus and query set. However, the
Full EviLearn method receives concept identifiers and structured graph
information that are not available to the text-only baselines.

This is an intentional feature-availability comparison, not a strictly
input-matched ablation. Any performance difference may reflect the
availability of additional structured information as well as the ranking
mechanism itself.

------------------------------------------------------------------------

## 4. Evaluation Methodology

### 4.1 Evaluation configuration

  Setting              Configuration
  -------------------- -------------------------------------
  Dataset              `evilearn-synthetic-retrieval-v0.1`
  Number of queries    8
  Number of episodes   16
  Ranking cutoff       5
  Repeats              1
  Embedding mode       Deterministic local feature hash
  Gemini embeddings    Disabled
  Cutoff timestamp     `2026-12-20T12:00:00.000Z`

Each configured ranker was run against the benchmark query set. Ranking
metrics were calculated for each query and summarized across the eight
query cases.

The reported standard deviation is the sample standard deviation across
query cases. It is **not** the standard deviation across repeated
independent benchmark runs.

### 4.2 Metrics

#### Recall@5

Recall@5 measures the fraction of all relevant episodes that appear
among the first five retrieved results.

\[ `\text{Recall@5}`{=tex} =
`\frac{\text{Relevant episodes in top 5}}`{=tex}
{`\text{All relevant episodes}`{=tex}} \]

A score of 1.0 means that all episodes labelled relevant for a query
were retrieved within the top five, averaged according to the
evaluator's aggregation procedure.

#### Precision@5

Precision@5 measures the fraction of the first five retrieved episodes
that are relevant.

\[ `\text{Precision@5}`{=tex} =
`\frac{\text{Relevant episodes in top 5}}{5}`{=tex} \]

The benchmark computes this metric, although the captured terminal
summary supplied for this report did not include the numerical
Precision@5 results. Those values are therefore not reproduced here.

#### Mean Reciprocal Rank (MRR)

MRR measures how highly the first relevant result is ranked.

\[ `\text{MRR}`{=tex} =
`\frac{1}{Q}`{=tex}`\sum`{=tex}\_{q=1}\^{Q}`\frac{1}{r_q}`{=tex} \]

Here, (Q) is the number of queries and (r_q) is the rank of the first
relevant result for query (q). A result at rank 1 contributes 1.0; a
result at rank 2 contributes 0.5.

MRR is a ranking metric, not a percentage of all relevant episodes
retrieved.

#### nDCG@5

Normalized Discounted Cumulative Gain at 5 evaluates the ordering of
results while taking graded relevance into account. Highly relevant
results appearing earlier contribute more than equally relevant results
appearing lower in the ranking.

A score closer to 1.0 indicates a ranking closer to the ideal ordering
under the supplied relevance grades.

#### Latency

Latency is measured using `performance.now()` and reported as mean
wall-clock time per query, in milliseconds. The benchmark reports the
mean and sample standard deviation across query cases.

Because the benchmark uses one pass per query, the latency measurements
are diagnostic and should not be treated as stable performance
estimates.

------------------------------------------------------------------------

## 5. Experimental Results

### 5.1 nDCG@5

  Method                             Mean    Sample SD   Mean as percentage
  -------------------------- ------------ ------------ --------------------
  Chronological                    0.2043       0.1231               20.43%
  BM25                             0.8839       0.1216               88.39%
  Dense Hash                       0.4900       0.3832               49.00%
  BM25 + Dense Hash                0.8570       0.1553               85.70%
  **Full EviLearn Hybrid**     **0.9832**   **0.0254**           **98.32%**

Full EviLearn Hybrid achieved the highest mean nDCG@5, at 0.9832. Its
absolute difference from BM25 was:

\[ 0.9832 - 0.8839 = 0.0993 \]

This is an improvement of **9.93 percentage points** in the reported
mean nDCG@5 score. Relative to BM25's mean score, the increase is
approximately **11.23%**.

This is a descriptive difference on the current synthetic benchmark. It
is not a statistically established improvement.

### 5.2 Recall@5

  Method                             Mean    Sample SD   Mean as percentage
  -------------------------- ------------ ------------ --------------------
  Chronological                    0.3542       0.0589               35.42%
  BM25                             0.9167       0.1543               91.67%
  Dense Hash                       0.5833       0.4272               58.33%
  BM25 + Dense Hash                0.7917       0.2480               79.17%
  **Full EviLearn Hybrid**     **1.0000**   **0.0000**          **100.00%**

Full EviLearn Hybrid achieved a mean Recall@5 of 1.0000. Under the
benchmark's relevance labels and aggregation procedure, all relevant
episodes were present in the top five for every query.

Compared with BM25, the absolute difference was:

\[ 1.0000 - 0.9167 = 0.0833 \]

This corresponds to **8.33 percentage points**. It should not be
interpreted as proof that the system will retrieve every relevant
episode in real learner histories.

### 5.3 Mean Reciprocal Rank (MRR)

  Method                             Mean    Sample SD   Mean as percentage
  -------------------------- ------------ ------------ --------------------
  Chronological                    0.4000       0.2587               40.00%
  BM25                             1.0000       0.0000              100.00%
  Dense Hash                       0.5781       0.3743               57.81%
  BM25 + Dense Hash                1.0000       0.0000              100.00%
  **Full EviLearn Hybrid**     **1.0000**   **0.0000**          **100.00%**

BM25, BM25 + Dense Hash, and Full EviLearn Hybrid all achieved an MRR of
1.0000.

This means that, under the benchmark's query set and relevance labels,
each of these methods ranked a relevant result first for every query.
Therefore, Full EviLearn did **not** improve the first relevant result's
rank over BM25 in this experiment.

Its higher nDCG@5 and Recall@5 indicate differences in the broader
top-five ranking and coverage, not an improvement in MRR.

### 5.4 Mean retrieval latency

The following values are from the successful
`npm run benchmark:retrieval` execution.

  Method                       Mean latency (ms/query)   Sample SD (ms)
  -------------------------- ------------------------- ----------------
  Chronological                                 1.2003           3.3785
  BM25                                          0.9110           1.6842
  Dense Hash                                    0.6555           0.3490
  BM25 + Dense Hash                             0.4628           0.1681
  **Full EviLearn Hybrid**                  **2.6924**       **1.4044**

Full EviLearn Hybrid took approximately:

\[ `\frac{2.6924}{0.9110}`{=tex} `\approx 2.95`{=tex} \]

or **2.95 times the mean latency of BM25** in this run.

This suggests a quality-cost trade-off worth investigating. However, the
latency values are noisy, especially for the chronological and BM25
methods, and were measured with only one pass per query. Repeated timing
trials with warm-up and controlled machine conditions are required
before drawing performance conclusions.

### 5.5 Consolidated comparison

  ---------------------------------------------------------------------------
  Method                  nDCG@5       Recall@5            MRR   Mean latency
  --------------- -------------- -------------- -------------- --------------
  Chronological           0.2043         0.3542         0.4000      1.2003 ms

  BM25                    0.8839         0.9167         1.0000      0.9110 ms

  Dense Hash              0.4900         0.5833         0.5781      0.6555 ms

  BM25 + Dense            0.8570         0.7917         1.0000      0.4628 ms
  Hash                                                         

  **Full EviLearn     **0.9832**     **1.0000**     **1.0000**  **2.6924 ms**
  Hybrid**                                                     
  ---------------------------------------------------------------------------

------------------------------------------------------------------------

## 6. Discussion

### 6.1 Full EviLearn achieved the strongest top-five ranking in this dataset

Full EviLearn Hybrid achieved the highest nDCG@5 and Recall@5 among the
five tested methods. This is an encouraging initial result for the
integrated retrieval service.

However, the benchmark is too small and controlled to establish that the
system will retain this advantage on more varied learner histories or
independently labelled queries.

### 6.2 BM25 is already a strong baseline

BM25 achieved 0.8839 nDCG@5 and 0.9167 Recall@5. It also achieved an MRR
of 1.0000.

This matters because a sophisticated retrieval pipeline should be
compared against a strong simple baseline. The current results show that
lexical retrieval already performs very well on the authored query set.

### 6.3 Dense Hash did not outperform BM25

Dense Hash achieved 0.4900 nDCG@5 and 0.5833 Recall@5, both below BM25.
The equal-weight BM25 + Dense Hash combination also performed below BM25
on nDCG@5 and Recall@5.

This suggests that the current deterministic feature-hash similarity and
its equal-weight combination do not provide a consistent benefit on this
dataset. It does not establish that semantic retrieval is generally
unhelpful; the feature-hash method is not a pretrained semantic
embedding model.

### 6.4 The integrated method has a latency cost

Full EviLearn Hybrid achieved the highest ranking scores but also had
the highest mean latency among the methods in this run.

The result motivates further profiling and repeated timing experiments.
It may be useful to determine which parts of the integrated pipeline
account for the additional computation and whether the quality
improvement justifies that cost under realistic workloads.

### 6.5 The contribution of graph retrieval is not isolated yet

The Full EviLearn method includes PPR and other features, including
concept overlap, recency, provenance, and MMR selection. The current
comparison does not isolate the causal contribution of PPR.

A dedicated ablation is required. For example, compare otherwise
identical retrieval configurations with graph propagation enabled and
disabled, while keeping all other inputs and ranking settings fixed.

------------------------------------------------------------------------

## 7. Implementation and Reproducibility

### 7.1 Repository integration

The benchmark is located inside the EviLearn-Mem repository:

``` text
evilearn-mem/
├── src/
├── tests/
├── data/
├── benchmarks/
│   └── evilearn-mem-benchmark-v0.1/
│       ├── baselines/
│       ├── datasets/
│       ├── evaluators/
│       ├── experiments/
│       ├── reports/
│       ├── README.md
│       └── run.js
├── package.json
└── ...
```

The root package script used to execute the benchmark is:

``` json
"benchmark:retrieval": "node benchmarks/evilearn-mem-benchmark-v0.1/run.js"
```

The benchmark runner invokes the repository's production
`RetrievalService` for the Full EviLearn Hybrid method. The other
ranking controls are implemented in the benchmark's baseline module.

### 7.2 Commands

From the repository root:

``` bash
npm install
npm test
npm run benchmark:retrieval
```

### 7.3 Test status

The reported test execution completed successfully:

  Test result      Count
  -------------- -------
  Tests passed        18
  Tests failed         0
  Cancelled            0
  Skipped              0
  Total               18

The tests cover the ranking evaluator, HTTP API workflow, belief
updates, misconception tracking, policy learning, memory workflow,
persistence, privacy deletion, BM25, feature-hash embeddings, PPR
propagation, learner isolation, and temporal exclusion.

Passing these tests establishes that the tested software behaviours
executed successfully. It does not establish benchmark validity or
real-world retrieval effectiveness.

### 7.4 Generated artifacts

The benchmark runner generates:

``` text
reports/
├── retrieval-v0.1-results.json
└── retrieval-v0.1-results.md
```

The JSON report preserves machine-readable results. The Markdown report
provides a readable summary of the experiment.

------------------------------------------------------------------------

## 8. Limitations

The following limitations are important when interpreting the results.

1.  **Small dataset:** The benchmark contains only 16 episodes and 8
    queries. Results may change substantially with a larger and more
    diverse dataset.
2.  **Synthetic data:** The dataset is manually authored and does not
    represent real learner histories.
3.  **Single learner:** The benchmark does not evaluate retrieval across
    a population of learners.
4.  **Human-label validation:** Relevance labels have not been
    independently adjudicated. There is no inter-annotator agreement
    measurement.
5.  **Feature mismatch:** Full EviLearn receives concept identifiers and
    graph information that text-only baselines do not receive. This is
    not a matched-input comparison.
6.  **Single timing pass:** One pass per query is insufficient for
    robust latency estimates. JIT warm-up and machine load can affect
    measurements.
7.  **No statistical significance testing:** The reported standard
    deviations describe variation across eight query cases. They do not
    establish statistical significance between methods.
8.  **No external benchmark comparison:** The baselines are local
    diagnostic controls, not implementations of published retrieval
    systems.
9.  **No learning-outcome evaluation:** Retrieval scores do not show
    whether the retrieved episodes improve tutoring decisions or student
    learning.

These limitations mean that the results should be treated as preliminary
engineering evidence.

------------------------------------------------------------------------

## 9. Recommendations for Benchmark v0.2

Benchmark v0.2 should be designed to test the specific conditions under
which associative learner memory may provide value beyond lexical
retrieval.

### 9.1 More challenging retrieval cases

Add query and episode cases involving:

-   Lexical mismatch: the same underlying misconception expressed with
    substantially different wording.
-   Multi-hop concept relationships: relevant episodes connected through
    intermediate concept nodes.
-   Repeated mistakes: recurring misconceptions distributed across
    multiple sessions.
-   Temporal relevance: older but relevant episodes competing against
    newer irrelevant episodes.
-   Learner isolation: similar concepts and wording across different
    learners, with strict separation of their histories.

### 9.2 Matched-feature ablations

To identify the contribution of graph retrieval, compare methods that
receive the same eligible episodes and equivalent query information.

A particularly important experiment is:

-   Full retrieval with PPR enabled.
-   The same retrieval configuration with PPR disabled.

Other scoring components and parameters should remain unchanged. This
makes the effect of graph propagation easier to interpret.

### 9.3 Stronger evaluation design

Future versions should include:

-   More queries and episodes.
-   Multiple synthetic or appropriately sourced learner histories.
-   Independently reviewed relevance labels.
-   Clear query and learner splits.
-   Explicit prevention of future-information leakage.
-   Multiple timing trials after warm-up.
-   Confidence intervals and suitable statistical comparisons.
-   Public educational data where licensing, privacy, and available
    fields permit.

### 9.4 Evaluate beyond retrieval

After retrieval has been evaluated rigorously, separate experiments
should test mastery estimation, misconception detection, consolidation,
tutoring-policy decisions, and ultimately educational outcomes.

------------------------------------------------------------------------

## 10. Conclusion

EviLearn-Mem Benchmark v0.1 successfully established an executable
retrieval evaluation harness integrated with the existing repository.
The benchmark compared five ranking methods using a small synthetic
dataset of 16 episodes and 8 queries.

On this dataset, Full EviLearn Hybrid achieved the highest nDCG@5
(**0.9832**) and Recall@5 (**1.0000**). BM25 remained a strong baseline,
achieving nDCG@5 of **0.8839**, Recall@5 of **0.9167**, and MRR of
**1.0000**. Full EviLearn had a higher measured mean latency than BM25
in the single-pass run.

The results provide an initial diagnostic indication that the integrated
retrieval pipeline can rank the authored benchmark cases effectively.
They do not establish that graph-based retrieval alone caused the
improvement, nor that EviLearn-Mem is superior on real learner data.

The next research step is a larger, more difficult, independently
labelled, and feature-matched evaluation---especially an ablation that
isolates the contribution of learner-graph PPR.

**Overall assessment:** Benchmark v0.1 is a successful engineering
baseline and a useful starting point for more rigorous research
evaluation. It should not yet be presented as proof of real-world
educational effectiveness or general retrieval superiority.

------------------------------------------------------------------------

## Appendix A. Reported Results at a Glance

  Metric                Best method                                          Score
  --------------------- ---------------------------------------- -----------------
  nDCG@5                Full EviLearn Hybrid                                0.9832
  Recall@5              Full EviLearn Hybrid                                1.0000
  MRR                   BM25, BM25 + Dense Hash, Full EviLearn              1.0000
  Lowest mean latency   BM25 + Dense Hash                          0.4628 ms/query

## Appendix B. Interpretation Notes

-   A score of 0.9832 corresponds to 98.32% when expressed as a
    percentage, but nDCG is a normalized ranking-quality measure---not
    an accuracy rate.
-   Recall@5 of 1.0000 means all labelled relevant episodes were
    retrieved within the top five under this dataset and evaluator.
-   MRR of 1.0000 means the first relevant result was ranked first for
    every query in the evaluated set.
-   The nDCG difference between Full EviLearn and BM25 is 0.0993, or
    9.93 percentage points.
-   The latency ratio between Full EviLearn and BM25 is approximately
    2.95 in the captured run.
-   The reported sample standard deviations are across query cases, not
    independent repeated runs.

## Appendix C. Source of Reported Measurements

The numerical results in this report are transcribed from the successful
terminal output supplied for the v0.1 benchmark execution on 20 December
2026. The benchmark's README and generated Markdown output describe the
dataset, methods, metrics, and limitations.

No unreported Precision@5 values, additional experiments, confidence
intervals, or external dataset results have been inferred or invented.
