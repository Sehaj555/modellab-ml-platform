import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  Terminal,
  Code2,
  Server,
  KeyRound,
  Copy,
  Check,
  Search,
  Layers,
  Cpu,
  ArrowRight,
  ShieldCheck,
} from 'lucide-react';
import { PublicNav } from '../components/common/PublicNav';
import { CosmicBackdrop } from '../components/common/CosmicBackdrop';

const SECTIONS = [
  { id: 'overview', label: 'Overview', icon: BookOpen },
  { id: 'quickstart', label: 'Quickstart & API Keys', icon: KeyRound },
  { id: 'sdk', label: 'Python SDK', icon: Code2 },
  { id: 'api', label: 'REST API Reference', icon: Server },
  { id: 'architecture', label: 'Architecture & Deploy', icon: Layers },
];

const API_ENDPOINTS = [
  { category: 'System', method: 'GET', path: '/health', auth: 'Public', desc: 'Liveness probe for Render and load balancers.' },
  { category: 'System', method: 'GET', path: '/ready', auth: 'Public', desc: 'Readiness check reporting PostgreSQL, Storage, and Redis status.' },
  { category: 'Auth', method: 'POST', path: '/api/v1/auth/register', auth: 'Public', desc: 'Register a researcher account with Argon2 password hashing.' },
  { category: 'Auth', method: 'POST', path: '/api/v1/auth/login', auth: 'Public', desc: 'Authenticate via OAuth2 form and receive a JWT access token.' },
  { category: 'Auth', method: 'GET', path: '/api/v1/auth/me', auth: 'JWT / API Key', desc: 'Return the authenticated researcher profile.' },
  { category: 'API Keys', method: 'POST', path: '/api/v1/api-keys/', auth: 'JWT / API Key', desc: 'Generate a new personal API key (mlk_...) returned once.' },
  { category: 'API Keys', method: 'GET', path: '/api/v1/api-keys/', auth: 'JWT / API Key', desc: 'List personal API keys with prefixes and last-used timestamps.' },
  { category: 'API Keys', method: 'DELETE', path: '/api/v1/api-keys/{key_id}', auth: 'JWT / API Key', desc: 'Revoke a personal API key immediately.' },
  { category: 'Projects', method: 'GET / POST', path: '/api/v1/projects/', auth: 'JWT / API Key', desc: 'List or create ML research projects owned by the user.' },
  { category: 'Projects', method: 'GET', path: '/api/v1/projects/{project_id}/workspace', auth: 'JWT / API Key', desc: 'Cached aggregated workspace payload (experiments, runs, metrics, datasets).' },
  { category: 'Experiments', method: 'GET / POST', path: '/api/v1/projects/{project_id}/experiments/', auth: 'JWT / API Key', desc: 'List or create experiments inside a project.' },
  { category: 'Experiments', method: 'GET', path: '/api/v1/projects/{project_id}/experiments/{id}/compare', auth: 'JWT / API Key', desc: 'Cached side-by-side parameter and metric comparison across runs.' },
  { category: 'Runs', method: 'POST', path: '/api/v1/experiments/{experiment_id}/runs', auth: 'JWT / API Key', desc: 'Create a training run (optional dataset_version_id, task_type, confusion_matrix).' },
  { category: 'Runs', method: 'POST', path: '/api/v1/experiments/{experiment_id}/runs/{run_id}/start', auth: 'JWT / API Key', desc: 'Transition a PENDING run to RUNNING and record started_at.' },
  { category: 'Runs', method: 'POST', path: '/api/v1/experiments/{experiment_id}/runs/{run_id}/complete', auth: 'JWT / API Key', desc: 'Transition a RUNNING run to COMPLETED and record completed_at.' },
  { category: 'Runs', method: 'POST', path: '/api/v1/experiments/{experiment_id}/runs/{run_id}/fail', auth: 'JWT / API Key', desc: 'Transition a PENDING/RUNNING run to FAILED and record completed_at.' },
  { category: 'Runs', method: 'GET', path: '/api/v1/experiments/{experiment_id}/runs/{run_id}/details', auth: 'JWT / API Key', desc: 'Full run details including parameters, metrics, artifacts, dataset & confusion matrix.' },
  { category: 'Metrics & Params', method: 'POST', path: '/api/v1/runs/{run_id}/parameters?upsert=true', auth: 'JWT / API Key', desc: 'Log a hyperparameter (idempotent upsert when upsert=true).' },
  { category: 'Metrics & Params', method: 'POST', path: '/api/v1/runs/{run_id}/metrics?upsert=true', auth: 'JWT / API Key', desc: 'Log a numeric evaluation metric (idempotent upsert when upsert=true).' },
  { category: 'Datasets', method: 'POST', path: '/api/v1/projects/{project_id}/datasets/{id}/versions/upload', auth: 'JWT / API Key', desc: 'Upload a CSV dataset version to persistent storage (S3/R2 or PostgreSQL).' },
  { category: 'Datasets', method: 'GET', path: '/api/v1/projects/{project_id}/datasets/{id}/versions/{vid}/profile', auth: 'JWT / API Key', desc: 'Cached real CSV statistical profile (missing values, means, distributions).' },
  { category: 'Datasets', method: 'GET', path: '/api/v1/projects/{project_id}/datasets/{id}/versions/compare', auth: 'JWT / API Key', desc: 'Compare schema, missing values, and standardized distribution drift between two versions.' },
  { category: 'Research Library', method: 'POST', path: '/api/v1/research-library/upload', auth: 'JWT / API Key', desc: 'Upload a PDF paper and enqueue non-blocking background indexing via Celery.' },
  { category: 'Research Library', method: 'GET', path: '/api/v1/research-library/search?q=...', auth: 'JWT / API Key', desc: 'Semantic pgvector similarity search across indexed papers.' },
  { category: 'Research Library', method: 'POST', path: '/api/v1/research-library/{id}/ask', auth: 'JWT / API Key', desc: 'Paper-specific citation-grounded Q&A.' },
  { category: 'Intelligence', method: 'POST', path: '/api/v1/intelligence/projects/{project_id}/investigate', auth: 'JWT / API Key', desc: 'Run 6-question Experiment Intelligence analysis and persist structured report.' },
  { category: 'Intelligence', method: 'GET', path: '/api/v1/intelligence/projects/{project_id}/history', auth: 'JWT / API Key', desc: 'Retrieve saved investigation reports for a project.' },
  { category: 'Milo & Jobs', method: 'POST', path: '/api/v1/milo/chat', auth: 'JWT / API Key', desc: 'Context-aware Milo research assistant hydrated from live workspace records.' },
  { category: 'Milo & Jobs', method: 'GET / POST', path: '/api/v1/jobs/{job_id} | /jobs/{job_id}/retry', auth: 'JWT / API Key', desc: 'Poll background job progress or retry a failed Celery task.' },
];

const METHOD_COLORS = {
  GET: { bg: 'rgba(110, 231, 224, 0.14)', border: 'rgba(110, 231, 224, 0.35)', text: '#6EE7E0' },
  POST: { bg: 'rgba(183, 255, 74, 0.14)', border: 'rgba(183, 255, 74, 0.35)', text: '#B7FF4A' },
  DELETE: { bg: 'rgba(255, 107, 129, 0.14)', border: 'rgba(255, 107, 129, 0.35)', text: '#FF6B81' },
  DEFAULT: { bg: 'rgba(167, 139, 250, 0.14)', border: 'rgba(167, 139, 250, 0.35)', text: '#C4B5FD' },
};

const CodeBlock = ({ id, title, code, copiedId, onCopy }) => (
  <div
    style={{
      borderRadius: '14px',
      border: '1px solid var(--glass-border)',
      background: 'rgba(10, 11, 18, 0.88)',
      overflow: 'hidden',
    }}
  >
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        padding: '10px 16px',
        borderBottom: '1px solid var(--glass-border)',
        background: 'rgba(26, 29, 43, 0.55)',
      }}
    >
      <span className="font-mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
        {title}
      </span>
      <button
        type="button"
        onClick={() => onCopy(code, id)}
        className="btn btn-ghost btn-sm"
        style={{ padding: '4px 10px', fontSize: '0.74rem' }}
      >
        {copiedId === id ? <Check size={13} color="var(--lime)" /> : <Copy size={13} />}
        <span>{copiedId === id ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
    <pre
      className="font-mono"
      style={{
        padding: '16px 18px',
        margin: 0,
        fontSize: '0.8rem',
        lineHeight: 1.68,
        color: 'var(--off-white)',
        overflowX: 'auto',
      }}
    >
      {code}
    </pre>
  </div>
);

export const DocumentationPage = () => {
  const [activeSection, setActiveSection] = useState('overview');
  const [copiedId, setCopiedId] = useState(null);
  const [apiCategory, setApiCategory] = useState('All');
  const [apiSearch, setApiSearch] = useState('');

  const apiBase = (import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api/v1').replace(/\/$/, '');

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const categories = useMemo(
    () => ['All', ...Array.from(new Set(API_ENDPOINTS.map((e) => e.category)))],
    []
  );

  const filteredEndpoints = useMemo(() => {
    return API_ENDPOINTS.filter((ep) => {
      if (apiCategory !== 'All' && ep.category !== apiCategory) return false;
      if (apiSearch.trim()) {
        const q = apiSearch.toLowerCase();
        return (
          ep.path.toLowerCase().includes(q) ||
          ep.desc.toLowerCase().includes(q) ||
          ep.category.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [apiCategory, apiSearch]);

  const installSnippet = `# Install the ModelLab Python SDK from the repository
pip install -e ./sdk

# Export your personal API key (generated in ModelLab -> Settings & API Keys)
export MODELLAB_API_KEY="mlk_your_personal_api_key"
export MODELLAB_BASE_URL="${apiBase}"`;

  const fluentSdkSnippet = `from modellab import ModelLab

client = ModelLab(
    api_key="mlk_your_personal_api_key",
    base_url="${apiBase}",
)

# Looks up or creates the project and experiment automatically
experiment = client.create_experiment(
    project="Customer Churn",
    name="XGBoost tuning",
)

# Context manager auto-starts on enter, auto-completes on exit,
# and marks the run FAILED automatically if an exception is raised.
with experiment.start_run(model_name="XGBoost", task_type="classification") as run:
    run.log_param("learning_rate", 0.05)
    run.log_param("max_depth", 6)
    run.log_dataset("churn_dataset", version="v2")

    # ... train and evaluate your model ...
    run.log_metric("accuracy", 0.89)
    run.log_metric("f1_score", 0.84)
    run.log_confusion_matrix(["No Churn", "Churn"], [[84, 6], [9, 41]])
    run.log_model_version("v1.0", file_path="models/xgb_v1.json")

# Fetch side-by-side comparison leaderboard
print(experiment.compare_runs())`;

  const errorHandlingSnippet = `from modellab import (
    ModelLab,
    AuthenticationError,
    ValidationError,
    ConnectionError,
)

client = ModelLab(
    api_key="mlk_your_key",
    timeout=20.0,
    max_retries=3,       # Automatic exponential backoff on 429/5xx/network errors
    backoff_factor=0.5,
)

try:
    me = client.whoami()
    print("Authenticated as:", me["email"])
except AuthenticationError:
    print("Invalid or revoked API key — generate a fresh key in Settings.")
except ConnectionError as err:
    print("ModelLab API unreachable:", err)`;

  const localRunSnippet = `# 1. Apply PostgreSQL Alembic migrations
cd backend
alembic upgrade head

# 2. Start FastAPI backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 3. (Optional) Start Celery worker when REDIS_URL is configured
celery -A app.celery_app:celery_app worker --loglevel=info --concurrency=2

# 4. Start React frontend
cd ../frontend
npm run dev`;

  const scrollTo = (id) => {
    setActiveSection(id);
    const el = document.getElementById(`doc-${id}`);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--void)', position: 'relative' }}>
      <CosmicBackdrop />
      <PublicNav activeLink="docs" />

      <div
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '1280px',
          margin: '0 auto',
          padding: '24px clamp(16px, 3vw, 32px) 96px',
          display: 'grid',
          gridTemplateColumns: '230px minmax(0, 1fr)',
          gap: '32px',
          alignItems: 'start',
        }}
        className="docs-portal-grid"
      >
        {/* Sticky Left Docs Navigation */}
        <aside
          aria-label="Documentation sections"
          className="cosmic-panel hide-on-mobile"
          style={{
            position: 'sticky',
            top: '24px',
            padding: '18px 14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px',
          }}
        >
          <div
            className="font-mono"
            style={{
              fontSize: '0.68rem',
              letterSpacing: '0.1em',
              color: 'var(--text-muted)',
              padding: '4px 10px 10px',
              textTransform: 'uppercase',
            }}
          >
            Developer Portal
          </div>
          {SECTIONS.map(({ id, label, icon: Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollTo(id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '9px 12px',
                  borderRadius: '10px',
                  border: active ? '1px solid rgba(183, 255, 74, 0.35)' : '1px solid transparent',
                  background: active ? 'rgba(183, 255, 74, 0.1)' : 'transparent',
                  color: active ? 'var(--lime)' : 'var(--text-secondary)',
                  fontSize: '0.84rem',
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                  textAlign: 'left',
                  transition: 'all var(--transition-fast)',
                }}
              >
                <Icon size={15} />
                <span>{label}</span>
              </button>
            );
          })}

          <div style={{ marginTop: 14, paddingTop: 14, borderTop: '1px solid var(--glass-border)' }}>
            <Link
              to="/settings"
              className="btn btn-primary btn-sm"
              style={{ width: '100%', justifyContent: 'center', textDecoration: 'none' }}
            >
              <span>Manage API Keys</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </aside>

        {/* Main Developer Content */}
        <main style={{ display: 'flex', flexDirection: 'column', gap: '42px', minWidth: 0 }}>
          {/* Overview */}
          <section id="doc-overview" className="cosmic-panel" style={{ padding: '32px' }}>
            <span className="cosmic-pill">
              <Terminal size={12} color="var(--lime)" />
              <span>MODELLAB DEVELOPER DOCUMENTATION · v2.0</span>
            </span>
            <h1
              className="font-display"
              style={{
                fontSize: 'clamp(2rem, 3.6vw, 2.85rem)',
                color: 'var(--off-white)',
                marginTop: 14,
                lineHeight: 1.08,
              }}
            >
              Track experiments, trace dataset shifts, and integrate via Python SDK.
            </h1>
            <p style={{ fontSize: '0.96rem', color: 'var(--text-secondary)', lineHeight: 1.7, marginTop: 14, maxWidth: '720px' }}>
              ModelLab combines PostgreSQL + pgvector experiment storage, CSV dataset drift profiling,
              an asynchronous Research Library, the Experiment Intelligence Engine, and Milo into one
              unified platform built for reproducible ML research.
            </p>

            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '14px',
                marginTop: '24px',
              }}
            >
              {[
                { icon: KeyRound, color: 'var(--lime)', title: 'API Key & JWT Auth', text: 'Authenticate training jobs via X-API-Key without exposing passwords.' },
                { icon: Cpu, color: 'var(--cyan)', title: 'Idempotent SDK Logging', text: 'Automatic retries + ?upsert=true prevent duplicate metrics on flaky links.' },
                { icon: ShieldCheck, color: 'var(--violet)', title: 'Strict User Isolation', text: 'Every project, dataset, paper, cache key, and job is owner-scoped.' },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <div
                    key={card.title}
                    style={{
                      padding: '16px',
                      borderRadius: '14px',
                      background: 'rgba(10, 11, 18, 0.58)',
                      border: '1px solid var(--glass-border)',
                    }}
                  >
                    <Icon size={17} color={card.color} />
                    <div className="font-display" style={{ fontSize: '0.92rem', fontWeight: 700, color: 'var(--off-white)', marginTop: 10 }}>
                      {card.title}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.55, marginTop: 5 }}>
                      {card.text}
                    </p>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Quickstart & API Keys */}
          <section id="doc-quickstart" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <h2 className="font-display" style={{ fontSize: '1.5rem', color: 'var(--off-white)' }}>
                Quickstart & Authentication
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                Sign in to ModelLab, open <strong>Settings &amp; API Keys</strong>, and generate a personal{' '}
                <code className="font-mono">mlk_...</code> key. Pass it via <code className="font-mono">X-API-Key</code>{' '}
                or <code className="font-mono">Authorization: Bearer</code>.
              </p>
            </div>

            <CodeBlock
              id="install"
              title="bash — Install SDK & Configure Environment"
              code={installSnippet}
              copiedId={copiedId}
              onCopy={handleCopy}
            />
          </section>

          {/* Python SDK */}
          <section id="doc-sdk" style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
            <div>
              <h2 className="font-display" style={{ fontSize: '1.5rem', color: 'var(--off-white)' }}>
                Python SDK Guide (<code className="font-mono" style={{ color: 'var(--lime)' }}>modellab</code>)
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                Wrap any PyTorch, scikit-learn, or XGBoost training loop in <code className="font-mono">experiment.start_run()</code>.
                Parameters, metrics, datasets, confusion matrices, and failure states are recorded automatically.
              </p>
            </div>

            <CodeBlock
              id="sdk-fluent"
              title="python — Fluent Experiment Tracking"
              code={fluentSdkSnippet}
              copiedId={copiedId}
              onCopy={handleCopy}
            />

            <CodeBlock
              id="sdk-errors"
              title="python — Retries & Typed Exception Handling"
              code={errorHandlingSnippet}
              copiedId={copiedId}
              onCopy={handleCopy}
            />
          </section>

          {/* REST API Reference */}
          <section id="doc-api" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 14 }}>
              <div>
                <h2 className="font-display" style={{ fontSize: '1.5rem', color: 'var(--off-white)' }}>
                  REST API Reference
                </h2>
                <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  Base URL: <code className="font-mono" style={{ color: 'var(--cyan)' }}>{apiBase}</code>
                </p>
              </div>

              <div style={{ position: 'relative', width: '260px' }}>
                <Search size={14} color="var(--text-muted)" style={{ position: 'absolute', left: 12, top: '50%', transform: 'translateY(-50%)' }} />
                <input
                  type="text"
                  className="input-base"
                  style={{ height: 36, paddingLeft: 34, fontSize: '0.8rem' }}
                  placeholder="Filter endpoints…"
                  value={apiSearch}
                  onChange={(e) => setApiSearch(e.target.value)}
                />
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {categories.map((cat) => {
                const active = apiCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setApiCategory(cat)}
                    style={{
                      padding: '5px 13px',
                      borderRadius: '9999px',
                      fontSize: '0.76rem',
                      fontWeight: 600,
                      border: active ? '1px solid var(--lime-border)' : '1px solid var(--glass-border)',
                      background: active ? 'var(--lime-dim)' : 'rgba(17, 19, 30, 0.72)',
                      color: active ? 'var(--lime)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Method</th>
                    <th>Endpoint</th>
                    <th>Auth</th>
                    <th>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredEndpoints.map((ep) => {
                    const key = ep.method.split(' ')[0];
                    const tone = METHOD_COLORS[key] || METHOD_COLORS.DEFAULT;
                    return (
                      <tr key={`${ep.method}-${ep.path}`}>
                        <td>
                          <span
                            className="font-mono"
                            style={{
                              fontSize: '0.72rem',
                              fontWeight: 700,
                              padding: '3px 8px',
                              borderRadius: '6px',
                              background: tone.bg,
                              border: `1px solid ${tone.border}`,
                              color: tone.text,
                              whiteSpace: 'nowrap',
                            }}
                          >
                            {ep.method}
                          </span>
                        </td>
                        <td className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--off-white)' }}>
                          {ep.path}
                        </td>
                        <td className="font-mono" style={{ fontSize: '0.73rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                          {ep.auth}
                        </td>
                        <td style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          {ep.desc}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>

          {/* Local Dev & Production Architecture */}
          <section id="doc-architecture" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <div>
              <h2 className="font-display" style={{ fontSize: '1.5rem', color: 'var(--off-white)' }}>
                Local Development & Render Production
              </h2>
              <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                ModelLab deploys cleanly to Render with a Static Site frontend, FastAPI Web Service,
                Celery Background Worker, Managed PostgreSQL (with pgvector), and Render Key Value (Redis).
                Uploaded CSVs and PDFs persist in S3/R2 or PostgreSQL <code className="font-mono">stored_files</code>.
              </p>
            </div>

            <CodeBlock
              id="local-run"
              title="bash — Run Full Stack Locally"
              code={localRunSnippet}
              copiedId={copiedId}
              onCopy={handleCopy}
            />
          </section>
        </main>
      </div>

      <style>{`
        @media (max-width: 960px) {
          .docs-portal-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
