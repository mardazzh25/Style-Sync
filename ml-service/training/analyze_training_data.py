
import json
import numpy as np
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data/processed/training_dataset"

X = np.load(DATA_DIR / "X_train.npy", mmap_mode="r")
y = np.load(DATA_DIR / "y_train.npy")
groups = np.load(DATA_DIR / "group_ids.npy")

with open(
    ROOT / "data/raw/polyvore/disjoint/train.json",
    "r",
    encoding="utf-8"
) as f:
    outfits = json.load(f)

positive = X[y == 1]
negative = X[y == 0]

print("========== DATASET ANALYSIS ==========")
print("Total samples:", len(y))
print("Unique outfits:", len(np.unique(groups)))
print("Positive samples:", len(positive))
print("Negative samples:", len(negative))
print("Feature dimension:", X.shape[1])

print("\n========== FEATURE STATISTICS ==========")
print("Positive mean:", float(positive.mean()))
print("Negative mean:", float(negative.mean()))
print("Positive std:", float(positive.std()))
print("Negative std:", float(negative.std()))

positive_norm = np.linalg.norm(positive, axis=1)
negative_norm = np.linalg.norm(negative, axis=1)

print("\n========== FEATURE NORMS ==========")
print("Positive average norm:", float(positive_norm.mean()))
print("Negative average norm:", float(negative_norm.mean()))

print("\n========== OUTFIT STRUCTURE ==========")
item_counts = [
    len(outfit.get("items", []))
    for outfit in outfits
]

print("Total original outfits:", len(item_counts))
print("Average items per outfit:", float(np.mean(item_counts)))
print("Minimum items:", min(item_counts))
print("Maximum items:", max(item_counts))

print("\nAnalysis completed.")
