# ModelLab Python SDK

Track ML experiments, hyperparameters, evaluation metrics, confusion matrices, and dataset versions directly from Python training scripts.

## Installation

```bash
pip install -e ./sdk
```

## Quickstart

Generate a personal API key in **ModelLab -> Settings & API Keys**, then log your runs:

```python
from modellab import ModelLab

client = ModelLab(
    api_key="mlk_your_api_key",
    base_url="http://127.0.0.1:8000/api/v1",
)

experiment = client.create_experiment(
    project="Customer Churn",
    name="XGBoost tuning",
)

with experiment.start_run(model_name="XGBoost", task_type="classification") as run:
    run.log_param("learning_rate", 0.05)
    run.log_param("max_depth", 6)
    run.log_metric("accuracy", 0.89)
    run.log_metric("f1_score", 0.84)
    run.log_dataset("churn_dataset", version="v2")
    run.log_confusion_matrix(["No Churn", "Churn"], [[42, 3], [5, 30]])
```

## Automatic Failure Handling

If an exception occurs inside the `with experiment.start_run(...) as run:` block, the SDK automatically marks the run as `FAILED` on the server and re-raises your exception cleanly.

## Environment Variables

- `MODELLAB_API_KEY` — Personal API key (`mlk_...`)
- `MODELLAB_BASE_URL` — API base URL (defaults to `http://127.0.0.1:8000/api/v1`)
