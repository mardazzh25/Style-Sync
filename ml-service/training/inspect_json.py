
import json
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parent.parent
DATASET_DIR = PROJECT_ROOT / "data" / "raw" / "polyvore"

FILES = [
    "disjoint/train.json",
    "disjoint/valid.json",
    "disjoint/test.json",
    "disjoint/fill_in_blank_train.json",
    "disjoint/fill_in_blank_valid.json",
    "disjoint/fill_in_blank_test.json",
    "polyvore_item_metadata.json",
    "polyvore_outfit_titles.json",
]

def inspect_value(value, depth=0):
    indent = " " * depth

    if isinstance(value, dict):
        print(indent + "Type: dict")
        print(indent + "Keys:", list(value.keys())[:15])

        for key, item in list(value.items())[:2]:
            print(indent + f"Contoh key: {key}")
            inspect_value(item, depth + 4)

    elif isinstance(value, list):
        print(indent + f"Type: list | Length: {len(value)}")

        if value:
            inspect_value(value[0], depth + 4)

    else:
        print(indent + f"Type: {type(value).__name__}")
        print(indent + "Value:", repr(value)[:180])


for filename in FILES:
    path = DATASET_DIR / filename

    print("\n" + "=" * 65)
    print("FILE:", filename)

    if not path.exists():
        print("File tidak ditemukan")
        continue

    with open(path, "r", encoding="utf-8") as file:
        data = json.load(file)

    inspect_value(data)
