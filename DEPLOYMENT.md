# ModelLab — Production Deployment Guide (Render)

This guide covers deploying **ModelLab** to production on [Render](https://render.com) with a Static Site frontend, FastAPI Web Service, Celery Background Worker, Managed PostgreSQL (with `pgvector`), and Render Key Value (Redis).

---

## 1. Production Architecture

```
Browser / Python SDK
        │
        ├──▶ Render Static Site (modellab-web) ── SPA /* -> /index.html
        │
        └──▶ Render Web Service (modellab-api)  [FastAPI + Uvicorn]
                  │          │             │
                  │          ▼             ▼
                  │   Render Key Value   PostgreSQL + pgvector
                  │   (modellab-redis)   (modellab-db)
                  │    • User-scoped      • Users, API Keys, Projects,
                  │      cache              Experiments, Runs, Metrics
                  │    • Celery broker    • pgvector paper embeddings
                  │          │            • Persistent `stored_files`
                  │          ▼              (or optional S3 / R2)
                  └──▶ Render Worker (modellab-worker) [Celery]
                        • Async PDF ingestion & embeddings
                        • Async CSV dataset profiling
```

---

## 2. One-Click Blueprint Deployment (`render.yaml`)

[`render.yaml`](./render.yaml) is pre-configured for **Render's $0 Free Tier** (no credit card required):
- `modellab-db` (`plan: free` Managed PostgreSQL — note Render free Postgres expires after 30 days unless upgraded)
- `modellab-redis` (`plan: free` Render Key Value)
- `modellab-api` (`plan: free` FastAPI Web Service — runs `alembic upgrade head && uvicorn ...` at startup and executes PDF indexing asynchronously via `BackgroundTasks` with `CELERY_ENABLED=false`)
- `modellab-web` (Free React Static Site)

> **Optional Dedicated Paid Celery Worker:** On higher-traffic production deployments (Render `starter`+ plan), add a `type: worker` service running `celery -A app.celery_app:celery_app worker --loglevel=info --concurrency=2` and set `CELERY_ENABLED=true`, `CELERY_BROKER_URL`, and `CELERY_RESULT_BACKEND` on both `modellab-api` and `modellab-worker`.

1. Push this repository to GitHub (verify `.env`, `storage/`, `node_modules/`, and `myenv/` are ignored by `.gitignore`).
2. In the Render Dashboard, click **New → Blueprint** and connect your GitHub repository.
3. Fill in the prompted `sync: false` secrets in Render:
   - On **`modellab-api`**:
     - `CORS_ORIGINS` = `https://<your-modellab-web>.onrender.com`
     - `GOOGLE_API_KEY` = your Gemini API key
     - `GROQ_API_KEY` = your Groq API key
   - On **`modellab-web`**:
     - `VITE_API_URL` = `https://<your-modellab-api>.onrender.com/api/v1`
4. `alembic upgrade head` automatically runs `CREATE EXTENSION IF NOT EXISTS vector` and applies all migrations on startup. *(If your Render Postgres user lacks extension privileges, run `CREATE EXTENSION IF NOT EXISTS vector;` once in Render's PSQL shell and redeploy `modellab-api`.)*

---

## 3. Build, Migration & Start Commands

| Service | Root Dir | Build Command | Pre-Deploy / Migration | Start Command |
| :--- | :--- | :--- | :--- | :--- |
| **API (`modellab-api`)** | `backend` | `pip install -r requirements.txt` | `alembic upgrade head` | `uvicorn app.main:app --host 0.0.0.0 --port $PORT` |
| **Worker (`modellab-worker`)** | `backend` | `pip install -r requirements.txt` | *(uses API migrations)* | `celery -A app.celery_app:celery_app worker --loglevel=info --concurrency=2` |
| **Frontend (`modellab-web`)** | `frontend` | `npm ci && npm run build` | — | Static publish directory `dist` with rewrite `/* -> /index.html` |

> **Safe Migrations:** `preDeployCommand: alembic upgrade head` runs once per deploy before the new API container receives traffic. If a migration fails, Render aborts the deploy and keeps the previous healthy release live.

---

## 4. Persistent File Storage (No Ephemeral Disk Loss)

Render Web Services and Background Workers have **ephemeral local disks** that reset on every deploy and are not shared between services.

ModelLab handles this automatically via [`backend/app/services/storage_service.py`](./backend/app/services/storage_service.py):
- **Default (Zero Extra Setup):** Uploaded CSV dataset versions and Research Library PDFs are stored durably in PostgreSQL (`stored_files` table as `BYTEA`), making them immediately readable by both `modellab-api` and `modellab-worker` across restarts.
- **Optional S3 / Cloudflare R2:** For large paper/dataset collections, install `boto3` and set `S3_BUCKET`, `S3_ENDPOINT_URL`, `S3_REGION`, `S3_ACCESS_KEY_ID`, and `S3_SECRET_ACCESS_KEY` on both `modellab-api` and `modellab-worker`.

---

## 5. Environment Variables Reference

See [`.env.example`](./.env.example) for the complete annotated list.

| Variable | Required | Where | Purpose |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Yes | API, Worker | PostgreSQL connection URL (`postgres://` auto-normalized to `postgresql+psycopg://`) |
| `SECRET_KEY` | Yes | API | JWT signing secret (`generateValue: true` on Render) |
| `CORS_ORIGINS` | Yes | API | Comma-separated allowed frontend URLs |
| `REDIS_URL` | Prod | API, Worker | Redis cache + Celery broker/backend URL |
| `CELERY_BROKER_URL` | Prod | API, Worker | Celery broker URL (falls back to `REDIS_URL`) |
| `CELERY_RESULT_BACKEND` | Prod | API, Worker | Celery result backend (falls back to `REDIS_URL`) |
| `CELERY_ENABLED` | Prod | API, Worker | Set `true` in production; `false` locally without Redis |
| `GOOGLE_API_KEY` | Yes* | API, Worker | Gemini embeddings (`gemini-embedding-001`) + Milo / RAG synthesis |
| `GROQ_API_KEY` | Optional | API, Worker | Fallback LLM provider for RAG, Intelligence, and Milo |
| `VITE_API_URL` | Yes | Frontend | Full API base URL ending in `/api/v1` |

---

## 6. Post-Deployment Verification Checklist

1. **Liveness Probe:** `GET https://<api>/health` → HTTP `200`, `{"status": "ok"}`.
2. **Readiness Probe:** `GET https://<api>/ready` → HTTP `200`, `{"status": "ready", "checks": {"database": "ok", "storage": "postgresql", "redis": "ok"}}`.
3. **Auth & Isolation:** Open `https://<web>/login`, register a new account, sign in, and verify an empty personal workspace loads.
4. **Python SDK Test:** Open **Settings & API Keys**, generate a personal `mlk_...` key, and run:
   ```bash
   pip install -e ./sdk
   MODELLAB_API_KEY="mlk_..." MODELLAB_BASE_URL="https://<api>/api/v1" python sdk/examples/basic_tracking.py
   ```
5. **Async Research Library:** Upload a PDF paper in **Research Library**, confirm it returns immediately in `PENDING`/`PROCESSING` state and transitions to `COMPLETED` via `modellab-worker`.
6. **Deep-Link Refresh:** Navigate directly to `https://<web>/docs` and `https://<web>/settings` and refresh the browser to confirm SPA rewrite works cleanly.

---

## 7. Database Backup & Recovery

- **Automated Backups:** Render Managed PostgreSQL (`basic-256mb` and above) includes daily automated backups and point-in-time recovery (PITR).
- **Manual Snapshot Export:**
  ```bash
  pg_dump "$DATABASE_URL" --format=custom --file="modellab_backup_$(date +%Y%m%d).dump"
  ```
- **Manual Restore:**
  ```bash
  pg_restore --clean --if-exists --dbname="$DATABASE_URL" modellab_backup_YYYYMMDD.dump
  ```
