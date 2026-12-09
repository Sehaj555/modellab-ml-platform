"""
Spot-Demo Script for ModelLab Python SDK
========================================
Logs a complete, realistic ML workflow (project, two CSV dataset versions with
real missing-value & feature drift, two experiments, three runs with metrics,
parameters, confusion matrices, and model checkpoints) directly to your live
ModelLab deployment in one command.

Usage (from repo root):
    pip install "git+https://github.com/Sehaj555/modellab-ml-platform.git#subdirectory=sdk"
    python sdk/examples/live_demo.py --api-key "mlk_YOUR_KEY"

Or interactively (prompts for your API key if MODELLAB_API_KEY is not set):
    python sdk/examples/live_demo.py
"""

from __future__ import annotations

import argparse
import os
import sys
import tempfile
import time
from pathlib import Path

# Allow running directly from the cloned repo even if `pip install -e ./sdk` was skipped
_SDK_DIR = Path(__file__).resolve().parents[1]
if str(_SDK_DIR) not in sys.path:
    sys.path.insert(0, str(_SDK_DIR))

from modellab import ModelLab  # noqa: E402

DEFAULT_API_URL = "https://modellab-api.onrender.com/api/v1"
DEFAULT_WEB_URL = "https://modellab-web.onrender.com"

CSV_V1 = """tenure_months,monthly_charge,support_tickets,plan_tier,churn
24,49.5,0,basic,0
36,54.0,1,standard,0
42,62.0,0,standard,0
18,45.0,1,basic,0
29,51.0,0,basic,0
31,58.0,1,standard,0
48,60.0,0,pro,0
22,47.5,0,basic,0
27,53.0,1,standard,0
39,59.0,0,pro,0
33,55.0,0,standard,0
44,61.0,0,pro,0
6,88.0,4,pro,1
4,92.5,5,pro,1
8,84.0,3,standard,1
3,95.0,6,pro,1
9,81.0,3,standard,1
5,89.0,4,pro,1
7,86.0,4,standard,1
2,97.0,5,pro,1
"""

# V2 introduces higher monthly charges, missing tenure values, and increased churn class ratio
CSV_V2 = """tenure_months,monthly_charge,support_tickets,plan_tier,churn
20,69.0,2,standard,0
,74.5,1,standard,0
30,78.0,1,pro,0
14,66.0,2,basic,0
,71.0,1,standard,0
25,73.0,2,standard,0
35,76.0,1,pro,0
19,68.5,2,basic,0
3,112.0,6,pro,1
,118.5,5,pro,1
5,109.0,4,pro,1
2,124.0,7,pro,1
6,105.0,4,standard,1
,116.0,5,pro,1
4,119.0,6,pro,1
8,101.0,4,standard,1
1,128.0,7,pro,1
5,114.0,5,pro,1
,121.0,6,pro,1
3,115.0,5,pro,1
"""


def run_demo(
    api_key: str,
    base_url: str = DEFAULT_API_URL,
    project_name: str = "Customer Churn Intelligence",
    sleep_seconds: float = 0.6,
    http_client=None,
) -> dict:
    client = ModelLab(
        api_key=api_key,
        base_url=base_url,
        timeout=60.0,
        max_retries=3,
        http_client=http_client,
    )

    try:
        print(f"\n[1/6] Authenticating against {client.base_url} ...")
        me = client.whoami()
        print(f"      Signed in as: {me['email']} (user #{me['id']})")

        print(f"[2/6] Initializing project '{project_name}' ...")
        project = client.get_or_create_project(
            project_name,
            description="End-to-end churn prediction study across architectures & dataset drift.",
        )
        project_id = int(project["id"])
        print(f"      Project ready: id={project_id}")

        print("[3/6] Uploading CSV Dataset v1 (clean) and v2 (drifted + missing values) ...")
        dataset = client.get_or_create_dataset(
            project_id,
            name="customer_churn_csv",
            description="Telecom subscriber churn snapshots",
        )
        dataset_id = int(dataset["id"])

        with tempfile.TemporaryDirectory() as tmpdir:
            v1_path = Path(tmpdir) / "churn_v1.csv"
            v2_path = Path(tmpdir) / "churn_v2.csv"
            v1_path.write_text(CSV_V1, encoding="utf-8")
            v2_path.write_text(CSV_V2, encoding="utf-8")

            ver1 = client.upload_dataset_version(
                project_id,
                dataset_id,
                v1_path,
                change_description="v1: clean baseline cohort (20 rows, 0 missing)",
            )
            ver2 = client.upload_dataset_version(
                project_id,
                dataset_id,
                v2_path,
                change_description="v2: Q4 cohort with higher charges, missing tenure, and class shift",
            )
        print(f"      Uploaded v{ver1['version_number']} (id={ver1['id']}) & v{ver2['version_number']} (id={ver2['id']})")

        print("[4/6] Logging Experiment 1: 'Baseline Ensembles' (RandomForest on v1) ...")
        exp_base = client.create_experiment(
            project_id=project_id,
            name="Baseline Ensembles",
            description="Interpretable baseline classifiers on v1 cohort",
        )
        with exp_base.start_run(
            model_name="RandomForestClassifier",
            dataset_version_id=int(ver1["id"]),
            task_type="classification",
        ) as r1:
            r1.log_params({"n_estimators": 100, "max_depth": 8, "seed": 42})
            if sleep_seconds > 0:
                time.sleep(sleep_seconds)
            r1.log_metrics({
                "accuracy": 0.90,
                "f1_score": 0.88,
                "precision": 0.91,
                "recall": 0.85,
                "val_loss": 0.24,
                "train_loss": 0.18,
            })
            r1.log_confusion_matrix(["Retained", "Churned"], [[11, 1], [1, 7]])
            r1.log_model_version("v1.0", file_path="models/rf_churn_v1.pkl")
        print(f"      Completed Run #{r1.id} (accuracy=90.00%)")

        print("[5/6] Logging Experiment 2: 'XGBoost Tuning & Drift Check' (v1 vs v2) ...")
        exp_xgb = client.create_experiment(
            project_id=project_id,
            name="XGBoost Tuning & Drift",
            description="Evaluating boosted trees across clean v1 and drifted v2 data",
        )
        with exp_xgb.start_run(
            model_name="XGBoost",
            dataset_version_id=int(ver1["id"]),
            task_type="classification",
        ) as r2:
            r2.log_params({"learning_rate": 0.05, "max_depth": 6, "n_estimators": 150, "seed": 42})
            if sleep_seconds > 0:
                time.sleep(sleep_seconds)
            r2.log_metrics({
                "accuracy": 0.94,
                "f1_score": 0.93,
                "precision": 0.95,
                "recall": 0.91,
                "val_loss": 0.16,
                "train_loss": 0.11,
            })
            r2.log_confusion_matrix(["Retained", "Churned"], [[12, 0], [1, 7]])
            r2.log_model_version("v2.0", file_path="models/xgb_churn_v2.json")
        print(f"      Completed Run #{r2.id} on v{ver1['version_number']} (accuracy=94.00%)")

        with exp_xgb.start_run(
            model_name="XGBoost",
            dataset_version_id=int(ver2["id"]),
            task_type="classification",
        ) as r3:
            r3.log_params({"learning_rate": 0.12, "max_depth": 10, "n_estimators": 200, "seed": 42})
            if sleep_seconds > 0:
                time.sleep(sleep_seconds)
            r3.log_metrics({
                "accuracy": 0.80,
                "f1_score": 0.78,
                "precision": 0.81,
                "recall": 0.75,
                "val_loss": 0.41,
                "train_loss": 0.29,
            })
            r3.log_confusion_matrix(["Retained", "Churned"], [[9, 3], [2, 6]])
            r3.log_model_version("v2.1-drifted", file_path="models/xgb_churn_v2_drifted.json")
        print(f"      Completed Run #{r3.id} on v{ver2['version_number']} (accuracy=80.00%)")

        print("\n[6/6] Spot Demo Complete! Open these pages in your browser:")
        print(f"      • Orbital Universe : {DEFAULT_WEB_URL}/projects/{project_id}")
        print(f"      • Run Details (CM) : {DEFAULT_WEB_URL}/projects/{project_id}/experiments/{exp_xgb.id}/runs/{r3.id}")
        print(f"      • Dataset Drift    : {DEFAULT_WEB_URL}/datasets")
        print(f"      • Intelligence Hub : {DEFAULT_WEB_URL}/intelligence?projectId={project_id}\n")

        return {
            "project_id": project_id,
            "dataset_id": dataset_id,
            "version_ids": [ver1["id"], ver2["id"]],
            "run_ids": [r1.id, r2.id, r3.id],
        }
    finally:
        client.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Run an end-to-end ModelLab SDK spot demo.")
    parser.add_argument("--api-key", default=os.getenv("MODELLAB_API_KEY", ""), help="Personal ModelLab API key (mlk_...)")
    parser.add_argument("--url", default=os.getenv("MODELLAB_BASE_URL", DEFAULT_API_URL), help="ModelLab API base URL")
    parser.add_argument("--project", default="Customer Churn Intelligence", help="Project name to create or reuse")
    args = parser.parse_args()

    api_key = args.api_key.strip()
    if not api_key:
        api_key = input("Paste your ModelLab API key (mlk_... from Settings -> API Keys): ").strip()
    if not api_key:
        print("Error: An API key is required.")
        sys.exit(1)

    run_demo(api_key=api_key, base_url=args.url, project_name=args.project)


if __name__ == "__main__":
    main()
