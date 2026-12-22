
import argparse
import json
from pathlib import Path

import numpy as np
import pandas as pd
import torch
from PIL import Image
from io import BytesIO
from tqdm import tqdm
from transformers import CLIPModel, CLIPProcessor


ROOT_DIR = Path(__file__).resolve().parents[1]

DATA_DIR = ROOT_DIR / "data" / "raw" / "polyvore" / "data" / "disjoint"
OUTPUT_DIR = ROOT_DIR / "data" / "processed" / "embeddings"

MODEL_NAME = "openai/clip-vit-base-patch32"

BATCH_SIZE = 32
SAVE_EVERY = 500


def get_image_bytes(image_data):
    if isinstance(image_data, dict):
        return image_data.get("bytes")

    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--split",
        choices=["validation", "test"],
        required=True
    )
    args = parser.parse_args()

    split = args.split

    OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

    parquet_path = DATA_DIR / f"{split}.parquet"

    embeddings_path = OUTPUT_DIR / f"{split}_embeddings.npy"
    ids_path = OUTPUT_DIR / f"{split}_item_ids.npy"
    checkpoint_path = OUTPUT_DIR / f"{split}_checkpoint.npz"

    print(f"Loading {split} dataset...")

    df = pd.read_parquet(parquet_path)

    item_ids = df["item_id"].astype(str).to_numpy()
    total = len(df)

    # Load previous checkpoint if available
    embeddings = []
    processed_ids = set()

    if checkpoint_path.exists():
        print("Found checkpoint. Resuming...")

        checkpoint = np.load(checkpoint_path, allow_pickle=False)

        embeddings = list(checkpoint["embeddings"])
        saved_ids = checkpoint["item_ids"].astype(str)

        processed_ids = set(saved_ids.tolist())

        print(f"Already processed: {len(processed_ids)} images")

    elif embeddings_path.exists() and ids_path.exists():
        print("Found completed embedding files. Nothing to do.")
        return

    device = "cuda" if torch.cuda.is_available() else "cpu"

    print(f"Using device: {device}")
    print(f"Batch size: {BATCH_SIZE}")

    processor = CLIPProcessor.from_pretrained(MODEL_NAME)
    model = CLIPModel.from_pretrained(MODEL_NAME)

    model.to(device)
    model.eval()

    pending_images = []
    pending_ids = []

    def save_checkpoint():
        if not embeddings:
            return

        np.savez_compressed(
            checkpoint_path,
            embeddings=np.asarray(embeddings, dtype=np.float32),
            item_ids=np.asarray(
                [x for x in item_ids if x in processed_ids],
                dtype=str
            )
        )

        print(f"\nCheckpoint saved: {len(embeddings)} images")

    def process_batch():
        if not pending_images:
            return

        inputs = processor(
            images=pending_images,
            return_tensors="pt"
        )

        inputs = {
            key: value.to(device)
            for key, value in inputs.items()
        }

        with torch.inference_mode():
            features = model.get_image_features(**inputs)
            features = features / features.norm(
                p=2,
                dim=-1,
                keepdim=True
            )

        batch_embeddings = features.cpu().numpy().astype(np.float32)

        for item_id, embedding in zip(
            pending_ids,
            batch_embeddings
        ):
            embeddings.append(embedding)
            processed_ids.add(item_id)

        pending_images.clear()
        pending_ids.clear()

    print("Extracting embeddings...")

    progress = tqdm(total=total, initial=len(processed_ids))

    for row in df.itertuples(index=False):
        item_id = str(row.item_id)

        if item_id in processed_ids:
            continue

        image_bytes = get_image_bytes(row.image)

        if image_bytes is None:
            print(f"\nSkipping image without bytes: {item_id}")
            progress.update(1)
            continue

        try:
            image = Image.open(BytesIO(image_bytes)).convert("RGB")

            pending_images.append(image)
            pending_ids.append(item_id)

            if len(pending_images) >= BATCH_SIZE:
                process_batch()

            if len(embeddings) > 0 and len(embeddings) % SAVE_EVERY == 0:
                save_checkpoint()

        except Exception as error:
            print(f"\nError processing {item_id}: {error}")

        progress.update(1)

    process_batch()
    progress.close()

    save_checkpoint()

    # Save final files in the same order as processed IDs
    final_ids = np.asarray(
        [x for x in item_ids if x in processed_ids],
        dtype=str
    )

    embedding_lookup = {
        item_id: embedding
        for item_id, embedding in zip(
            final_ids,
            embeddings
        )
    }

    final_embeddings = np.stack(
        [embedding_lookup[item_id] for item_id in final_ids]
    ).astype(np.float32)

    np.save(embeddings_path, final_embeddings)
    np.save(ids_path, final_ids)

    checkpoint_path.unlink(missing_ok=True)

    print("\nExtraction completed!")
    print("Embeddings shape:", final_embeddings.shape)
    print("Item IDs shape:", final_ids.shape)
    print("Saved to:", embeddings_path)


if __name__ == "__main__":
    main()
