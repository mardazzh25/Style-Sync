
import argparse
import json
import mlflow
from pathlib import Path
from datetime import datetime

parser = argparse.ArgumentParser()

parser.add_argument("--name", required=True)
parser.add_argument("--model", required=True)
parser.add_argument("--manifest", required=True)
parser.add_argument("--version", required=True)
parser.add_argument("--accuracy", type=float, required=True)
parser.add_argument("--ndcg", type=float, required=True)
parser.add_argument("--precision", type=float, required=True)
parser.add_argument("--recall", type=float, required=True)

args = parser.parse_args()

model_path = Path(args.model)
manifest_path = Path(args.manifest)

if not model_path.exists():
    raise FileNotFoundError("File model tidak ditemukan")

if not manifest_path.exists():
    raise FileNotFoundError("Dataset manifest tidak ditemukan")

with open(manifest_path, "r", encoding="utf-8") as file:
    manifest = json.load(file)

mlflow.set_tracking_uri("http://localhost:5000")
mlflow.set_experiment("StyleSync AI")

with mlflow.start_run(run_name=args.name):

    mlflow.log_param("model_version", args.version)
    mlflow.log_param("encoder", manifest["model_encoder"])
    mlflow.log_param("scorer", manifest["model_scorer"])
    mlflow.log_param("dataset_version", manifest["dataset_version"])
    mlflow.log_param("split_method", manifest["split_method"])
    mlflow.log_param("preprocessing", manifest["preprocessing"])

    mlflow.log_metric("pairwise_accuracy", args.accuracy)
    mlflow.log_metric("ndcg_at_5", args.ndcg)
    mlflow.log_metric("precision_at_5", args.precision)
    mlflow.log_metric("recall_at_5", args.recall)

    mlflow.set_tag("project", "StyleSync AI")
    mlflow.set_tag("model_version", args.version)
    mlflow.set_tag("recorded_at", datetime.now().isoformat())

    mlflow.log_artifact(str(model_path), artifact_path="model")
    mlflow.log_artifact(str(manifest_path), artifact_path="dataset")

    print("Eksperimen berhasil dicatat")
    print("Model:", args.version)
    print("Dataset:", manifest["dataset_version"])
    print("Run ID:", mlflow.active_run().info.run_id)
