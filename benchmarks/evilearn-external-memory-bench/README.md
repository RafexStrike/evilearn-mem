# EviLearn-Mem external memory benchmark bridge

This package is a **dataset adapter + retrieval-only evaluation harness**. It converts supported public benchmark exports into a canonical format, then evaluates EviLearn-Mem's actual `RetrievalService` against chronological, BM25, and deterministic dense-hash baselines.

It does not modify production source. It makes no LLM calls and requires no API key. The benchmark source data is intentionally not bundled; obtain it from the official repositories and follow their licenses/terms.

## 1. Install into the EviLearn-Mem repository

Extract this directory into:

```text
benchmarks/evilearn-external-memory-bench/
```

The runner imports `../../src/services/retrieval-service.js` and `../../src/core/text.js`, so it must live at that exact relative depth inside the EviLearn-Mem repository. Node.js 22+ is required.

## 2. Obtain benchmark data

- LoCoMo: https://github.com/snap-research/LoCoMo
- LongMemEval: https://github.com/xiaowu0162/LongMemEval
- MemoryAgentBench: https://github.com/HUST-AI-HYZ/MemoryAgentBench

Keep the downloaded originals outside the Git repository if licensing or size requires it. Do not publish private or restricted benchmark files.

## 3. Convert

Run commands from the EviLearn-Mem repository root. Replace paths with the actual downloaded file paths.

```bash
node benchmarks/evilearn-external-memory-bench/cli/convert.js locomo /path/to/locomo.json benchmarks/evilearn-external-memory-bench/data/locomo-canonical.json
node benchmarks/evilearn-external-memory-bench/cli/convert.js longmemeval /path/to/longmemeval.json benchmarks/evilearn-external-memory-bench/data/longmemeval-canonical.json
```

LoCoMo adapter expects the published conversation/QA structure and maps `evidence` dialogue IDs to turns. Questions without resolvable evidence are skipped.

LongMemEval adapter expects question objects with `haystack_sessions` and `answer_session_ids` (or documented equivalent evidence-session fields). **It labels every turn in an evidence session as relevant.** This is a session-level proxy, not exact-turn relevance. Review the converted file and report before interpreting scores.

### MemoryAgentBench

Its task files are task-specific; this package does not pretend there is one universal native schema. First map a selected task into `schemas/memoryagentbench-input.schema.json`, then run:

```bash
node benchmarks/evilearn-external-memory-bench/cli/convert.js memoryagentbench examples/memoryagentbench-normalized.json benchmarks/evilearn-external-memory-bench/data/mab-canonical.json
```

The normalized input requires `memories` and `queries`, and each query must contain explicit `relevant_memory_ids` (or supported equivalent). This evaluates retrieval evidence IDs, not the original end-to-end benchmark score.

## 4. Run retrieval evaluation

```bash
node benchmarks/evilearn-external-memory-bench/cli/evaluate.js benchmarks/evilearn-external-memory-bench/data/locomo-canonical.json
```

Optional settings:

```bash
TOP_K=5 BENCHMARK_REPEATS=10 node benchmarks/evilearn-external-memory-bench/cli/evaluate.js benchmarks/evilearn-external-memory-bench/data/locomo-canonical.json
```

Output is written to `benchmarks/external-memory/reports/` by default. Supply a second argument to change the output directory.

## 5. Methods and metrics

Methods: chronological, BM25, dense-hash, and full EviLearn hybrid. Metrics: Recall@K, Precision@K, MRR, nDCG@K (binary relevance because these datasets provide evidence IDs rather than our v0.x graded 0–3 labels), and mean query latency.

The EviLearn method uses the production retrieval service. The baseline rankers use the repository's production BM25 and deterministic feature-hash embedding helpers. Gemini embeddings and LLM answer generation are disabled. Thus this is a zero-API-cost retrieval evaluation.

## 6. Important validity boundaries

1. This harness does not reproduce official end-to-end benchmark scoring. It evaluates whether retrieved episode/turn evidence matches the dataset's evidence annotations.
2. LoCoMo and LongMemEval evidence labels have different granularities. Do not compare their absolute scores as if they were the same task.
3. A turn is converted into an episode. This preserves evidence granularity but differs from EviLearn's usual interaction-grouped episodes.
4. Each LongMemEval question is treated as its own learner corpus because its supplied haystack is question-specific. This prevents mixing unrelated examples but does not model a persistent shared user across all questions.
5. MemoryAgentBench needs task-specific schema mapping and relevance annotations. The adapter cannot infer missing evidence IDs.
6. The benchmark is not education-specific and cannot demonstrate learning gains.
7. Review canonical JSON, skipped-query counts and evidence mappings manually before reporting results.

## 7. Tests

From this directory:

```bash
node --test
```

The tests validate adapter behavior on small fixtures only; they do not validate compatibility with every revision of the upstream datasets.
