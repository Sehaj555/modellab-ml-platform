import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, GitCompare, Database, Sliders, Sparkles, CheckCircle2 } from 'lucide-react';
import { PublicNav } from '../components/common/PublicNav';
import { CosmicBackdrop } from '../components/common/CosmicBackdrop';

const WORKFLOW_STEPS = [
  {
    step: '01',
    icon: Sliders,
    color: 'var(--violet)',
    title: 'Log runs from Python or the Workspace',
    detail: 'Capture hyperparameters, evaluation metrics, training duration, and confusion matrices with zero manual spreadsheets.',
  },
  {
    step: '02',
    icon: Database,
    color: 'var(--cyan)',
    title: 'Version and profile every dataset',
    detail: 'Track exact CSV versions linked to each run and inspect row count deltas, missing values, and standardized distribution shifts.',
  },
  {
    step: '03',
    icon: GitCompare,
    color: 'var(--lime)',
    title: 'Compare runs side-by-side & investigate shifts',
    detail: 'Pinpoint coinciding dataset or hyperparameter changes and receive structured ablation next steps with explicit epistemic guardrails.',
  },
];

export const BenchmarkingPage = () => {
  const navigate = useNavigate();

  return (
    <div style={{ minHeight: '100vh', backgroundColor: 'var(--void)', position: 'relative' }}>
      <CosmicBackdrop />
      <PublicNav activeLink="benchmarking" />

      <main
        style={{
          position: 'relative',
          zIndex: 10,
          maxWidth: '1140px',
          margin: '0 auto',
          padding: '28px clamp(16px, 3vw, 32px) 96px',
        }}
      >
        <div style={{ textAlign: 'center', maxWidth: '760px', margin: '12px auto 52px' }}>
          <span className="cosmic-pill">
            <Sparkles size={12} color="var(--cyan)" />
            <span>THE MODELLAB RESEARCH UNIVERSE</span>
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
            From raw runs to reproducible evidence.
          </h1>
          <p style={{ fontSize: '1rem', color: 'var(--text-secondary)', lineHeight: 1.68, marginTop: 16 }}>
            ModelLab never fabricates sample benchmarks. Sign in to connect your real experiments,
            compare models on live metrics, and inspect dataset-to-run lineage across your projects.
          </p>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(290px, 1fr))',
            gap: '22px',
            marginBottom: '44px',
          }}
        >
          {WORKFLOW_STEPS.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.step} className="cosmic-panel" style={{ padding: '28px', display: 'flex', flexDirection: 'column', gap: '14px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: '12px',
                      background: 'rgba(10, 11, 18, 0.85)',
                      border: '1px solid var(--glass-border)',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={19} color={item.color} />
                  </div>
                  <span className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>
                    STEP {item.step}
                  </span>
                </div>
                <h2 className="font-display" style={{ fontSize: '1.15rem', color: 'var(--off-white)' }}>
                  {item.title}
                </h2>
                <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', lineHeight: 1.62 }}>
                  {item.detail}
                </p>
              </div>
            );
          })}
        </div>

        <section
          className="cosmic-panel"
          style={{
            padding: '32px 36px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '24px',
          }}
        >
          <div style={{ maxWidth: '580px' }}>
            <h3 className="font-display" style={{ fontSize: '1.35rem', color: 'var(--off-white)' }}>
              Built for honest ML experimentation
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: '14px 0 0', display: 'flex', flexDirection: 'column', gap: 9 }}>
              {[
                'Shows only metrics that exist in your database — never forces classification metrics onto regression runs.',
                'Links every run to exact dataset versions and statistical CSV profiles.',
                'Distinguishes observed evidence, hypotheses, and what remains unknown.',
              ].map((line) => (
                <li key={line} style={{ display: 'flex', alignItems: 'flex-start', gap: 9, fontSize: '0.86rem', color: 'var(--text-secondary)' }}>
                  <CheckCircle2 size={15} color="var(--lime)" style={{ flexShrink: 0, marginTop: 2 }} />
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>

          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
            <Link to="/login" className="btn btn-secondary">
              Sign In
            </Link>
            <button
              type="button"
              onClick={() => navigate('/login?auth=register')}
              className="btn btn-primary"
            >
              <span>Enter ModelLab</span>
              <ArrowRight size={15} />
            </button>
          </div>
        </section>
      </main>
    </div>
  );
};
