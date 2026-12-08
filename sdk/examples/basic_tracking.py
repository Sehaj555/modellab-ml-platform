"""
Minimal example demonstrating the fluent ModelLab Python SDK.

Set MODELLAB_API_KEY and optionally MODELLAB_BASE_URL before running:
    export MODELLAB_API_KEY="mlk_..."
    python sdk/examples/basic_tracking.py
"""

import os
from modellab import ModelLab


def main() -> None:
    client = ModelLab(
        api_key=os.environ["MODELLAB_API_KEY"],
        base_url=os.getenv("MODELLAB_BASE_URL", "http://127.0.0.1:8000/api/v1"),
    )

    experiment = client.create_experiment(
        project="Customer Churn",
        name="XGBoost tuning",
    )

    with experiment.start_run(model_name="XGBoost", task_type="classification") as run:
        run.log_param("learning_rate", 0.05)
        run.log_param("max_depth", 6)
        run.log_dataset("churn_dataset", version="v2")

        # ... train & evaluate your model ...
        run.log_metric("accuracy", 0.89)
        run.log_metric("f1_score", 0.84)
        run.log_confusion_matrix(["Retained", "Churned"], [[84, 6], [9, 41]])
        run.log_model_version("v1.0", file_path="models/xgb_churn_v1.json")

    print("Logged run successfully! Comparison:", experiment.compare_runs())


if __name__ == "__main__":
    main()
