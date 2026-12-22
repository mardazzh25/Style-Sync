
from huggingface_hub import snapshot_download
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_ROOT / "data" / "raw" / "polyvore"

DATASET_DIR.mkdir(parents=True, exist_ok=True)

print("Mulai mengunduh Polyvore Disjoint Dataset...")

snapshot_download(
    repo_id="mvasil/polyvore-outfits",
    repo_type="dataset",
    local_dir=str(DATASET_DIR),
    allow_patterns=[
        "data/disjoint/*",
        "disjoint/*",
        "polyvore_item_metadata.json",
        "polyvore_outfit_titles.json",
        "categories.csv",
        "README.md",
    ],
)

print("\nDownload selesai!")
print("Lokasi dataset:", DATASET_DIR)
