
import sys
from pathlib import Path

import torch
import numpy as np

PROJECT_ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(PROJECT_ROOT))

from app.compatibility_model import OutfitCompatibilityMLP


def main():

    # Inisialisasi model
    model = OutfitCompatibilityMLP(input_dim=1536)
    model.eval()

    # Buat dummy embedding untuk tiga item pakaian
    top = np.load(
        PROJECT_ROOT / "data/processed/test_embedding.npy"
    )

    bottom = np.random.randn(512).astype(np.float32)
    shoes = np.random.randn(512).astype(np.float32)

    # Normalisasi embedding
    bottom = bottom / np.linalg.norm(bottom)
    shoes = shoes / np.linalg.norm(shoes)

    # Gabungkan tiga embedding
    outfit = np.concatenate([
        top,
        bottom,
        shoes
    ])

    # Konversi menjadi tensor
    input_tensor = torch.tensor(
        outfit,
        dtype=torch.float32
    ).unsqueeze(0)

    # Prediksi
    with torch.no_grad():
        score = model(input_tensor)

    print("MLP test successful!")
    print("Input shape:", input_tensor.shape)
    print("Output shape:", score.shape)
    print("Compatibility score:", score.item())


if __name__ == "__main__":
    main()
