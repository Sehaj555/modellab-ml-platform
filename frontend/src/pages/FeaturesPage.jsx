import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Orbit,
  BrainCircuit,
  Database,
  BookOpen,
  Code2,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { PublicNav } from '../components/common/PublicNav';
import { CosmicBackdrop } from '../components/common/CosmicBackdrop';

const CAPABILITIES = [
  {
    icon: Orbit,
    accent: '#A78BFA',
    eyebrow: '01 · ORBITAL WORKSPACE',
    title: 'Visual Project → Experiments → Runs Hierarchy',
    description:
      'Navigate your live ML project database as an interactive 3D orbital system—or switch instantly to an accessible keyboard tree—with real analytics below.',
    tags: ['3D Orbital Scene', 'Accessible Tree', 'Run Lifecycle'],
  },
  {
    icon: BrainCircuit,
    accent: '#B7FF4A',
    eyebrow: '02 · EXPERIMENT INTELLIGENCE',
    title: 'Understand WHY Model Performance Changed',
    description:
      'Generate persisted 6-section investigation reports comparing runs, hyperparameters, training duration, and CSV distribution drift—explicitly highlighting what remains unknown.',
    tags: ['Non-Causation Guardrails', 'Persisted History', 'Ablation Advice'],
  },
  {
    icon: Database,
    accent: '#6EE7E0',
    eyebrow: '03 · DATASET VERSIONING & DRIFT',
    title: 'Real Statistical Profiling Across Versions',
    description:
      'Upload CSV versions to persistent cloud/database storage, inspect missing values and feature distributions, and quantify standardized drift between dataset revisions.',
    tags: ['CSV Profiling', 'Schema Diffs', 'Drift Alerts'],
  },
  {
    icon: BookOpen,
    accent: '#C4B5FD',
    eyebrow: '04 · RESEARCH LIBRARY',
    title: 'Asynchronous PDF Indexing & Semantic Search',
    description:
      'Ingest academic papers via background Celery workers, search across papers with pgvector embeddings, read distraction-free, and link papers straight to experiments.',
    tags: ['pgvector RAG', 'Page Citations', 'Focused Reader'],
  },
  {
    icon: Code2,
    accent: '#B7FF4A',
    eyebrow: '05 · PYTHON SDK',
    title: 'Zero-Friction Logging From Any Training Script',
    description:
      'Log hyperparameters, metrics, dataset versions, and confusion matrices via personal API keys with automatic retries, idempotent upserts, and failure capture.',
    tags: ['Context Manager', 'Personal API Keys', 'Auto-Retry'],
  },
  {
    icon: Sparkles,
    accent: '#6EE7E0',
    eyebrow: '06 · MILO COMPANION',
    title: 'Context-Aware ML Research Companion',
    description:
      'Ask Milo to explain metrics, compare runs, or connect linked papers across every screen—grounded strictly in your workspace records.',
    tags: ['Live DB Context', 'Observed vs Hypothesis', 'Always Accessible'],
  },
];

export const FeaturesPage = () => {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--void)', position: 'relative' }}>
      <CosmicBackdrop />
      <PublicNav activeLink="features" />

      <main
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '1220px',
          margin: '0 auto',
          padding: '28px clamp(16px, 3vw, 32px) 96px',
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: '760px', margin: '12px auto 52px' }}>
          <span className="cosmic-pill">
            <Sparkles size={12} color="var(--lime)" />
            <span>FULL-LIFECYCLE ML RESEARCH PLATFORM</span>
          </span>
          <h1
            className="font-display"
            style={{
              fontSize: 'clamp(2.2rem, 4.4vw, 3.35rem)',
              color: 'var(--off-white)',
              marginTop: 16,
              lineHeight: 1.08,
            }}
          >
            Built for researchers who care <span style={{ color: 'var(--lime)' }}>why</span> results move.
          </h1>
          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', lineHeight: 1.68, marginTop: 16 }}>
            Every chart, report, and companion response in ModelLab is backed directly by your
            recorded PostgreSQL runs, CSV profiles, and indexed research papers.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '22px',
            marginBottom: '48px',
          }}
        >
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <article
                key={cap.eyebrow}
                className="cosmic-panel card-hover"
                style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '14px' }}
              >
                <div
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: '13px',
                    background: 'rgba(10, 11, 18, 0.85)',
                    border: `1px solid ${cap.accent}44`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={20} color={cap.accent} />
                </div>
                <span className="font-mono" style={{ fontSize: '0.7rem', letterSpacing: '0.08em', color: cap.accent }}>
                  {cap.eyebrow}
                </span>
                <h2 className="font-display" style={{ fontSize: '1.18rem', color: 'var(--off-white)' }}>
                  {cap.title}
                </h2>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.62, flex: 1 }}>
                  {cap.description}
                </p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '7px', paddingTop: 8 }}>
                  {cap.tags.map((tag) => (
                    <span
                      key={tag}
                      className="font-mono"
                      style={{
                        fontSize: '0.7rem',
                        padding: '4px 10px',
                        borderRadius: '9999px',
                        background: 'rgba(10, 11, 18, 0.65)',
                        border: '1px solid var(--glass-border)',
                        color: 'var(--text-muted)',
                      }}
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </article>
            );
          })}
        </div>

        <div
          className="cosmic-panel"
          style={{
            padding: '32px 36px',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '20px',
            background:
              'linear-gradient(100deg, rgba(167, 139, 250, 0.16) 0%, rgba(17, 19, 30, 0.9) 60%, rgba(183, 255, 74, 0.08) 100%)',
          }}
        >
          <div>
            <h3 className="font-display" style={{ fontSize: '1.35rem', color: 'var(--off-white)' }}>
              Ready to launch your research universe?
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 6 }}>
              Create your account, generate a personal API key, and log your first run in minutes.
            </p>
          </div>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/docs" className="btn btn-secondary">
              Read SDK Docs
            </Link>
            <button
              type="button"
              onClick={() => navigate('/login?auth=register')}
              className="btn btn-primary"
            >
              <span>Create Account</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
