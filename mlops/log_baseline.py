import argparse, json
from pathlib import Path
import mlflow

p = argparse.ArgumentParser()
p.add_argument("--name", required=True)
p.add_argument("--model", required=True)
p.add_argument("--metrics", required=True)   # training_metrics.json
p.add_argument("--manifest", required=True)
p.add_argument("--version", required=True)
a = p.parse_args()

with open(a.manifest, encoding="utf-8-sig") as f:
    manifest = json.load(f)
with open(a.metrics, encoding="utf-8-sig") as f:
    data = json.load(f)
m = data["test_metrics"]

mlflow.set_tracking_uri("http://localhost:5000")
mlflow.set_experiment("StyleSync AI")

with mlflow.start_run(run_name=a.name):
    mlflow.log_param("model_version", a.version)
    mlflow.log_param("encoder", manifest["model_encoder"])
    mlflow.log_param("dataset_version", manifest["dataset_version"])
    mlflow.log_param("negative_sampling", data.get("negative_sampling", ""))
    mlflow.log_param("best_epoch", data.get("best_epoch", ""))
    for k in ["accuracy", "precision", "recall", "f1", "roc_auc"]:
        if k in m:
            mlflow.log_metric(k, m[k])
    mlflow.log_artifact(a.model, artifact_path="model")
    mlflow.log_artifact(a.metrics, artifact_path="metrics")
    mlflow.log_artifact(a.manifest, artifact_path="dataset")
    print("Run ID:", mlflow.active_run().info.run_id)