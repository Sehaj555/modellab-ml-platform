import React from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { PublicNav } from '../components/common/PublicNav';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Activity,
  BarChart3,
  Layers,
  GitCompare,
  Sparkles,
  ArrowRight,
  Cpu,
  CheckCircle2,
  TrendingUp,
  ShieldCheck,
} from 'lucide-react';

export const FeaturesPage = () => {
  const navigate = useNavigate();
  const { loginDemo } = useAuth();
  const toast = useToast();

  const handleDemoAccess = () => {
    loginDemo();
    toast.success('Welcome to ModelLab Demo Workspace!');
    navigate('/');
  };

  const featureList = [
    {
      icon: Activity,
      iconColor: '#4F46E5',
      iconBg: 'rgba(79, 70, 229, 0.1)',
      title: 'Automated Experiment Tracking',
      description:
        'Continuously log loss curves, validation metrics, epoch accuracy trajectories, and hardware telemetry across distributed training runs.',
      badges: ['Real-time Telemetry', 'Loss & Accuracy', 'Hyperparameters'],
      metrics: [
        { label: 'Tracking Overhead', val: '< 0.5%' },
        { label: 'Sampling Rate', val: '100 Hz' },
      ],
    },
    {
      icon: BarChart3,
      iconColor: '#2563EB',
      iconBg: 'rgba(37, 99, 235, 0.1)',
      title: 'Multi-Model Benchmarking Matrix',
      description:
        'Evaluate candidate architectures side-by-side with radar charts, Pareto efficiency frontiers, and automated accuracy vs. latency ranking.',
      badges: ['Interactive Radar Charts', 'Accuracy Leaderboard', 'Latency Profiling'],
      metrics: [
        { label: 'Comparison Engine', val: 'Instant' },
        { label: 'Visual Dimensions', val: '8+ Metrics' },
      ],
    },
    {
      icon: Layers,
      iconColor: '#7C3AED',
      iconBg: 'rgba(124, 58, 237, 0.1)',
      title: 'Model Artifacts & Checkpoints',
      description:
        'Store and organize model weights, dataset partitions, serialized pipelines, and evaluation checkpoints with end-to-end lineage tracking.',
      badges: ['Weight Artifacts', 'Dataset Versions', 'Lineage Graph'],
      metrics: [
        { label: 'Storage Formats', val: 'ONNX, PT, PKL' },
        { label: 'Reproducibility', val: 'Deterministic' },
      ],
    },
    {
      icon: GitCompare,
      iconColor: '#059669',
      iconBg: 'rgba(16, 185, 129, 0.1)',
      title: 'Delta & Regression Analysis',
      description:
        'Detect regression risks and pinpoint hyperparameter correlations instantly before rolling out candidate models to downstream pipelines.',
      badges: ['Metric Delta View', 'Trial Filtering', 'Parameter Sensitivity'],
      metrics: [
        { label: 'Regression Detection', val: 'Automated' },
        { label: 'Confidence Deltas', val: '±0.01% Precision' },
      ],
    },
  ];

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
      <PublicNav activeLink="features" />

      {/* Main Content */}
      <main style={{ width: '100%', maxWidth: '1240px', margin: '0 auto', flex: 1 }}>
        {/* Hero Section */}
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '20px auto 48px' }}>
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
              marginBottom: '16px',
            }}
          >
            <Sparkles size={13} color="#4F46E5" />
            <span>Full-Lifecycle ML Workbench</span>
          </div>

          <h1
            style={{
              fontSize: 'clamp(2.4rem, 4.2vw, 3.4rem)',
              fontWeight: 800,
              color: '#1E1B4B',
              lineHeight: 1.1,
              letterSpacing: '-0.035em',
              marginBottom: '16px',
            }}
          >
            Everything you need to train, compare & ship models.
          </h1>

          <p
            style={{
              fontSize: '1.05rem',
              color: '#475569',
              lineHeight: 1.6,
              margin: '0 auto',
              fontWeight: 500,
              maxWidth: '640px',
            }}
          >
            Built specifically for machine learning researchers, data scientists, and engineers who need clean experimentation tracking and benchmarking without workflow overhead.
          </p>
        </div>

        {/* Feature Grid */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
            gap: '24px',
            marginBottom: '48px',
          }}
        >
          {featureList.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                style={{
                  backgroundColor: 'rgba(255, 255, 255, 0.82)',
                  backdropFilter: 'blur(20px) saturate(180%)',
                  WebkitBackdropFilter: 'blur(20px) saturate(180%)',
                  borderRadius: '24px',
                  padding: '30px',
                  border: '1px solid rgba(255, 255, 255, 0.9)',
                  boxShadow: '0 12px 32px rgba(30, 27, 75, 0.05)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = '0 18px 40px rgba(30, 27, 75, 0.09)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = '0 12px 32px rgba(30, 27, 75, 0.05)';
                }}
              >
                <div>
                  <div
                    style={{
                      width: '48px',
                      height: '48px',
                      borderRadius: '16px',
                      backgroundColor: feat.iconBg,
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      marginBottom: '20px',
                    }}
                  >
                    <Icon size={24} color={feat.iconColor} />
                  </div>

                  <h3
                    style={{
                      fontSize: '1.25rem',
                      fontWeight: 800,
                      color: '#1E1B4B',
                      marginBottom: '10px',
                      letterSpacing: '-0.02em',
                    }}
                  >
                    {feat.title}
                  </h3>

                  <p
                    style={{
                      fontSize: '0.88rem',
                      color: '#475569',
                      lineHeight: 1.55,
                      marginBottom: '20px',
                    }}
                  >
                    {feat.description}
                  </p>

                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginBottom: '24px' }}>
                    {feat.badges.map((b, bIdx) => (
                      <span
                        key={bIdx}
                        style={{
                          fontSize: '0.74rem',
                          fontWeight: 700,
                          backgroundColor: '#F1F5F9',
                          color: '#334155',
                          padding: '4px 10px',
                          borderRadius: '9999px',
                        }}
                      >
                        {b}
                      </span>
                    ))}
                  </div>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    paddingTop: '16px',
                    borderTop: '1px solid rgba(226, 232, 240, 0.8)',
                  }}
                >
                  {feat.metrics.map((m, mIdx) => (
                    <div key={mIdx}>
                      <div style={{ fontSize: '0.72rem', color: '#64748B', fontWeight: 600 }}>{m.label}</div>
                      <div style={{ fontSize: '0.95rem', color: '#1E1B4B', fontWeight: 800 }}>{m.val}</div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA Card */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.85)',
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            borderRadius: '26px',
            padding: '36px 40px',
            border: '1px solid rgba(255, 255, 255, 0.95)',
            boxShadow: '0 20px 50px rgba(30, 27, 75, 0.07)',
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '24px',
          }}
        >
          <div>
            <h3 style={{ fontSize: '1.4rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '6px' }}>
              Ready to benchmark your models?
            </h3>
            <p style={{ fontSize: '0.92rem', color: '#475569', margin: 0 }}>
              Launch our interactive demo workspace pre-loaded with multi-trial experiment data.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link
              to="/benchmarking"
              className="btn btn-secondary"
              style={{
                borderRadius: '9999px',
                padding: '10px 20px',
                fontSize: '0.85rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Explore Benchmarking →
            </Link>
            <button
              type="button"
              onClick={handleDemoAccess}
              style={{
                borderRadius: '9999px',
                padding: '11px 24px',
                fontSize: '0.86rem',
                fontWeight: 700,
                background: 'linear-gradient(135deg, #4F46E5 0%, #2563EB 50%, #7C3AED 100%)',
                color: '#FFFFFF',
                border: 'none',
                cursor: 'pointer',
                boxShadow: '0 8px 20px rgba(79, 70, 229, 0.35)',
                transition: 'all 0.15s ease',
              }}
            >
              Launch Demo Workspace
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
