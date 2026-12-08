import React, { useEffect, useState } from 'react';
import {
  X,
  Sparkles,
  ArrowRight,
  Orbit,
  BrainCircuit,
  Database,
  Code2,
  CheckCircle2,
} from 'lucide-react';

const TOUR_STEPS = [
  {
    id: 'universe',
    badge: '01 · PROJECT UNIVERSE',
    title: 'Explore Projects, Experiments & Runs in Orbit',
    subtitle: 'Spatial 3D visualization backed 1:1 by your PostgreSQL records.',
    icon: Orbit,
    accent: '#A78BFA',
    highlights: [
      'Central planet represents your Project; orbiting planets represent Experiments; moons represent individual Runs.',
      'Click any moon to open the floating Run Inspector with metrics, parameters, dataset version, and training duration.',
      'Switch anytime to the keyboard-accessible Tree View without losing context.',
    ],
  },
  {
    id: 'intelligence',
    badge: '02 · EXPERIMENT INTELLIGENCE',
    title: 'Understand WHY Model Performance Changed',
    subtitle: 'Deterministic statistical evidence + cautious scientific hypotheses.',
    icon: BrainCircuit,
    accent: '#B7FF4A',
    highlights: [
      'Compares runs side-by-side across hyperparameter diffs, training duration, and dataset version shifts.',
      'Structured 6-section reports including What Changed, Supporting Evidence, Next Ablations, and What Remains Unknown.',
      'Reports persist to PostgreSQL history so your research findings are never lost.',
    ],
  },
  {
    id: 'data-papers',
    badge: '03 · DATASETS & RESEARCH LIBRARY',
    title: 'Connect Data Drift & Academic Papers to Runs',
    subtitle: 'Real CSV statistical profiling paired with pgvector PDF search.',
    icon: Database,
    accent: '#6EE7E0',
    highlights: [
      'Upload CSV dataset versions and inspect row deltas, missing-value spikes, and standardized feature shifts.',
      'Ingest research PDFs asynchronously in the background, read distraction-free, and ask citation-backed questions.',
      'Link papers directly to projects and experiments so Milo connects literature to your live metrics.',
    ],
  },
  {
    id: 'sdk-milo',
    badge: '04 · PYTHON SDK & MILO COMPANION',
    title: 'Log Training Runs in 6 Lines of Python',
    subtitle: 'Personal API keys, automatic retries, and context-aware Milo guidance.',
    icon: Code2,
    accent: '#C4B5FD',
    highlights: [
      'Authenticate training scripts cleanly using X-API-Key (mlk_...) generated inside Settings.',
      'Use `with experiment.start_run(...) as run:` for automatic run start, completion, and exception failure tracking.',
      'Ask Milo from any page to explain metrics, compare runs, or recommend next ablations.',
    ],
  },
];

export const CuteVideoModal = ({ isOpen, onClose, onEnterDemo }) => {
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const step = TOUR_STEPS[stepIdx];
  const StepIcon = step.icon;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="ModelLab Interactive Product Tour"
      style={{
        position: 'fixed',
        inset: 0,
        backgroundColor: 'rgba(6, 7, 14, 0.78)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
        zIndex: 9999,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px',
      }}
      onClick={onClose}
    >
      <div
        className="cosmic-panel"
        style={{
          maxWidth: '780px',
          width: '100%',
          overflow: 'hidden',
          border: '1px solid rgba(167, 139, 250, 0.34)',
          boxShadow: '0 32px 80px rgba(0, 0, 0, 0.85), 0 0 48px -18px rgba(167, 139, 250, 0.45)',
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div
          style={{
            padding: '18px 24px',
            borderBottom: '1px solid var(--glass-border)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            background: 'rgba(17, 19, 30, 0.88)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span
              style={{
                width: 8,
                height: 8,
                borderRadius: '50%',
                backgroundColor: 'var(--lime)',
                boxShadow: '0 0 10px var(--lime)',
              }}
            />
            <span className="font-display" style={{ fontSize: '0.94rem', fontWeight: 700, color: 'var(--off-white)' }}>
              ModelLab 2.0 · Interactive Walkthrough
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close product tour"
            className="btn-icon"
            style={{ width: 32, height: 32 }}
          >
            <X size={16} />
          </button>
        </div>

        {/* Step Tabs */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(4, minmax(0, 1fr))',
            gap: '8px',
            padding: '14px 24px',
            background: 'rgba(10, 11, 18, 0.68)',
            borderBottom: '1px solid var(--glass-border)',
          }}
        >
          {TOUR_STEPS.map((s, idx) => {
            const active = idx === stepIdx;
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => setStepIdx(idx)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '7px',
                  padding: '9px 10px',
                  borderRadius: '10px',
                  border: active ? `1px solid ${s.accent}66` : '1px solid var(--glass-border)',
                  background: active ? 'rgba(26, 29, 43, 0.92)' : 'transparent',
                  color: active ? 'var(--off-white)' : 'var(--text-muted)',
                  fontSize: '0.76rem',
                  fontWeight: active ? 600 : 500,
                  cursor: 'pointer',
                }}
              >
                <Icon size={14} color={active ? s.accent : 'currentColor'} />
                <span className="hide-on-mobile">Step {idx + 1}</span>
              </button>
            );
          })}
        </div>

        {/* Interactive Stage */}
        <div
          style={{
            padding: '28px 28px 26px',
            background:
              'radial-gradient(ellipse 65% 85% at 88% 12%, rgba(167, 139, 250, 0.16), transparent 65%), linear-gradient(160deg, rgba(22, 25, 38, 0.96) 0%, rgba(10, 11, 18, 0.98) 100%)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '16px' }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: '14px',
                background: 'rgba(17, 19, 30, 0.9)',
                border: `1px solid ${step.accent}55`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flexShrink: 0,
              }}
            >
              <StepIcon size={22} color={step.accent} />
            </div>
            <div>
              <div className="font-mono" style={{ fontSize: '0.7rem', letterSpacing: '0.09em', color: step.accent }}>
                {step.badge}
              </div>
              <h3 className="font-display" style={{ fontSize: '1.35rem', color: 'var(--off-white)', marginTop: 3 }}>
                {step.title}
              </h3>
            </div>
          </div>

          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: '18px' }}>
            {step.subtitle}
          </p>

          <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'flex', flexDirection: 'column', gap: '11px' }}>
            {step.highlights.map((item) => (
              <li
                key={item}
                style={{
                  display: 'flex',
                  alignItems: 'flex-start',
                  gap: '10px',
                  padding: '11px 14px',
                  borderRadius: '12px',
                  background: 'rgba(10, 11, 18, 0.62)',
                  border: '1px solid var(--glass-border)',
                  fontSize: '0.84rem',
                  color: 'var(--off-white)',
                  lineHeight: 1.55,
                }}
              >
                <CheckCircle2 size={15} color={step.accent} style={{ flexShrink: 0, marginTop: 3 }} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Footer */}
        <div
          style={{
            padding: '16px 24px',
            borderTop: '1px solid var(--glass-border)',
            background: 'rgba(17, 19, 30, 0.92)',
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '12px',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={15} color="var(--violet)" />
            <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              Step {stepIdx + 1} of {TOUR_STEPS.length}
            </span>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            {stepIdx < TOUR_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((i) => i + 1)}
                className="btn btn-secondary btn-sm"
              >
                <span>Next Feature</span>
                <ArrowRight size={13} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setStepIdx(0)}
                className="btn btn-ghost btn-sm"
              >
                Replay Tour
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onClose?.();
                onEnterDemo?.();
              }}
              className="btn btn-primary btn-sm"
            >
              <span>Create Account</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
