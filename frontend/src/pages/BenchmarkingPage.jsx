import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { PublicNav } from '../components/common/PublicNav';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  Award,
  BarChart3,
  GitCompare,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  Sliders,
  Layers,
  Cpu,
  Zap,
} from 'lucide-react';

export const BenchmarkingPage = () => {
  const navigate = useNavigate();
  const { loginDemo } = useAuth();
  const toast = useToast();

  const handleDemoCompare = () => {
    loginDemo();
    toast.success('Opening ModelLab Comparison Engine!');
    navigate('/compare');
  };

  const sampleModels = [
    {
      id: 'm1',
      name: 'XGBoost-Ensemble-v3',
      framework: 'XGBoost 2.0',
      accuracy: 98.4,
      f1: 0.982,
      latency: 12,
      memory: '4.2 MB',
      color: '#4F46E5',
      isChampion: true,
    },
    {
      id: 'm2',
      name: 'ResNet-50-Classifier',
      framework: 'PyTorch 2.3',
      accuracy: 94.2,
      f1: 0.938,
      latency: 48,
      memory: '98.5 MB',
      color: '#2563EB',
      isChampion: false,
    },
    {
      id: 'm3',
      name: 'BERT-Mini-Distilled',
      framework: 'HuggingFace',
      accuracy: 91.0,
      f1: 0.905,
      latency: 32,
      memory: '45.0 MB',
      color: '#7C3AED',
      isChampion: false,
    },
    {
      id: 'm4',
      name: 'LightGBM-FastBaseline',
      framework: 'LightGBM',
      accuracy: 86.5,
      f1: 0.85,
      latency: 8,
      memory: '2.1 MB',
      color: '#0284C7',
      isChampion: false,
    },
  ];

  const [selectedIds, setSelectedIds] = useState(new Set(['m1', 'm2', 'm3', 'm4']));
  const [activeMetric, setActiveMetric] = useState('accuracy'); // 'accuracy' | 'f1' | 'latency'

  const toggleModel = (id) => {
    const next = new Set(selectedIds);
    if (next.has(id)) {
      if (next.size > 1) next.delete(id);
    } else {
      next.add(id);
    }
    setSelectedIds(next);
  };

  const filteredModels = sampleModels.filter((m) => selectedIds.has(m.id));

  // Sort based on active metric
  const sortedModels = [...filteredModels].sort((a, b) => {
    if (activeMetric === 'latency') return a.latency - b.latency; // lower is better
    return b[activeMetric] - a[activeMetric]; // higher is better
  });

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
      <PublicNav activeLink="benchmarking" />

      {/* Main Content */}
      <main style={{ width: '100%', maxWidth: '1240px', margin: '0 auto', flex: 1 }}>
        {/* Header */}
        <div style={{ textAlign: 'center', maxWidth: '780px', margin: '20px auto 40px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '5px 14px',
              borderRadius: '9999px',
              backgroundColor: 'rgba(16, 185, 129, 0.1)',
              border: '1px solid rgba(16, 185, 129, 0.25)',
              fontSize: '0.75rem',
              fontWeight: 700,
              color: '#047857',
              marginBottom: '16px',
            }}
          >
            <Award size={13} color="#10B981" />
            <span>Interactive Benchmarking Suite</span>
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
            Benchmark, compare & rank models.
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
            Directly evaluate trade-offs between validation accuracy, F1 score, inference latency, and resource footprint across candidate architectures.
          </p>
        </div>

        {/* Interactive Benchmark Matrix Container */}
        <div
          style={{
            backgroundColor: 'rgba(255, 255, 255, 0.85)',
            backdropFilter: 'blur(24px) saturate(180%)',
            WebkitBackdropFilter: 'blur(24px) saturate(180%)',
            borderRadius: '26px',
            padding: '32px',
            border: '1px solid rgba(255, 255, 255, 0.95)',
            boxShadow: '0 20px 50px rgba(30, 27, 75, 0.06)',
            marginBottom: '36px',
          }}
        >
          {/* Controls Bar: Model Selectors & Metric Tabs */}
          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '16px',
              marginBottom: '28px',
              paddingBottom: '20px',
              borderBottom: '1px solid rgba(226, 232, 240, 0.8)',
            }}
          >
            {/* Model Selection Pills */}
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Select Models to Compare ({selectedIds.size} of {sampleModels.length})
              </div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                {sampleModels.map((m) => {
                  const isSel = selectedIds.has(m.id);
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => toggleModel(m.id)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '9999px',
                        fontSize: '0.82rem',
                        fontWeight: 700,
                        border: isSel ? `2px solid ${m.color}` : '1px solid #CBD5E1',
                        backgroundColor: isSel ? 'rgba(79, 70, 229, 0.08)' : '#FFFFFF',
                        color: isSel ? '#1E1B4B' : '#64748B',
                        cursor: 'pointer',
                        display: 'flex',
                        alignItems: 'center',
                        gap: '6px',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <span
                        style={{
                          width: 8,
                          height: 8,
                          borderRadius: '50%',
                          backgroundColor: isSel ? m.color : '#94A3B8',
                        }}
                      />
                      <span>{m.name}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Metric Switcher */}
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#64748B', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Evaluation Metric
              </div>
              <div
                style={{
                  display: 'flex',
                  backgroundColor: '#F1F5F9',
                  borderRadius: '9999px',
                  padding: '3px',
                }}
              >
                {[
                  { key: 'accuracy', label: 'Accuracy (%)' },
                  { key: 'f1', label: 'F1 Score' },
                  { key: 'latency', label: 'Latency (ms)' },
                ].map((met) => {
                  const isAct = activeMetric === met.key;
                  return (
                    <button
                      key={met.key}
                      type="button"
                      onClick={() => setActiveMetric(met.key)}
                      style={{
                        padding: '6px 14px',
                        borderRadius: '9999px',
                        fontSize: '0.8rem',
                        fontWeight: 700,
                        border: 'none',
                        cursor: 'pointer',
                        backgroundColor: isAct ? '#FFFFFF' : 'transparent',
                        color: isAct ? '#1E1B4B' : '#64748B',
                        boxShadow: isAct ? '0 2px 8px rgba(0,0,0,0.06)' : 'none',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      {met.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Comparative Visualization Bars */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', marginBottom: '32px' }}>
            {sortedModels.map((m, idx) => {
              const val = m[activeMetric];
              // Percentage calculation
              let barPct = 0;
              if (activeMetric === 'accuracy') barPct = val;
              else if (activeMetric === 'f1') barPct = val * 100;
              else if (activeMetric === 'latency') barPct = Math.max(15, 100 - (val / 50) * 80);

              const isTop = idx === 0;

              return (
                <div key={m.id}>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginBottom: '6px',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <span
                        style={{
                          fontSize: '0.84rem',
                          fontWeight: 800,
                          color: isTop ? '#10B981' : '#64748B',
                        }}
                      >
                        #{idx + 1}
                      </span>
                      <span style={{ fontSize: '0.92rem', fontWeight: 700, color: '#1E1B4B' }}>
                        {m.name}
                      </span>
                      <span style={{ fontSize: '0.74rem', color: '#64748B', backgroundColor: '#F1F5F9', padding: '2px 8px', borderRadius: '9999px' }}>
                        {m.framework}
                      </span>
                      {isTop && (
                        <span
                          style={{
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            color: '#059669',
                            backgroundColor: 'rgba(16, 185, 129, 0.12)',
                            padding: '2px 8px',
                            borderRadius: '9999px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          ⭐ Top Performer
                        </span>
                      )}
                    </div>
                    <div style={{ fontSize: '0.95rem', fontWeight: 800, color: '#1E1B4B' }}>
                      {activeMetric === 'accuracy' && `${val.toFixed(1)}%`}
                      {activeMetric === 'f1' && val.toFixed(3)}
                      {activeMetric === 'latency' && `${val} ms`}
                    </div>
                  </div>

                  {/* Bar track */}
                  <div
                    style={{
                      width: '100%',
                      height: '14px',
                      backgroundColor: '#F1F5F9',
                      borderRadius: '9999px',
                      overflow: 'hidden',
                      position: 'relative',
                    }}
                  >
                    <div
                      style={{
                        width: `${barPct}%`,
                        height: '100%',
                        borderRadius: '9999px',
                        background: isTop
                          ? 'linear-gradient(90deg, #10B981 0%, #059669 100%)'
                          : `linear-gradient(90deg, ${m.color} 0%, #2563EB 100%)`,
                        transition: 'width 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          {/* Ranking Table */}
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '0.86rem' }}>
              <thead>
                <tr style={{ borderBottom: '2px solid #E2E8F0', color: '#64748B' }}>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Rank</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Model Candidate</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Framework</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Accuracy</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>F1-Score</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Latency</th>
                  <th style={{ padding: '10px 14px', fontWeight: 700 }}>Footprint</th>
                </tr>
              </thead>
              <tbody>
                {sortedModels.map((m, idx) => (
                  <tr
                    key={m.id}
                    style={{
                      borderBottom: '1px solid #F1F5F9',
                      backgroundColor: idx === 0 ? 'rgba(16, 185, 129, 0.04)' : 'transparent',
                    }}
                  >
                    <td style={{ padding: '12px 14px', fontWeight: 800, color: idx === 0 ? '#10B981' : '#64748B' }}>
                      {idx === 0 ? '🥇 #1' : idx === 1 ? '🥈 #2' : idx === 2 ? '🥉 #3' : `#${idx + 1}`}
                    </td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#1E1B4B' }}>{m.name}</td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{m.framework}</td>
                    <td style={{ padding: '12px 14px', fontWeight: 700, color: '#1E1B4B' }}>{m.accuracy}%</td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{m.f1}</td>
                    <td style={{ padding: '12px 14px', color: '#475569' }}>{m.latency} ms</td>
                    <td style={{ padding: '12px 14px', color: '#64748B' }}>{m.memory}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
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
              Want to compare your custom models?
            </h3>
            <p style={{ fontSize: '0.92rem', color: '#475569', margin: 0 }}>
              Launch the full comparison engine with multi-metric radar charts, trial filters, and parameter diffs.
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap' }}>
            <Link
              to="/login"
              className="btn btn-secondary"
              style={{
                borderRadius: '9999px',
                padding: '10px 20px',
                fontSize: '0.85rem',
                fontWeight: 700,
                textDecoration: 'none',
              }}
            >
              Sign In to Account
            </Link>
            <button
              type="button"
              onClick={handleDemoCompare}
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
              Open Comparison Engine →
            </button>
          </div>
        </div>
      </main>
    </div>
  );
};
