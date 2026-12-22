
import json
import random
from pathlib import Path

import numpy as np
import torch
from torch import nn
from torch.utils.data import TensorDataset, DataLoader

from sklearn.model_selection import GroupShuffleSplit
from sklearn.metrics import (
    accuracy_score,
    precision_score,
    recall_score,
    f1_score,
    roc_auc_score,
)

import sys
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.compatibility_model import OutfitCompatibilityMLP


# ==================================================
# CONFIGURATION
# ==================================================

SEED = 42
BATCH_SIZE = 256
EPOCHS = 40
LEARNING_RATE = 0.001
PATIENCE = 6

ROOT = Path(__file__).resolve().parents[1]
DATA_DIR = ROOT / "data/processed/training_dataset"
MODEL_DIR = ROOT / "models"

MODEL_DIR.mkdir(parents=True, exist_ok=True)

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")


# ==================================================
# REPRODUCIBILITY
# ==================================================

random.seed(SEED)
np.random.seed(SEED)
torch.manual_seed(SEED)

if torch.cuda.is_available():
    torch.cuda.manual_seed_all(SEED)


# ==================================================
# LOAD DATA
# ==================================================

print(f"Device: {DEVICE}")
print("Loading dataset...")

X = np.load(DATA_DIR / "X_train.npy").astype(np.float32)
y = np.load(DATA_DIR / "y_train.npy").astype(np.float32)
groups = np.load(DATA_DIR / "group_ids.npy").astype(str)

if not (len(X) == len(y) == len(groups)):
    raise ValueError("Jumlah X, y, dan group IDs tidak cocok.")

if X.shape[1] != 1024:
    raise ValueError(f"Expected 1024 features, got {X.shape[1]}")

print("X:", X.shape)
print("y:", y.shape)
print("Unique outfits:", len(np.unique(groups)))


# ==================================================
# GROUP-AWARE SPLIT
# 80% train, 10% validation, 10% test
# ==================================================

split_1 = GroupShuffleSplit(
    n_splits=1,
    test_size=0.20,
    random_state=SEED
)

train_idx, temp_idx = next(
    split_1.split(X, y, groups)
)

X_train, y_train = X[train_idx], y[train_idx]
X_temp, y_temp = X[temp_idx], y[temp_idx]
groups_temp = groups[temp_idx]

split_2 = GroupShuffleSplit(
    n_splits=1,
    test_size=0.50,
    random_state=SEED
)

val_relative_idx, test_relative_idx = next(
    split_2.split(X_temp, y_temp, groups_temp)
)

X_val = X_temp[val_relative_idx]
y_val = y_temp[val_relative_idx]

X_test = X_temp[test_relative_idx]
y_test = y_temp[test_relative_idx]

train_groups = set(groups[train_idx])
val_groups = set(groups_temp[val_relative_idx])
test_groups = set(groups_temp[test_relative_idx])

assert train_groups.isdisjoint(val_groups)
assert train_groups.isdisjoint(test_groups)
assert val_groups.isdisjoint(test_groups)

print("\nDataset split:")
print("Train:", X_train.shape)
print("Validation:", X_val.shape)
print("Test:", X_test.shape)


# ==================================================
# PYTORCH DATALOADERS
# ==================================================

def make_loader(features, labels, shuffle):
    dataset = TensorDataset(
        torch.from_numpy(features),
        torch.from_numpy(labels).unsqueeze(1)
    )

    return DataLoader(
        dataset,
        batch_size=BATCH_SIZE,
        shuffle=shuffle,
        num_workers=0
    )


train_loader = make_loader(X_train, y_train, True)
val_loader = make_loader(X_val, y_val, False)
test_loader = make_loader(X_test, y_test, False)


# ==================================================
# MODEL
# ==================================================

model = OutfitCompatibilityMLP(input_dim=1024).to(DEVICE)

criterion = nn.BCEWithLogitsLoss()

optimizer = torch.optim.Adam(
    model.parameters(),
    lr=LEARNING_RATE,
    weight_decay=1e-5
)


# ==================================================
# EVALUATION FUNCTION
# ==================================================

def evaluate_loss(loader):
    model.eval()
    total_loss = 0.0
    total_samples = 0

    with torch.no_grad():
        for features, labels in loader:
            features = features.to(DEVICE)
            labels = labels.to(DEVICE)

            logits = model(features)
            loss = criterion(logits, labels)

            total_loss += loss.item() * len(features)
            total_samples += len(features)

    return total_loss / total_samples


def predict(loader):
    model.eval()

    all_labels = []
    all_probabilities = []

    with torch.no_grad():
        for features, labels in loader:
            features = features.to(DEVICE)

            logits = model(features)
            probabilities = torch.sigmoid(logits)

            all_labels.extend(labels.numpy().ravel())
            all_probabilities.extend(
                probabilities.cpu().numpy().ravel()
            )

    return (
        np.asarray(all_labels, dtype=np.int32),
        np.asarray(all_probabilities)
    )


def calculate_metrics(loader):
    labels, probabilities = predict(loader)
    predictions = (probabilities >= 0.5).astype(int)

    return {
        "accuracy": float(accuracy_score(labels, predictions)),
        "precision": float(
            precision_score(labels, predictions, zero_division=0)
        ),
        "recall": float(
            recall_score(labels, predictions, zero_division=0)
        ),
        "f1": float(
            f1_score(labels, predictions, zero_division=0)
        ),
        "roc_auc": float(
            roc_auc_score(labels, probabilities)
        ),
    }


# ==================================================
# TRAINING LOOP + EARLY STOPPING
# ==================================================

best_val_loss = float("inf")
best_epoch = 0
epochs_without_improvement = 0

best_model_path = MODEL_DIR / "best_compatibility_mlp.pt"

print("\nStarting training...")

for epoch in range(1, EPOCHS + 1):
    model.train()

    total_train_loss = 0.0
    total_samples = 0

    for features, labels in train_loader:
        features = features.to(DEVICE)
        labels = labels.to(DEVICE)

        optimizer.zero_grad()

        logits = model(features)
        loss = criterion(logits, labels)

        loss.backward()
        optimizer.step()

        total_train_loss += loss.item() * len(features)
        total_samples += len(features)

    train_loss = total_train_loss / total_samples
    val_loss = evaluate_loss(val_loader)

    print(
        f"Epoch {epoch:02d}/{EPOCHS} | "
        f"Train Loss: {train_loss:.4f} | "
        f"Val Loss: {val_loss:.4f}"
    )

    if val_loss < best_val_loss:
        best_val_loss = val_loss
        best_epoch = epoch
        epochs_without_improvement = 0

        torch.save(
            {
                "model_state_dict": model.state_dict(),
                "input_dim": 1024,
                "best_epoch": best_epoch,
                "validation_loss": best_val_loss,
            },
            best_model_path
        )

    else:
        epochs_without_improvement += 1

    if epochs_without_improvement >= PATIENCE:
        print("Early stopping triggered.")
        break


# ==================================================
# FINAL TEST EVALUATION
# ==================================================

checkpoint = torch.load(
    best_model_path,
    map_location=DEVICE,
    weights_only=True
)

model.load_state_dict(checkpoint["model_state_dict"])

test_metrics = calculate_metrics(test_loader)

print("\n========== FINAL TEST METRICS ==========")
print("Best epoch:", best_epoch)

for metric, value in test_metrics.items():
    print(f"{metric.upper()}: {value:.4f}")


# ==================================================
# SAVE METRICS
# ==================================================

results = {
    "model": "OutfitCompatibilityMLP",
    "input_dim": 1024,
    "best_epoch": best_epoch,
    "best_validation_loss": best_val_loss,
    "test_metrics": test_metrics,
    "split": {
        "train_samples": int(len(X_train)),
        "validation_samples": int(len(X_val)),
        "test_samples": int(len(X_test)),
        "group_based": True,
        "seed": SEED,
    },
    "negative_sampling": "synthetic same-category item replacement",
}

with open(
    MODEL_DIR / "training_metrics.json",
    "w",
    encoding="utf-8"
) as file:
    json.dump(results, file, indent=4)

print("\nModel saved:", best_model_path)
print("Metrics saved:", MODEL_DIR / "training_metrics.json")
print("Training completed.")
