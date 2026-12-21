import json
import hashlib
from pathlib import Path

base = Path("benchmark-longtutor/LongTutor/data/XES3G5M")

def read_jsonl(path):
    with path.open(encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]

features = read_jsonl(base / "history_features_lastq.jsonl")
gold = read_jsonl(base / "human_an_updated.jsonl")

print("First three samples:\n")

for i in range(3):
    feature = features[i]
    annotation = gold[i]

    uid = str(feature.get("uid", ""))
    qinfo = str(feature.get("question_info", ""))
    actual_hash = hashlib.sha256(qinfo.encode("utf-8")).hexdigest()

    expected_key = annotation.get("_key", "")
    expected_uid, _, expected_hash = expected_key.partition("||")

    print(f"--- Sample {i} ---")
    print("Feature UID:", uid)
    print("Gold UID:", expected_uid)
    print("UID matches:", uid == expected_uid)
    print("Expected question hash:", expected_hash)
    print("Actual question hash:", actual_hash)
    print("Question info:")
    print(repr(qinfo))
    print()