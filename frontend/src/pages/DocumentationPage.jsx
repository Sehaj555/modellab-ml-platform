import React, { useState } from 'react';
import { PublicNav } from '../components/common/PublicNav';
import {
  BookOpen,
  Terminal,
  Code2,
  Server,
  Database,
  Layers,
  Copy,
  Check,
  Sparkles,
  ExternalLink,
  ChevronRight,
  ShieldCheck,
  Cpu,
  Activity,
  GitCompare,
} from 'lucide-react';

export const DocumentationPage = () => {
  const [activeTab, setActiveTab] = useState('sdk'); // 'sdk' | 'quickstart' | 'api' | 'script'
  const [copiedSnippet, setCopiedSnippet] = useState(null);
  const [apiFilter, setApiFilter] = useState('all');

  const copyToClipboard = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedSnippet(id);
    setTimeout(() => setCopiedSnippet(null), 2000);
  };

  const sdkCodeExample = `from sdk.modelLab.client import ModelLab

# 1. Initialize client with JWT token from ModelLab auth
TOKEN = "your_jwt_access_token_here"
client = ModelLab(base_url="http://127.0.0.1:8000/api/v1", token=TOKEN)

# 2. Create Project & Experiment
project = client.create_project("Fraud Detection", "Testing tree ensembles")
experiment = client.create_experiment(project["id"], "XGBoost Baseline", "Evaluating n_estimators")

# 3. Create & Start Run
run = client.create_run(experiment["id"], "XGBoostClassifier")
client.start_run(experiment["id"], run["id"])

# 4. Log Hyperparameters & Metrics
client.create_parameter(run["id"], "n_estimators", "100")
client.create_parameter(run["id"], "learning_rate", "0.05")
client.create_metric(run["id"], "accuracy", 0.984)
client.create_metric(run["id"], "f1_score", 0.981)

# 5. Register Model Version Checkpoint & Complete Run
client.create_model_version(run["id"], "v1", "XGBoost", "models/xgb_fraud_v1.pkl")
client.complete_run(experiment["id"], run["id"])

# 6. Fetch Comparative Leaderboard
leaderboard = client.compare_runs(project["id"], experiment["id"])
print("Comparison Results:", leaderboard)`;

  const quickstartBash = `# 1. Activate Python virtual environment
cd Desktop/ModelLab_Project/modelLab
myenv\\Scripts\\activate

# 2. Start PostgreSQL & verify database connection
# Database: modelLab_db (Default port: 5432)

# 3. Run FastAPI Backend with Uvicorn
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000

# 4. Launch React Frontend
cd frontend
npm run dev
# Frontend live at http://localhost:5173`;

  const apiEndpoints = [
    {
      category: 'Auth',
      method: 'POST',
      path: '/api/v1/auth/register',
      desc: 'Register a new user account with email and password.',
      auth: false,
    },
    {
      category: 'Auth',
      method: 'POST',
      path: '/api/v1/auth/login',
      desc: 'OAuth2 form authentication: returns JWT Bearer token.',
      auth: false,
    },
    {
      category: 'Projects',
      method: 'GET',
      path: '/api/v1/projects/',
      desc: 'List all machine learning projects for current user.',
      auth: true,
    },
    {
      category: 'Projects',
      method: 'POST',
      path: '/api/v1/projects/',
      desc: 'Create a new project workspace container.',
      auth: true,
    },
    {
      category: 'Projects',
      method: 'GET',
      path: '/api/v1/projects/{project_id}/summary',
      desc: 'Fetch aggregate counts of experiments, runs, and model versions.',
      auth: true,
    },
    {
      category: 'Experiments',
      method: 'GET',
      path: '/api/v1/projects/{project_id}/experiments',
      desc: 'List all experiments associated with a project.',
      auth: true,
    },
    {
      category: 'Experiments',
      method: 'POST',
      path: '/api/v1/projects/{project_id}/experiments',
      desc: 'Create an experiment grouping within a project.',
      auth: true,
    },
    {
      category: 'Experiments',
      method: 'GET',
      path: '/api/v1/projects/{project_id}/experiments/{id}/compare',
      desc: 'Cross-trial comparative benchmark matrix with parameters and metrics.',
      auth: true,
    },
    {
      category: 'Runs',
      method: 'POST',
      path: '/api/v1/experiments/{experiment_id}/runs',
      desc: 'Create a new model training run (status: PENDING).',
      auth: true,
    },
    {
      category: 'Runs',
      method: 'POST',
      path: '/api/v1/experiments/{experiment_id}/runs/{id}/start',
      desc: 'Transition run state from PENDING to RUNNING.',
      auth: true,
    },
    {
      category: 'Runs',
      method: 'POST',
      path: '/api/v1/experiments/{experiment_id}/runs/{id}/complete',
      desc: 'Mark run as COMPLETED upon training finish.',
      auth: true,
    },
    {
      category: 'Parameters',
      method: 'POST',
      path: '/api/v1/runs/{run_id}/parameters',
      desc: 'Record a hyperparameter configuration key-value pair.',
      auth: true,
    },
    {
      category: 'Metrics',
      method: 'POST',
      path: '/api/v1/runs/{run_id}/metrics',
      desc: 'Record a quantitative evaluation metric (e.g. accuracy: 0.984).',
      auth: true,
    },
    {
      category: 'Models',
      method: 'POST',
      path: '/api/v1/runs/{run_id}/model-versions',
      desc: 'Register a trained model version with checkpoint file path.',
      auth: true,
    },
    {
      category: 'Datasets',
      method: 'POST',
      path: '/api/v1/projects/{project_id}/datasets',
      desc: 'Upload or register dataset partitions (.parquet, .csv).',
      auth: true,
    },
  ];

  const filteredEndpoints =
    apiFilter === 'all' ? apiEndpoints : apiEndpoints.filter((e) => e.category.toLowerCase() === apiFilter);

  return (
    <div
      style={{
        minHeight: '100vh',
        backgroundColor: '#EDF2F7',
        backgroundImage:
          'radial-gradient(at 12% 15%, rgba(79, 70, 229, 0.08) 0px, transparent 50%), radial-gradient(at 88% 85%, rgba(37, 99, 235, 0.07) 0px, transparent 50%)',
        position: 'relative',
        display: 'flex',
        flexDirection: 'column',
        padding: '20px clamp(16px, 3.5vw, 48px) 48px',
        fontFamily: 'var(--font-sans)',
      }}
    >
      {/* Top Floating Pill Navigation */}
      <PublicNav activeLink="docs" />

      {/* Main Documentation Canvas */}
      <main style={{ width: '100%', maxWidth: '1240px', margin: '0 auto', flex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '20px auto 36px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 14px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(79, 70, 229, 0.1)',
              border: '1px solid rgba(79, 70, 229, 0.25)',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#4338CA',
              marginBottom: '14px',
            }}
          >
            <BookOpen size={13} color="#4F46E5" />
            <span>Developer Documentation & Architecture</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.3rem, 4vw, 3.2rem)',
              fontWeight: 800,
              color: '#1E1B4B',
              lineHeight: 1.12,
              letterSpacing: '-0.035em',
              marginBottom: '14px',
            }}
          >
            ModelLab Platform & SDK Reference
          </h1>

          <p
            style={{
              fontSize: '1.02rem',
              color: '#475569',
              lineHeight: 1.6,
              margin: '0 auto',
              fontWeight: 500,
              maxWidth: '640px',
            }}
          >
            Complete architectural guides, Python SDK methods, and REST API endpoints to integrate ModelLab tracking into your training pipelines.
          </p>
        </div>

        {/* Navigation Tabs */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'center',
            marginBottom: '32px',
          }}
        >
          <div
            style={{
              display: 'inline-flex',
              backgroundColor: 'rgba(255, 255, 255, 0.85)',
              backdropFilter: 'blur(20px)',
              padding: '5px',
              borderRadius: '9999px',
              border: '1px solid rgba(226, 232, 240, 0.9)',
              boxShadow: '0 4px 18px rgba(30, 27, 75, 0.05)',
              gap: '4px',
              flexWrap: 'wrap',
            }}
          >
            {[
              { id: 'sdk', label: 'Python SDK Guide', icon: Code2 },
              { id: 'quickstart', label: 'Backend Quickstart', icon: Terminal },
              { id: 'api', label: 'REST API Reference', icon: Server },
              { id: 'script', label: 'SDK Test Script', icon: Database },
            ].map((tab) => {
              const Icon = tab.icon;
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    padding: '8px 18px',
                    borderRadius: '9999px',
                    fontSize: '0.84rem',
                    fontWeight: 700,
                    border: 'none',
                    cursor: 'pointer',
                    backgroundColor: isSelected ? '#1E1B4B' : 'transparent',
                    color: isSelected ? '#FFFFFF' : '#64748B',
                    boxShadow: isSelected ? '0 4px 12px rgba(30, 27, 75, 0.25)' : 'none',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <Icon size={14} color={isSelected ? '#38BDF8' : '#64748B'} />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Tab 1: Python SDK Guide */}
        {activeTab === 'sdk' && (
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(24px) saturate(180%)',
              WebkitBackdropFilter: 'blur(24px) saturate(180%)',
              borderRadius: '26px',
              padding: '36px',
              border: '1px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 20px 50px rgba(30, 27, 75, 0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '6px' }}>
                  ModelLab Python SDK
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#64748B', margin: 0 }}>
                  Located at <code style={{ backgroundColor: '#F1F5F9', padding: '2px 8px', borderRadius: '6px', color: '#4F46E5', fontWeight: 700 }}>sdk/modelLab/client.py</code>
                </p>
              </div>

              <button
                type="button"
                onClick={() => copyToClipboard(sdkCodeExample, 'sdk')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#1E1B4B',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                }}
              >
                {copiedSnippet === 'sdk' ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                <span>{copiedSnippet === 'sdk' ? 'Copied Code!' : 'Copy Snippet'}</span>
              </button>
            </div>

            {/* Code Block */}
            <div
              style={{
                backgroundColor: '#0F172A',
                borderRadius: '16px',
                padding: '24px',
                overflowX: 'auto',
                boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.3)',
                marginBottom: '32px',
              }}
            >
              <pre
                style={{
                  margin: 0,
                  fontSize: '0.85rem',
                  lineHeight: 1.65,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  color: '#E2E8F0',
                }}
              >
                <code>{sdkCodeExample}</code>
              </pre>
            </div>

            {/* Methods Table */}
            <h4 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '14px' }}>
              Core SDK Client Methods
            </h4>
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #E2E8F0', color: '#64748B' }}>
                    <th style={{ padding: '10px 14px', fontWeight: 700 }}>Method</th>
                    <th style={{ padding: '10px 14px', fontWeight: 700 }}>Arguments</th>
                    <th style={{ padding: '10px 14px', fontWeight: 700 }}>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {[
                    { method: 'client.create_project(name, description)', args: 'str, str', desc: 'Registers a new ML project workspace.' },
                    { method: 'client.create_experiment(project_id, name, description)', args: 'int, str, str', desc: 'Groups model iterations within a project.' },
                    { method: 'client.create_run(experiment_id, model_name)', args: 'int, str', desc: 'Instantiates a training run in PENDING status.' },
                    { method: 'client.start_run(experiment_id, run_id)', args: 'int, int', desc: 'Sets run status to RUNNING.' },
                    { method: 'client.create_parameter(run_id, name, value)', args: 'int, str, str', desc: 'Logs a hyperparameter (e.g. learning_rate: 0.01).' },
                    { method: 'client.create_metric(run_id, name, value)', args: 'int, str, float', desc: 'Logs an evaluation metric (e.g. accuracy: 0.984).' },
                    { method: 'client.create_model_version(run_id, version, model_name, file_path)', args: 'int, str, str, str', desc: 'Stores model artifact checkpoint path.' },
                    { method: 'client.complete_run(experiment_id, run_id)', args: 'int, int', desc: 'Finalizes execution and marks status as COMPLETED.' },
                    { method: 'client.compare_runs(project_id, experiment_id)', args: 'int, int', desc: 'Fetches cross-run metrics & parameter comparative matrix.' },
                  ].map((row, idx) => (
                    <tr key={idx} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px 14px', fontFamily: 'monospace', fontWeight: 700, color: '#4F46E5' }}>{row.method}</td>
                      <td style={{ padding: '12px 14px', color: '#64748B' }}>{row.args}</td>
                      <td style={{ padding: '12px 14px', color: '#334155' }}>{row.desc}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Tab 2: Backend Quickstart */}
        {activeTab === 'quickstart' && (
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(24px) saturate(180%)',
              WebkitBackdropFilter: 'blur(24px) saturate(180%)',
              borderRadius: '26px',
              padding: '36px',
              border: '1px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 20px 50px rgba(30, 27, 75, 0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '6px' }}>
                  Starting the Full ModelLab Stack
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#64748B', margin: 0 }}>
                  FastAPI Backend + PostgreSQL + Alembic Migrations + Vite React Frontend
                </p>
              </div>

              <button
                type="button"
                onClick={() => copyToClipboard(quickstartBash, 'bash')}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '7px 14px',
                  borderRadius: '9999px',
                  backgroundColor: '#F8FAFC',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.8rem',
                  fontWeight: 700,
                  color: '#1E1B4B',
                  cursor: 'pointer',
                }}
              >
                {copiedSnippet === 'bash' ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                <span>{copiedSnippet === 'bash' ? 'Copied Commands!' : 'Copy Commands'}</span>
              </button>
            </div>

            {/* Terminal Block */}
            <div
              style={{
                backgroundColor: '#0F172A',
                borderRadius: '16px',
                padding: '24px',
                overflowX: 'auto',
                boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.3)',
                marginBottom: '32px',
              }}
            >
              <pre
                style={{
                  margin: 0,
                  fontSize: '0.85rem',
                  lineHeight: 1.65,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  color: '#38BDF8',
                }}
              >
                <code>{quickstartBash}</code>
              </pre>
            </div>

            {/* Architecture Stack Breakdown */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '20px' }}>
              <div style={{ backgroundColor: '#F8FAFC', padding: '20px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <Server size={18} color="#4F46E5" />
                  <strong style={{ color: '#1E1B4B' }}>FastAPI Backend</strong>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0, lineHeight: 1.5 }}>
                  High-performance Python backend serving REST endpoints at <code style={{ color: '#4F46E5' }}>http://127.0.0.1:8000/api/v1</code> with CORS enabled for the frontend.
                </p>
              </div>

              <div style={{ backgroundColor: '#F8FAFC', padding: '20px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <Database size={18} color="#2563EB" />
                  <strong style={{ color: '#1E1B4B' }}>PostgreSQL & Alembic</strong>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0, lineHeight: 1.5 }}>
                  Relational database schema managed via SQLAlchemy ORM with migrations for projects, experiments, runs, metrics, parameters, and models.
                </p>
              </div>

              <div style={{ backgroundColor: '#F8FAFC', padding: '20px', borderRadius: '16px', border: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                  <Cpu size={18} color="#7C3AED" />
                  <strong style={{ color: '#1E1B4B' }}>React & Vite Frontend</strong>
                </div>
                <p style={{ fontSize: '0.84rem', color: '#64748B', margin: 0, lineHeight: 1.5 }}>
                  Scientific 3D isometric ML diorama, real-time comparison leaderboards, radar charts, and interactive demo mode running on port 5173.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Tab 3: REST API Reference */}
        {activeTab === 'api' && (
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(24px) saturate(180%)',
              WebkitBackdropFilter: 'blur(24px) saturate(180%)',
              borderRadius: '26px',
              padding: '36px',
              border: '1px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 20px 50px rgba(30, 27, 75, 0.06)',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '16px',
                marginBottom: '24px',
              }}
            >
              <div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '6px' }}>
                  RESTful API Specifications
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#64748B', margin: 0 }}>
                  Prefix: <code style={{ backgroundColor: '#F1F5F9', padding: '2px 8px', borderRadius: '6px', color: '#4F46E5', fontWeight: 700 }}>/api/v1</code>
                </p>
              </div>

              {/* Filter Pills */}
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                {['all', 'auth', 'projects', 'experiments', 'runs', 'metrics', 'models'].map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setApiFilter(cat)}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '9999px',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      border: 'none',
                      cursor: 'pointer',
                      backgroundColor: apiFilter === cat ? '#4F46E5' : '#F1F5F9',
                      color: apiFilter === cat ? '#FFFFFF' : '#64748B',
                      textTransform: 'capitalize',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Endpoints List */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {filteredEndpoints.map((ep, idx) => (
                <div
                  key={idx}
                  style={{
                    backgroundColor: '#FFFFFF',
                    border: '1px solid #E2E8F0',
                    borderRadius: '14px',
                    padding: '16px 20px',
                    display: 'flex',
                    flexWrap: 'wrap',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: '14px',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                    <span
                      style={{
                        padding: '4px 10px',
                        borderRadius: '6px',
                        fontSize: '0.74rem',
                        fontWeight: 800,
                        backgroundColor:
                          ep.method === 'GET'
                            ? 'rgba(37, 99, 235, 0.1)'
                            : ep.method === 'POST'
                            ? 'rgba(16, 185, 129, 0.1)'
                            : ep.method === 'PUT'
                            ? 'rgba(245, 158, 11, 0.1)'
                            : 'rgba(239, 68, 68, 0.1)',
                        color:
                          ep.method === 'GET'
                            ? '#2563EB'
                            : ep.method === 'POST'
                            ? '#059669'
                            : ep.method === 'PUT'
                            ? '#D97706'
                            : '#DC2626',
                      }}
                    >
                      {ep.method}
                    </span>
                    <span style={{ fontFamily: 'monospace', fontWeight: 700, fontSize: '0.88rem', color: '#1E1B4B' }}>
                      {ep.path}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <span style={{ fontSize: '0.84rem', color: '#64748B' }}>{ep.desc}</span>
                    {ep.auth && (
                      <span
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 700,
                          backgroundColor: '#EEF2FF',
                          color: '#4F46E5',
                          padding: '3px 8px',
                          borderRadius: '9999px',
                        }}
                      >
                        JWT Required
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 4: SDK Test Script */}
        {activeTab === 'script' && (
          <div
            style={{
              backgroundColor: 'rgba(255, 255, 255, 0.88)',
              backdropFilter: 'blur(24px) saturate(180%)',
              WebkitBackdropFilter: 'blur(24px) saturate(180%)',
              borderRadius: '26px',
              padding: '36px',
              border: '1px solid rgba(255, 255, 255, 0.95)',
              boxShadow: '0 20px 50px rgba(30, 27, 75, 0.06)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '6px' }}>
                  ModelLab SDK End-to-End Test Suite
                </h3>
                <p style={{ fontSize: '0.88rem', color: '#64748B', margin: 0 }}>
                  Pre-configured in <code style={{ backgroundColor: '#F1F5F9', padding: '2px 8px', borderRadius: '6px', color: '#4F46E5', fontWeight: 700 }}>test_sdk.py</code>
                </p>
              </div>

              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '5px 12px',
                  borderRadius: '9999px',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                  color: '#059669',
                  fontSize: '0.78rem',
                  fontWeight: 700,
                }}
              >
                <Check size={14} />
                <span>Verified with FastAPI Backend</span>
              </div>
            </div>

            <p style={{ fontSize: '0.9rem', color: '#475569', lineHeight: 1.6, marginBottom: '20px' }}>
              This script tests all major operations: project provisioning, experiment hierarchy, run state lifecycle (<code style={{ color: '#4F46E5' }}>PENDING → RUNNING → COMPLETED</code>), parameter & metric telemetry, checkpoint versioning, and comparative matrix aggregation.
            </p>

            <div
              style={{
                backgroundColor: '#0F172A',
                borderRadius: '16px',
                padding: '24px',
                overflowX: 'auto',
                boxShadow: 'inset 0 2px 10px rgba(0, 0, 0, 0.3)',
              }}
            >
              <pre
                style={{
                  margin: 0,
                  fontSize: '0.84rem',
                  lineHeight: 1.65,
                  fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
                  color: '#F8FAFC',
                }}
              >
                <code>{`# Run from ModelLab root:
python test_sdk.py

# Expected Output:
PROJECT: {'id': 1, 'name': 'SDK Test Project', 'description': 'Testing ModelLab Python SDK'}
EXPERIMENT: {'id': 1, 'project_id': 1, 'name': 'SDK Experiment'}
RUN: {'id': 1, 'experiment_id': 1, 'model_name': 'RandomForest', 'status': 'PENDING'}
STARTED RUN: {'id': 1, 'status': 'RUNNING'}
PARAMETER: {'id': 1, 'run_id': 1, 'name': 'n_estimators', 'value': '100'}
METRIC: {'id': 1, 'run_id': 1, 'name': 'accuracy', 'value': 0.94}
MODEL VERSION: {'id': 1, 'run_id': 1, 'version': 'v1', 'file_path': 'models/random_forest_v1.pkl'}
COMPLETED RUN: {'id': 1, 'status': 'COMPLETED'}
RUN COMPARISON: {'runs': [{'id': 1, 'model_name': 'RandomForest', 'metrics': [...], 'parameters': [...]}]}
PROJECT SUMMARY: {'project_id': 1, 'experiments_count': 1, 'runs_count': 1}`}</code>
              </pre>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};
