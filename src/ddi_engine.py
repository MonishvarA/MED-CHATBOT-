import os
import torch
import joblib
import torch.nn as nn


# ---------------------------------------------------
# DEVICE
# ---------------------------------------------------

device = torch.device("cuda" if torch.cuda.is_available() else "cpu")


# ---------------------------------------------------
# PROJECT ROOT
# ---------------------------------------------------

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
MODEL_DIR = os.path.join(BASE_DIR, "models")


# ---------------------------------------------------
# MODEL FILE PATHS
# ---------------------------------------------------

classifier_path = os.path.join(MODEL_DIR, "ddi_classifier.pt")
embedding_path = os.path.join(MODEL_DIR, "drug_embeddings.pt")
mapping_path = os.path.join(MODEL_DIR, "drug_to_id.pkl")


# ---------------------------------------------------
# LOAD EMBEDDINGS
# ---------------------------------------------------

drug_embeddings = torch.load(embedding_path, map_location=device)

# ensure embeddings tensor
if not isinstance(drug_embeddings, torch.Tensor):
    drug_embeddings = torch.tensor(drug_embeddings, dtype=torch.float32)

drug_embeddings = drug_embeddings.to(device)


# ---------------------------------------------------
# LOAD DRUG MAPPING
# ---------------------------------------------------

drug_to_id_raw = joblib.load(mapping_path)

# normalize dictionary keys
drug_to_id = {k.lower().strip(): v for k, v in drug_to_id_raw.items()}


# ---------------------------------------------------
# MODEL ARCHITECTURE
# ---------------------------------------------------

class InteractionMLP(nn.Module):

    def __init__(self, input_dim=256):
        super().__init__()

        self.model = nn.Sequential(
            nn.Linear(input_dim, 128),
            nn.ReLU(),
            nn.Dropout(0.3),

            nn.Linear(128, 64),
            nn.ReLU(),

            nn.Linear(64, 1),
            nn.Sigmoid()
        )

    def forward(self, x):
        return self.model(x)


# ---------------------------------------------------
# LOAD TRAINED CLASSIFIER
# ---------------------------------------------------

classifier = InteractionMLP().to(device)

classifier.load_state_dict(
    torch.load(classifier_path, map_location=device)
)

classifier.eval()


# ---------------------------------------------------
# PREDICTION FUNCTION
# ---------------------------------------------------

def predict_interaction(drug1, drug2):

    # normalize input
    drug1_clean = drug1.strip().lower()
    drug2_clean = drug2.strip().lower()

    # check if drugs exist
    if drug1_clean not in drug_to_id or drug2_clean not in drug_to_id:
        return {
            "drug1": drug1,
            "drug2": drug2,
            "error": "Drug not found in dataset",
            "risk": "unknown"
        }

    id1 = drug_to_id[drug1_clean]
    id2 = drug_to_id[drug2_clean]

    emb1 = drug_embeddings[id1]
    emb2 = drug_embeddings[id2]

    # build pair feature vector
    pair_vector = torch.cat([
        emb1,
        emb2,
        torch.abs(emb1 - emb2),
        emb1 * emb2
    ]).unsqueeze(0).to(device)

    with torch.no_grad():
        probability = classifier(pair_vector).item()

    risk = "danger" if probability > 0.5 else "safe"

    return {
        "drug1": drug1,
        "drug2": drug2,
        "probability": round(probability, 4),
        "risk": risk
    }