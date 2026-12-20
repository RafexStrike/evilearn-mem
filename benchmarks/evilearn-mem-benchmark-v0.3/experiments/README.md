# v0.3 experiment notes

Recommended protocol:

1. Run the benchmark with the default 10 repeats.
2. Run again with `BENCHMARK_REPEATS=20` or more for a steadier latency estimate.
3. Inspect aggregate results and per-learner / query-family slices together.
4. Investigate every query where the hybrid fails to retrieve a grade-positive episode in the top five.
5. Compare the full hybrid with the curriculum-edge ablation, but do not interpret that ablation as disabling all graph propagation.

Do not tune retrieval weights against this dataset and then present the same results as an unbiased evaluation. If weights or query construction are changed based on observed results, create a separate held-out dataset before making performance claims.

A stronger future study should use independent relevance annotators, learner-disjoint evaluation, chronological constraints, naturally occurring hard negatives, and a downstream tutor-quality or learning-outcome experiment.
