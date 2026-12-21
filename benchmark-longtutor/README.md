# LongTutor benchmark integration for EviLearn-Mem

This folder adds a reproducible **integration harness** for the released LongTutor benchmark. It is designed to sit at `benchmark-longtutor/` in the EviLearn-Mem repository. It does not modify production code.

## Important distinction

LongTutor is not only a memory-retrieval benchmark. Its official evaluation has three tasks: (1) historical evidence acquisition, (2) knowledge-state diagnosis, and (3) adaptive teaching action. The official evaluator checks three memory answers, diagnosis correctness (including an LLM semantic judge), and teaching-content quality (LLM judge plus ROUGE-L). This package currently connects EviLearn's actual event ingestion, belief state, hybrid retrieval, and rule-based policy to LongTutor histories. It produces a **deterministic diagnostic**, not the official full LongTutor score. In particular, the memory overlap check here is a proxy, not the official semantic answer judge; the diagnosis heuristic is not a faithful replacement for expert diagnosis; and content quality is not scored. Do not report these numbers as LongTutor benchmark results.

## 1. Get the official data

Clone the authors' repository outside this folder and follow its license/terms:

```bash
git clone https://github.com/liano3/LongTutor.git /path/to/LongTutor
```

For the human-annotated gold evaluation, use these released files:

- `data/XES3G5M/history_features_lastq.jsonl`
- `data/XES3G5M/human_an_updated.jsonl`

The authors state that the first 1,000 XES3G5M history-feature rows correspond to the 1,000 gold annotations. The runner joins by `_key`, rather than relying on row order. The released sequence length is 200: current question plus preceding 199 interactions. The repository README notes that the paper's `L=100` statement is a typo; follow released code/data.

## 2. Run

From the EviLearn repository root (Node.js 22+):

```bash
node benchmark-longtutor/runners/run.js \
  --input /path/to/LongTutor/data/XES3G5M/history_features_lastq.jsonl \
  --gold /path/to/LongTutor/data/XES3G5M/human_an_updated.jsonl \
  --out benchmark-longtutor/reports/gold-diagnostic
```

Smoke test on a small subset:

```bash
node benchmark-longtutor/runners/run.js --input /path/to/history_features_lastq.jsonl --gold /path/to/human_an_updated.jsonl --limit 5 --out benchmark-longtutor/reports/smoke
```

No Gemini calls or API key are required. Each LongTutor sample gets an isolated temporary EviLearn store. This prevents one student's memory from leaking into another sample. The runner writes `predictions.jsonl`, `summary.json`, and a run note under the output directory.

## 3. Add root package script

Merge this entry into the root `package.json` `scripts` object. Keep all existing scripts:

```json
"benchmark:longtutor": "node benchmark-longtutor/runners/run.js"
```

## 4. What is integrated

- Historical interaction normalization and ingestion through `MemoryService`.
- Learner-isolated episodic and belief memory.
- EviLearn `RetrievalService` hybrid retrieval for each of the three LongTutor memory queries.
- EviLearn `PolicyService` rule-based teaching-action selection.
- Deterministic summary output and basic evaluator tests.

## 5. Validity limits and next stage

This is the first integration stage. Before making research claims, complete the following:

1. Validate the adapter against actual upstream JSONL rows. The adapter intentionally fails on missing history arrays and supports a small set of field aliases; LongTutor's released history-feature rows may require an explicit schema mapping for their nested feature fields.
2. Reproduce the authors' `eval_ai_tutor.py` prediction schema and `compute_ai_tutor_eval_metrics.py` evaluator exactly. Use the official scripts and prompts as the authority. Do not substitute string overlap for their semantic judge.
3. Build matched baselines: official no-history/LLM baseline, EviLearn retrieval with same model/prompt, and ablations (no graph, no beliefs, no episodic retrieval). Keep the same model, prompt, token budget, and data for all methods.
4. Run only on the 1,000 human-annotated gold examples for primary claims. Keep the 3,166 generated/silver examples separate as secondary scale experiments.
5. Do not tune retrieval weights, prompts, or policy thresholds on the gold test set. Use a separate development split or cross-validation plan.
6. Report all three task metrics separately. For teaching quality, reproduce the official judge dimensions and ROUGE-L tokenization. Include judge model, prompt, temperature, and failure rate.
7. Add learner-/sequence-level confidence intervals and per-label diagnosis results. Avoid treating multiple queries from one sample as independent learners.

## 6. Official references

- Paper: https://aclanthology.org/2026.acl-long.1371/
- Official code and data: https://github.com/liano3/LongTutor
- Official evaluation script: `scripts/compute_ai_tutor_eval_metrics.py`
- Official inference script: `scripts/eval_ai_tutor.py`

The authors' released evaluation computes memory exact match first, then uses an LLM semantic-equivalence judge when exact text differs; diagnosis uses exact match then the same kind of semantic judge; content is graded on history utilization, strategy alignment, coherence, comprehension/difficulty, and ROUGE-L. This package does not claim to reproduce those metrics yet.

### Inspect the upstream schema before the first full run

```bash
node benchmark-longtutor/runners/inspect-schema.js /path/to/LongTutor/data/XES3G5M/history_features_lastq.jsonl
node benchmark-longtutor/runners/inspect-schema.js /path/to/LongTutor/data/XES3G5M/human_an_updated.jsonl
```

If the released row nests its sequence under a field not listed in `adapters/longtutor.js`, add that exact field mapping after inspecting the output. Do not silently infer missing fields.

The adapter includes the released inference script's documented field names `history_info`, `question_info`, `related_history`, and `features`. `history_info` is used as the chronological history. Some released fields are statistical feature summaries rather than raw attempts; the adapter does not convert those summaries into fabricated correct/incorrect events. Rows that do not expose parseable correctness values are skipped during ingestion and remain visible in `historyLength`.
