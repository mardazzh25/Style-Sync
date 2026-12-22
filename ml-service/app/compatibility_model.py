
import torch
import torch.nn as nn


class OutfitCompatibilityMLP(nn.Module):
    def __init__(self, input_dim=1024):
        super().__init__()

        self.network = nn.Sequential(
            nn.Linear(input_dim, 512),
            nn.ReLU(),
            nn.Dropout(0.3),

            nn.Linear(512, 256),
            nn.ReLU(),
            nn.Dropout(0.2),

            nn.Linear(256, 64),
            nn.ReLU(),

            # Menghasilkan logit, bukan probabilitas.
            nn.Linear(64, 1)
        )

    def forward(self, x):
        return self.network(x)
