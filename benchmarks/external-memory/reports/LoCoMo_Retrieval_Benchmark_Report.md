# EviLearn-Mem: LoCoMo External Retrieval Benchmark Report

**Experiment:** LoCoMo retrieval-only evaluation\
**Dataset:** 5,882 episodes; 1,977 evaluated queries\
**Configuration:** Top-5 retrieval; 10 timing repetitions\
**Status:** Completed

## Executive summary

This experiment evaluates EviLearn-Mem's retrieval of conversational
evidence on LoCoMo. Four methods were compared: chronological ordering,
BM25, deterministic dense-hash retrieval, and EviLearn-Hybrid.

The evaluation completed successfully. No LLM calls were made. The
results measure retrieval of evidence episode IDs, not answer
generation.

  Method              Recall@5   Precision@5      MRR   nDCG@5   Mean latency (ms)
  ----------------- ---------- ------------- -------- -------- -------------------
  Chronological         0.0122        0.0045   0.0173   0.0074               0.590
  BM25                  0.4320        0.0975   0.3470   0.3408               4.984
  Dense-hash            0.0961        0.0215   0.0842   0.0680               4.480
  EviLearn-Hybrid       0.4320        0.0975   0.3262   0.3408              15.819

**Main finding:** EviLearn-Hybrid matched BM25 on Recall@5, Precision@5,
and nDCG@5, but had lower MRR and approximately 3.17 times its mean
latency. This run therefore does not demonstrate an aggregate
retrieval-quality improvement over BM25.

This is a useful baseline result. It identifies a concrete issue for the
next iteration: determine why the additional hybrid retrieval signals do
not improve ranking over lexical retrieval on this dataset.

------------------------------------------------------------------------

## 1. Objective and research questions

The objective was to test EviLearn-Mem on an external
conversational-memory dataset rather than relying only on internally
generated synthetic examples.

**RQ1:** Does EviLearn-Hybrid retrieve relevant LoCoMo conversational
evidence more effectively than chronological, BM25, and deterministic
dense-hash baselines at a top-5 cutoff?

**RQ2:** What latency cost does EviLearn-Hybrid incur relative to
simpler retrieval methods?

These are retrieval questions. They do not measure final answer
correctness or educational outcomes.

## 2. Dataset and preparation

### 2.1 Source and integrity check

The source file was `locomo10.json`, downloaded from the official LoCoMo
repository:

https://github.com/snap-research/locomo

The initial integrity check reported 10 conversations and 1,986
questions.

### 2.2 Conversion

The LoCoMo adapter converted conversational turns into canonical memory
episodes and resolved QA evidence identifiers (`dia_id`) to the
corresponding turns.

  Conversion item       Count
  ------------------- -------
  Source questions      1,986
  Converted queries     1,977
  Skipped questions         9
  Episodes              5,882

Approximately 99.55% of source questions were retained:

\[ `\frac{1977}{1986}`{=tex}`\times 100`{=tex} `\approx 99.55`{=tex}% \]

Questions without explicit resolvable evidence IDs were skipped. The
skipped questions are not counted as evaluated successes.

### 2.3 Retrieval unit

One conversational turn becomes one memory episode. The experiment
therefore evaluates turn-level evidence retrieval, not retrieval over
session summaries or consolidated learner-memory records.

### 2.4 Validation

The adapter test suite reported four passing tests and zero failures.
This validates the tested adapter and metric cases; it does not
independently prove that every converted evidence mapping is
semantically correct.

## 3. Experimental methodology

### 3.1 Methods

**Chronological:** A non-relevance-aware ordering baseline. It provides
a reference point for simple chronological retrieval.

**BM25:** A lexical retrieval baseline that ranks episodes using
query-term matching and term-frequency/inverse-document-frequency-style
weighting.

**Dense-hash:** A deterministic local feature-hash retrieval baseline.
It is not equivalent to a modern learned neural embedding model.

**EviLearn-Hybrid:** The EviLearn production retrieval path evaluated
through the external benchmark adapter. It combines multiple retrieval
signals rather than relying only on lexical matching.

### 3.2 Configuration

  Parameter            Value
  -------------------- --------------------------------------
  Dataset              LoCoMo
  Episodes             5,882
  Queries              1,977
  Top-k                5
  Timing repetitions   10
  LLM calls            None
  Evaluation type      Retrieval-only
  Relevance            Resolved LoCoMo evidence identifiers

### 3.3 Metrics

-   **Recall@5:** Fraction of relevant evidence retrieved within the
    first five results.
-   **Precision@5:** Fraction of the first five retrieved results that
    are relevant.
-   **MRR:** Rewards placing the first relevant result near the top of
    the ranking.
-   **nDCG@5:** Measures ranking quality while accounting for the
    positions of relevant results.
-   **Mean latency:** Average retrieval time in milliseconds.

The metrics are complementary. Equal recall does not imply identical
ranking order, which is why MRR and nDCG are also useful.

## 4. Results

### 4.1 Aggregate results

  Method              Recall@5   Precision@5      MRR   nDCG@5   Mean latency (ms)
  ----------------- ---------- ------------- -------- -------- -------------------
  Chronological         0.0122        0.0045   0.0173   0.0074               0.590
  BM25                  0.4320        0.0975   0.3470   0.3408               4.984
  Dense-hash            0.0961        0.0215   0.0842   0.0680               4.480
  EviLearn-Hybrid       0.4320        0.0975   0.3262   0.3408              15.819

### 4.2 Direct comparison: EviLearn-Hybrid vs BM25

  Metric               BM25   EviLearn-Hybrid   Difference (Hybrid − BM25)
  -------------- ---------- ----------------- ----------------------------
  Recall@5           0.4320            0.4320                       0.0000
  Precision@5        0.0975            0.0975                       0.0000
  MRR                0.3470            0.3262                      -0.0208
  nDCG@5             0.3408            0.3408                       0.0000
  Mean latency     4.984 ms         15.819 ms                   +10.835 ms

The hybrid method's mean latency was approximately:

\[ `\frac{15.819}{4.984}`{=tex}`\approx 3.17`{=tex} \]

times the BM25 latency.

### 4.3 Dense-hash

Dense-hash achieved Recall@5 of 0.0961 and nDCG@5 of 0.0680,
substantially below BM25 and EviLearn-Hybrid in this run.

This finding applies only to the deterministic feature-hash
implementation tested here. It does not show that learned dense
retrieval is generally inferior to lexical retrieval.

### 4.4 Chronological

Chronological retrieval achieved Recall@5 of 0.0122 and nDCG@5 of
0.0074. It is a weak evidence-retrieval strategy for this query set,
despite its low mean latency.

## 5. Discussion

### 5.1 The hybrid system did not outperform BM25

This is the central result. EviLearn-Hybrid did not improve Recall@5,
Precision@5, or nDCG@5 over BM25. Its MRR was lower by 0.0208.

A more complex retrieval pipeline is not automatically a better
retrieval pipeline. Additional signals only help when they contribute
information that the baseline does not already capture and when the
ranking method combines those signals effectively.

The current result suggests that the additional signals did not create
an aggregate advantage under this protocol.

### 5.2 Latency cost

EviLearn-Hybrid averaged 15.819 ms, compared with 4.984 ms for BM25.
This is an additional 10.835 ms per retrieval in the reported run.

For one interactive request, this may or may not be noticeable depending
on the rest of the application. At scale, unnecessary retrieval cost
matters. Since the hybrid method did not improve the aggregate quality
metrics, its added cost is not justified by an observed gain in this
experiment.

This is not a reason to remove the architecture immediately. It is a
reason to identify which signals, if any, produce measurable benefits.

### 5.3 Dense-hash result

The weak dense-hash result may relate to the limitations of feature
hashing, the conversational language in the dataset, or the relationship
between query wording and evidence wording. This experiment does not
isolate those explanations.

Do not generalize this result to neural embedding models.

### 5.4 Equal metrics can hide different rankings

BM25 and EviLearn-Hybrid have identical Recall@5, Precision@5, and
nDCG@5 at the displayed precision, but different MRR values. This
indicates a difference in the position of the first relevant result
across queries.

The aggregate output does not identify which individual queries account
for that difference. Per-query ranking diagnostics are needed.

### 5.5 What the experiment establishes

The experiment provides an external retrieval baseline on a substantial
conversational dataset and shows that the current hybrid configuration
has not demonstrated aggregate gains over BM25 in this run.

It does not establish that EviLearn improves learning, tracks
misconceptions better, models prerequisites more accurately, reduces
repeated mistakes, or improves tutor outcomes.

## 6. Validity and limitations

### 6.1 Retrieval-only, not end-to-end QA

No LLM calls were made. The benchmark evaluates retrieval of evidence
episode IDs, not final answer generation. It does not measure answer
correctness, synthesis quality, or the effect of retrieved evidence on a
tutoring interaction.

These results must not be presented as official end-to-end LoCoMo QA
scores.

### 6.2 Evidence mapping

Relevance depends on the adapter's mapping from LoCoMo evidence
identifiers to dialogue turns. Nine questions were skipped because their
evidence identifiers could not be resolved. The conversion mapping
should be reviewed before comparisons with other systems.

### 6.3 Turn-level episode segmentation

One turn per episode may differ from the memory units used by other
systems. A system retrieving session summaries or consolidated memory
records is not necessarily being evaluated on an equivalent retrieval
unit.

### 6.4 Dense baseline scope

Dense-hash is a deterministic feature-hash baseline, not a learned
embedding model. Its performance cannot stand in for all dense retrieval
approaches.

### 6.5 No per-query error analysis

The aggregate report does not show which queries each method gets right
or wrong, whether their top-five evidence sets differ, or which question
types account for the differences.

### 6.6 Timing scope

The report gives mean latency after ten timing repetitions. It does not
provide p50/p95/p99 latency, confidence intervals, or a full hardware
and software environment. The values are useful for an initial same-run
comparison, not a portable production latency guarantee.

### 6.7 No significance testing

The output provides point estimates only. No confidence intervals or
statistical significance tests are reported. The MRR difference should
be described as an observed difference, not a statistically established
deficit.

### 6.8 Educational validity

LoCoMo is a conversational-memory benchmark, not an educational
learner-memory benchmark. It does not directly test mastery tracking,
misconception evolution, prerequisite knowledge, repeated-mistake
management, or learning gains.

## 7. Research implications

### 7.1 Keep BM25 as a serious baseline

BM25 is a strong baseline in this experiment. Future retrieval changes
should be compared against it on the same dataset, query set, and
evidence mapping.

### 7.2 Perform per-query diagnostics first

For each query, record:

-   Gold evidence episode IDs.
-   BM25 top-five episode IDs.
-   EviLearn-Hybrid top-five episode IDs.
-   Rank of the first relevant result for each method.
-   Evidence found by one method but missed by the other.

Where metadata permits, group the errors by temporal, multi-hop,
entity-specific, and paraphrased questions. This will show whether the
hybrid system has a narrow strength hidden by the aggregate result or
mainly adds cost without improving useful retrieval.

### 7.3 Run controlled ablations

If the hybrid pipeline uses lexical, dense, graph, concept,
misconception, recency, or provenance signals, disable one component at
a time while holding the dataset, queries, top-k, and evaluation code
constant.

Ablations must be described precisely. For example, removing explicit
curriculum edges is not the same as disabling all graph-based retrieval.

### 7.4 Test learned embeddings separately

If a learned embedding model is evaluated, report it as a separate
baseline with the model, embedding configuration, indexing cost, and
inference cost. Keep the deterministic dense-hash baseline for
reproducibility.

### 7.5 Keep general and educational evaluations separate

LoCoMo should remain a general conversational-memory retrieval
benchmark. EviLearn's educational claims require learner-specific data,
independent relevance labels, and downstream tutor or learning tasks.

## 8. Recommended next steps

1.  **Preserve this run.** Keep the canonical dataset, output, adapter
    version, EviLearn revision, Node version, machine details, and exact
    command.
2.  **Generate per-query diagnostics.** This is the highest-priority
    next step because aggregate metrics do not explain why the hybrid
    method ties BM25 on three metrics but trails on MRR.
3.  **Run controlled ablations.** Test one retrieval signal at a time
    and measure quality and latency.
4.  **Evaluate a learned embedding baseline separately.** Do not treat
    dense-hash as representative of neural dense retrieval.
5.  **Validate other benchmark adapters.** LongMemEval and
    MemoryAgentBench have different evidence formats and should be
    validated against official data before full evaluation.
6.  **Build an educational evaluation.** Use learner-disjoint and
    chronological splits where possible, independent labels, and
    downstream tutoring tasks.

## 9. Conclusion

The LoCoMo evaluation completed on 1,977 queries and 5,882 turn-level
episodes.

EviLearn-Hybrid achieved Recall@5 of 0.4320, Precision@5 of 0.0975, MRR
of 0.3262, and nDCG@5 of 0.3408, with mean latency of 15.819 ms.

BM25 achieved the same Recall@5, Precision@5, and nDCG@5, a higher MRR
of 0.3470, and a lower mean latency of 4.984 ms.

**Defensible conclusion:** On this LoCoMo retrieval-only evaluation,
EviLearn-Hybrid did not demonstrate an aggregate retrieval-quality
improvement over BM25 and incurred approximately 3.17 times the mean
retrieval latency.

This is a useful external baseline because it exposes a measurable
weakness in the current configuration. The next step should be
query-level error analysis and controlled ablation---not a claim of
superiority or an immediate architecture redesign based only on
aggregate scores.

General conversational evidence retrieval is only one part of learner
memory. Educational claims require educationally relevant datasets,
independent labels, and downstream learning or tutoring evaluations.

------------------------------------------------------------------------

## Appendix A --- Exact reported output

``` text
# LoCoMo — Retrieval evaluation

Episodes: 5882 | Queries: 1977 | k=5 | timed repeats=10

No LLM calls were made. Results evaluate retrieval evidence IDs, not answer generation.

| Method | Recall@5 | Precision@5 | MRR | nDCG@5 | Mean latency (ms) |
|---|---:|---:|---:|---:|---:|
| chronological | 0.0122 | 0.0045 | 0.0173 | 0.0074 | 0.590 |
| bm25 | 0.4320 | 0.0975 | 0.3470 | 0.3408 | 4.984 |
| dense-hash | 0.0961 | 0.0215 | 0.0842 | 0.0680 | 4.480 |
| evilearn-hybrid | 0.4320 | 0.0975 | 0.3262 | 0.3408 | 15.819 |
```

## Appendix B --- Reproduction command (Fish)

Run from the EviLearn-Mem repository root:

``` fish
env TOP_K=5 BENCHMARK_REPEATS=10 node benchmarks/evilearn-external-memory-bench/cli/evaluate.js benchmarks/evilearn-external-memory-bench/data/locomo-canonical.json
```

## Appendix C --- Reporting cautions

When citing this experiment in a thesis, paper, poster, or presentation:

1.  Call it a **retrieval-only LoCoMo evaluation**, not an official
    end-to-end LoCoMo score.
2.  State that 1,977 of 1,986 source questions were evaluated after
    evidence-ID conversion.
3.  State that one conversational turn was represented as one memory
    episode.
4.  Describe dense-hash as a deterministic feature-hash baseline, not a
    learned neural embedding model.
5.  Report that EviLearn-Hybrid tied BM25 on Recall@5, Precision@5, and
    nDCG@5, while trailing it on MRR and latency.
6.  Do not claim statistical significance from the reported point
    estimates.
7.  Do not infer educational learning gains from this general
    conversational-memory benchmark.
