# ModelLab — ML Experiment Tracking & Intelligence Platform

ModelLab helps ML students and researchers organize research projects, track experiments and training runs, version and profile datasets, maintain a citation-backed Research Library, and understand **why** model performance changes.

## Live Deployment

- **Web App:** https://modellab-web.onrender.com
- **Backend API:** https://modellab-api.onrender.com
- **API Docs (Swagger):** https://modellab-api.onrender.com/docs
- **Health / Readiness:** https://modellab-api.onrender.com/ready

> *(Hosted on Render Free Tier — if the backend has been idle for 15 minutes, opening `/ready` first wakes it up in ~30–50 seconds.)*

---

## Testing the Python SDK on Your System

You can test the `modellab` Python SDK on any laptop without setting up PostgreSQL locally by pointing it at the live deployment (or your local backend).

### 1. Install the SDK
Clone the repo and install locally, **or** install directly from GitHub:

```bash
# Option A: Install directly from GitHub (Python 3.10+)
pip install "git+https://github.com/Sehaj555/modellab-ml-platform.git#subdirectory=sdk"

# Option B: From a cloned repo
git clone https://github.com/Sehaj555/modellab-ml-platform.git
cd modellab-ml-platform
pip install -e ./sdk
```

### 2. Generate a Personal API Key
1. Open **https://modellab-web.onrender.com** and sign up / sign in.
2. Click the **Settings (gear icon)** at the bottom-left of the sidebar (or visit `/settings`).
3. Enter any label (e.g., `My Laptop`) and click **Generate API Key**.
4. Copy the generated `mlk_...` key *(shown once)*.

### 3. Run the End-to-End Live Demo Script
From the repository root, run:

```bash
python sdk/examples/live_demo.py --api-key "mlk_YOUR_API_KEY"
```

*(If running against a local backend instead of Render, add `--url http://127.0.0.1:8000/api/v1`.)*

**What this logs in ~5 seconds:**
- Creates a project (**`Customer Churn Intelligence`**)
- Uploads two CSV dataset versions (`v1` clean baseline, `v2` drifted cohort with missing `tenure_months` values and higher charges)
- Logs two experiments and three training runs (`RandomForestClassifier` at `90%`, `XGBoost` on `v1` at `94%`, and `XGBoost` on drifted `v2` at `80%`) with parameters, confusion matrices, and model checkpoints

### 4. Log Your Own Custom Run in Python
You can also test directly from any Python script or notebook:

```python
from modellab import ModelLab

client = ModelLab(
    api_key="mlk_YOUR_API_KEY",
    base_url="https://modellab-api.onrender.com/api/v1",
    timeout=60.0,
)

experiment = client.create_experiment(
    project="My Research Project",
    name="Baseline Sweep",
)

with experiment.start_run(model_name="XGBoost", task_type="classification") as run:
    run.log_param("learning_rate", 0.05)
    run.log_param("max_depth", 6)
    run.log_metric("accuracy", 0.92)
    run.log_metric("f1_score", 0.90)
    run.log_dataset("customer_data", version="v1")
    run.log_confusion_matrix(["Negative", "Positive"], [[45, 3], [4, 38]])
```

### 5. Verify Results in the Web App
Refresh **https://modellab-web.onrender.com** and check:
- **Projects** → click orbiting moons in the 3D Orbital Universe, view analytics below, or click **View Full Details** for the Confusion Matrix
- **Datasets** → click **Compare CSVs** (`v1` vs `v2`) to inspect schema & feature distribution shifts
- **Intelligence** → run an investigation comparing the `v1` and `v2` runs to see the 6-section report (including *What Remains Unknown*)

---

## Key Capabilities

- **Orbital Project Workspace (`PROJECT → EXPERIMENTS → RUNS`):** Interactive 3D orbital visualization + accessible tree view backed directly by PostgreSQL, paired with real analytics, run comparison, and dedicated Run Details (including Confusion Matrix visualization).
- **Experiment Intelligence Engine:** Generates persisted 6-section scientific reports (*What changed · Affected runs · Supporting evidence · Possible explanations · Next steps · What remains unknown*) with strict non-causation guardrails.
- **Dataset Versioning & Drift Profiling:** Persistent CSV storage (S3/R2 or PostgreSQL `stored_files`), schema diffs, missing-value tracking, and standardized feature distribution shifts.
- **Research Library (Async RAG + Semantic Search):** Non-blocking PDF ingestion via Celery / BackgroundTasks, `pgvector` similarity search, distraction-free reader, project/experiment linking, and page-cited Q&A.
- **Milo Research Companion:** Persistent 3D companion hydrated from live PostgreSQL workspace context across all screens, separating *Observed*, *Hypothesis*, and *Proven Conclusion*.
- **Installable Python SDK (`modellab`):** Fluent API-key authenticated client with `with experiment.start_run() as run:`, idempotent parameter/metric upserts, automatic failure capture, and exponential-backoff retries.

## Quick Local Setup

```bash
# 1. Copy environment template and configure DATABASE_URL, SECRET_KEY, GOOGLE_API_KEY
cp .env.example .env

# 2. Backend dependencies & database migrations
cd backend
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 3. Frontend (in a second terminal)
cd frontend
npm install
npm run dev

# 4. Install Python SDK locally
pip install -e ./sdk
```

## Running Automated Tests

```bash
cd backend
pytest tests/ -v
```

## Production Deployment

See [`DEPLOYMENT.md`](./DEPLOYMENT.md) and [`render.yaml`](./render.yaml) for one-click Render Blueprint deployment.
