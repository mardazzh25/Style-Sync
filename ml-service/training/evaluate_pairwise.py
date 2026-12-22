
import json
import random
from pathlib import Path
from collections import defaultdict

import numpy as np
import torch
from tqdm import tqdm

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ranking_model import OutfitRankingMLP


ROOT = Path(__file__).resolve().parents[1]

VALID_JSON = ROOT / "data/raw/polyvore/disjoint/valid.json"
METADATA_JSON = ROOT / "data/raw/polyvore/polyvore_item_metadata.json"

EMBEDDINGS_PATH = ROOT / "data/processed/embeddings/validation_embeddings.npy"
ITEM_IDS_PATH = ROOT / "data/processed/embeddings/validation_item_ids.npy"

CHECKPOINT_PATH = ROOT / "models/pairwise/best_pairwise_mlp.pt"
OUTPUT_PATH = ROOT / "models/pairwise/validation_metrics.json"

SEED = 42
NEGATIVES_PER_OUTFIT = 9
MAX_OUTFITS = None  # None = gunakan semua outfit validation


def get_category(metadata, item_id):
    item = metadata.get(str(item_id), {})

    category = item.get("semantic_category")

    if category:
        return str(category)

    categories = item.get("catgeories", [])

    if isinstance(categories, list) and categories:
        return str(categories[0])

    return None


def build_feature(item_embeddings):
    """
    Menghasilkan fitur 1024 dimensi:
    512 mean pooling + 512 max pooling.
    """
    vectors = np.stack(item_embeddings).astype(np.float32)

    mean_pool = vectors.mean(axis=0)
    max_pool = vectors.max(axis=0)

    return np.concatenate([mean_pool, max_pool]).astype(np.float32)


def dcg_at_k(relevances, k):
    relevances = np.asarray(relevances[:k], dtype=np.float32)

    if len(relevances) == 0:
        return 0.0

    discounts = np.log2(np.arange(2, len(relevances) + 2))

    return float(np.sum((2 ** relevances - 1) / discounts))


def main():
    random.seed(SEED)
    np.random.seed(SEED)
    torch.manual_seed(SEED)

    print("Loading validation data...")

    with open(VALID_JSON, "r", encoding="utf-8") as file:
        outfits = json.load(file)

    with open(METADATA_JSON, "r", encoding="utf-8") as file:
        metadata = json.load(file)

    embeddings = np.load(EMBEDDINGS_PATH)
    item_ids = np.load(ITEM_IDS_PATH).astype(str)

    embedding_lookup = {
        item_id: embedding
        for item_id, embedding in zip(item_ids, embeddings)
    }

    print("Loaded embeddings:", len(embedding_lookup))
    print("Loaded outfits:", len(outfits))

    # Group validation items by semantic category.
    category_pool = defaultdict(list)

    for item_id in embedding_lookup:
        category = get_category(metadata, item_id)

        if category:
            category_pool[category].append(item_id)

    print("Available categories:", len(category_pool))

    # Load trained pairwise model.
    checkpoint = torch.load(
        CHECKPOINT_PATH,
        map_location="cpu",
        weights_only=False
    )

    model = OutfitRankingMLP(
        input_dim=checkpoint.get("input_dim", 1024)
    )

    model.load_state_dict(checkpoint["model_state_dict"])
    model.eval()

    print("Pairwise model loaded.")
    print("Generating evaluation candidates...")

    if MAX_OUTFITS is not None:
        outfits = outfits[:MAX_OUTFITS]

    pairwise_correct = 0
    pairwise_total = 0

    ndcg_scores = []
    precision_scores = []
    recall_scores = []

    skipped = 0

    with torch.inference_mode():
        for outfit in tqdm(outfits):
            original_items = [
                str(item["item_id"])
                for item in outfit["items"]
            ]

            # Keep only outfits with complete embeddings.
            if (
                len(original_items) < 2
                or not all(x in embedding_lookup for x in original_items)
            ):
                skipped += 1
                continue

            positive_feature = build_feature([
                embedding_lookup[x]
                for x in original_items
            ])

            positive_score = model(
                torch.tensor(positive_feature).unsqueeze(0)
            ).item()

            candidate_scores = [positive_score]

            # Generate negative outfits by replacing one item
            # with another item from the same semantic category.
            for _ in range(NEGATIVES_PER_OUTFIT):
                negative_items = original_items.copy()

                replace_index = random.randrange(len(original_items))
                original_id = original_items[replace_index]

                category = get_category(metadata, original_id)

                if not category:
                    continue

                possible_replacements = [
                    x for x in category_pool.get(category, [])
                    if x not in original_items
                ]

                if not possible_replacements:
                    continue

                replacement_id = random.choice(possible_replacements)
                negative_items[replace_index] = replacement_id

                negative_feature = build_feature([
                    embedding_lookup[x]
                    for x in negative_items
                ])

                negative_score = model(
                    torch.tensor(negative_feature).unsqueeze(0)
                ).item()

                candidate_scores.append(negative_score)

                pairwise_total += 1

                if positive_score > negative_score:
                    pairwise_correct += 1

            # Need at least one negative candidate.
            if len(candidate_scores) < 2:
                skipped += 1
                continue

            # Original outfit is the only relevant candidate.
            ranking = np.argsort(candidate_scores)[::-1]
            relevance = np.zeros(len(candidate_scores))
            relevance[0] = 1.0

            ranked_relevance = relevance[ranking]

            # NDCG@5
            actual_dcg = dcg_at_k(ranked_relevance, 5)
            ideal_dcg = 1.0

            ndcg_scores.append(actual_dcg / ideal_dcg)

            # Precision@5 and Recall@5
            top_k = min(5, len(ranking))
            relevant_in_top_k = int(ranked_relevance[:top_k].sum())

            precision_scores.append(relevant_in_top_k / 5)
            recall_scores.append(float(relevant_in_top_k))

    if not ndcg_scores:
        raise RuntimeError(
            "No valid evaluation outfits. Check embedding IDs and metadata."
        )

    pairwise_accuracy = (
        pairwise_correct / pairwise_total
        if pairwise_total > 0 else 0.0
    )

    metrics = {
        "evaluation": "official_validation_with_synthetic_negatives",
        "seed": SEED,
        "outfits_evaluated": len(ndcg_scores),
        "outfits_skipped": skipped,
        "negatives_per_outfit": NEGATIVES_PER_OUTFIT,
        "pairwise_accuracy": float(pairwise_accuracy),
        "ndcg_at_5": float(np.mean(ndcg_scores)),
        "precision_at_5": float(np.mean(precision_scores)),
        "recall_at_5": float(np.mean(recall_scores))
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)

    with open(OUTPUT_PATH, "w", encoding="utf-8") as file:
        json.dump(metrics, file, indent=4)

    print("\n========== VALIDATION RESULTS ==========")

    for key, value in metrics.items():
        print(f"{key}: {value}")

    print("\nSaved to:", OUTPUT_PATH)


if __name__ == "__main__":
    main()
