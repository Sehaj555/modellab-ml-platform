# ModelLab — ML Experiment Tracking & Intelligence Platform

ModelLab helps ML students and researchers organize research projects, track experiments and training runs, version and profile datasets, maintain a citation-backed Research Library, and understand **why** model performance changes.

## Live Deployment

- **Web App:** https://modellab-web.onrender.com
- **Backend API:** https://modellab-api.onrender.com
- **API Docs (Swagger):** https://modellab-api.onrender.com/docs
- **Health / Readiness:** https://modellab-api.onrender.com/ready

> *(Hosted on Render Free Tier — if the backend has been idle for 15 minutes, the first request takes ~30–50 seconds to wake up.)*

### Quick SDK Install

```bash
pip install "git+https://github.com/Sehaj555/modellab-ml-platform.git#subdirectory=sdk"
```

## Key Capabilities

- **Orbital Project Workspace (`PROJECT → EXPERIMENTS → RUNS`):** Interactive 3D orbital visualization + accessible tree view backed directly by PostgreSQL, paired with real analytics, run comparison, and dedicated Run Details (including Confusion Matrix visualization).
- **Experiment Intelligence Engine:** Generates persisted 6-section scientific reports (*What changed · Affected runs · Supporting evidence · Possible explanations · Next steps · What remains unknown*) with strict non-causation guardrails.
- **Dataset Versioning & Drift Profiling:** Persistent CSV storage (S3/R2 or PostgreSQL `stored_files`), schema diffs, missing-value tracking, and standardized feature distribution shifts.
- **Research Library (Async RAG + Semantic Search):** Non-blocking PDF ingestion via Celery, `pgvector` similarity search, distraction-free reader, project/experiment linking, and page-cited Q&A.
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
