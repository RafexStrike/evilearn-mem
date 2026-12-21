import json
import hashlib
from pathlib import Path

base = Path("benchmark-longtutor/LongTutor/data/XES3G5M")

def read_jsonl(path):
    with path.open(encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]

features = read_jsonl(base / "history_features_lastq.jsonl")
gold = read_jsonl(base / "human_an_updated.jsonl")

def sample_key(sample):
    uid = str(sample.get("uid", ""))
    qinfo = str(sample.get("question_info", ""))
    h = hashlib.sha256(qinfo.encode("utf-8")).hexdigest()
    return f"{uid}||{h}"

matches = 0
mismatches = []

for i, (feature, annotation) in enumerate(zip(features[:1000], gold)):
    expected = annotation.get("_key")
    actual = sample_key(feature)

    if actual == expected:
        matches += 1
    else:
        mismatches.append({
            "index": i,
            "expected": expected,
            "actual": actual
        })

print(f"Generated records: {len(features)}")
print(f"Gold annotations: {len(gold)}")
print(f"Exact identity matches: {matches}/1000")
print(f"Mismatches: {len(mismatches)}")

for item in mismatches[:3]:
    print(json.dumps(item, ensure_ascii=False, indent=2))