# Experiment notes

The runner currently executes one fixed configuration. For a controlled follow-up:

1. Run the default five timed repeats.
2. Repeat with `BENCHMARK_REPEATS=20` on an otherwise idle machine.
3. Compare full hybrid against `full-hybrid-no-curriculum-edges`.
4. Inspect per-query rows before interpreting aggregate means.
5. Keep the dataset and relevance labels fixed when comparing code revisions.

Do not tune weights on this same query set and then report the tuned score as an independent test result.
