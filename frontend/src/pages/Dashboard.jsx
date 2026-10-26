import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Play, Check, TrendingUp, Sparkles, Layers } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { NeuralNet } from '../components/common/NeuralNet';

const acc = (r) => r.metrics?.find((m) => m.name === 'accuracy')?.value;

export const Dashboard = () => {
  const { isDemo } = useAuth();
  const { guardAction } = useDemoGuard();
  const navigate = useNavigate();
  const toast = useToast();
  const { refreshIndex } = useOutletContext() || {};
  const [projects, setProjects] = useState([]);
  const [pid, setPid] = useState(null);
  const [runs, setRuns] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    projectsApi.getProjects()
      .then((p) => { setProjects(p); setPid((cur) => cur ?? p[0]?.id ?? null); })
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, [refreshIndex, toast]);

  const loadRuns = useCallback(async () => {
    if (!pid) return setRuns([]);
    try {
      const exps = await experimentsApi.getExperiments(pid);
      const all = await Promise.all(exps.map(async (x) =>
        (await runsApi.getRuns(x.id)).map((r) => ({ ...r, experiment_id: x.id, experiment: x.name }))));
      setRuns(all.flat().sort((a, b) => b.id - a.id));
    } catch (e) { toast.error(e.message || 'Couldn’t load runs'); }
  }, [pid, toast]);

  useEffect(() => { loadRuns(); }, [loadRuns, refreshIndex]);

  const act = async (run, kind) => {
    guardAction(async () => {
      try {
        await (kind === 'start' ? runsApi.startRun : runsApi.completeRun)(run.experiment_id, run.id);
        toast.success(kind === 'start' ? `Run ${run.id} started` : `Run ${run.id} completed`);
        loadRuns();
      } catch (e) { toast.error(e.message || 'That didn’t work'); }
    }, `Please log in to ${kind} runs.`)();
  };

  const active = projects.find((p) => p.id === pid);
  const done = runs.filter((r) => r.status === 'COMPLETED').length;
  // Chronological order for progression (oldest to newest)
  const scored = runs.filter((r) => acc(r) != null).slice(0, 6).reverse();

  return (
    <>
      <section className="hero" style={{ position: 'relative' }}>
        <div>
          <h1>A space for what’s next.</h1>
          <p>Log runs, compare models and keep every checkpoint, from the first hypothesis to the best result.</p>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={guardAction(() => navigate('/projects?create=true'), 'Please log in to create a new project.')}
              className="btn btn-primary"
            >
              New project
            </button>
            <Link to="/compare" className="btn btn-secondary">Compare runs</Link>
          </div>
        </div>
        <div style={{ position: 'relative' }}>
          {isDemo && <span className="sticker">Sample data</span>}
          <NeuralNet height={440} />
        </div>
      </section>

      <section className="workspace">
        <div>
          <h2 style={{ fontSize: '1.5rem', letterSpacing: '-.02em', marginBottom: 16, color: '#1E1B4B' }}>
            Your projects
          </h2>
          {loading ? (
            <div className="skeleton" style={{ height: 160 }} />
          ) : projects.length === 0 ? (
            <p style={{ color: 'var(--ink-2)', fontSize: '.9rem' }}>
              No projects yet.{' '}
              <button
                onClick={guardAction(() => navigate('/projects?create=true'), 'Please log in to create a project.')}
                style={{ background: 'none', border: 'none', padding: 0, color: 'var(--orange)', fontWeight: 600, cursor: 'pointer', font: 'inherit' }}
              >
                Create the first one.
              </button>
            </p>
          ) : (
            projects.map((p) => (
              <button key={p.id} className={`proj-item ${p.id === pid ? 'on' : ''}`} onClick={() => setPid(p.id)}>
                <span style={{ fontWeight: 700 }}>{p.name}</span>
                <small>{p.description || 'No description provided'}</small>
              </button>
            ))
          )}
        </div>

        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 16 }}>
            <h2 style={{ fontSize: '1.5rem', letterSpacing: '-.02em', color: '#1E1B4B' }}>
              {active?.name || 'Runs'}
            </h2>
            {active && (
              <Link to={`/projects/${active.id}`} style={{ color: 'var(--orange)', fontSize: '.86rem', fontWeight: 600 }}>
                Open project workspace →
              </Link>
            )}
          </div>

          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Model</th>
                  <th>Experiment</th>
                  <th>Status</th>
                  <th>Accuracy</th>
                  <th style={{ textAlign: 'right' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {runs.length === 0 && (
                  <tr>
                    <td colSpan={5} style={{ color: 'var(--ink-3)', textAlign: 'center', padding: '32px' }}>
                      No runs in this project yet.
                    </td>
                  </tr>
                )}
                {runs.map((r) => (
                  <tr key={r.id}>
                    <td style={{ fontWeight: 700, color: '#1E1B4B' }}>
                      {r.model_name} <span style={{ color: 'var(--ink-3)', fontWeight: 500 }}>#{r.id}</span>
                    </td>
                    <td style={{ color: 'var(--ink-2)' }}>{r.experiment}</td>
                    <td>
                      <span className={`status-badge ${r.status.toLowerCase()}`}>
                        {r.status.toLowerCase()}
                      </span>
                    </td>
                    <td style={{ fontWeight: 700, color: '#1E1B4B' }}>
                      {acc(r) != null ? `${(acc(r) * 100).toFixed(1)}%` : '–'}
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      {r.status === 'PENDING' && (
                        <button className="btn btn-secondary btn-sm" onClick={() => act(r, 'start')}>
                          <Play size={12} />Start
                        </button>
                      )}
                      {r.status === 'RUNNING' && (
                        <button className="btn btn-primary btn-sm" onClick={() => act(r, 'complete')}>
                          <Check size={12} />Complete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Meaningful Performance Progression Section (Replaces empty colorful blocks) */}
          <div className="notebook">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10, marginBottom: 18 }}>
              <div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
                  Progress is a process.
                </h3>
                <p style={{ color: 'var(--ink-3)', fontSize: '0.86rem', marginTop: 3 }}>
                  <strong>{done}</strong> of <strong>{runs.length}</strong> runs completed in this project.
                </p>
              </div>
              <span
                style={{
                  fontSize: '0.74rem',
                  fontWeight: 700,
                  color: 'var(--orange)',
                  background: 'var(--violet-pale)',
                  padding: '4px 12px',
                  borderRadius: 999,
                  border: '1px solid #DDD6FE',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                }}
              >
                <TrendingUp size={13} /> Evaluation History
              </span>
            </div>

            {scored.length === 0 ? (
              <p style={{ color: 'var(--ink-3)', fontSize: '0.86rem', padding: '16px 0' }}>
                No evaluated runs recorded yet. Start and complete a run above to track model improvement.
              </p>
            ) : (
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: `repeat(auto-fit, minmax(180px, 1fr))`,
                  gap: 14,
                  marginTop: 14,
                }}
              >
                {scored.map((r, idx) => {
                  const accuracyPct = acc(r) != null ? (acc(r) * 100).toFixed(1) : null;
                  const prevAcc = idx > 0 && acc(scored[idx - 1]) != null ? (acc(scored[idx - 1]) * 100) : null;
                  const delta = prevAcc && accuracyPct ? (accuracyPct - prevAcc).toFixed(1) : null;
                  const isLatest = idx === scored.length - 1;

                  return (
                    <div
                      key={r.id}
                      style={{
                        background: '#FFFFFF',
                        border: isLatest ? '1.5px solid var(--orange)' : '1px solid var(--line)',
                        borderRadius: 8,
                        padding: '14px 16px',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        boxShadow: isLatest
                          ? '0 6px 16px -2px rgba(79, 70, 229, 0.15)'
                          : '0 1px 3px rgba(15, 23, 42, 0.04)',
                        position: 'relative',
                        transition: 'all 0.15s ease',
                      }}
                    >
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                          <span style={{ fontSize: '0.76rem', fontWeight: 700, color: 'var(--ink-3)' }}>
                            Run #{r.id}
                          </span>
                          <span
                            className={`status-badge ${r.status.toLowerCase()}`}
                            style={{ fontSize: '0.66rem', padding: '1px 6px' }}
                          >
                            {r.status.toLowerCase()}
                          </span>
                        </div>
                        <div
                          style={{
                            fontSize: '0.9rem',
                            fontWeight: 700,
                            color: '#1E1B4B',
                            whiteSpace: 'nowrap',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                          }}
                          title={r.model_name}
                        >
                          {r.model_name}
                        </div>
                      </div>

                      <div style={{ marginTop: 14 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                          <span style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1E1B4B' }}>
                            {accuracyPct ? `${accuracyPct}%` : '–'}
                          </span>
                          {delta && (
                            <span
                              style={{
                                fontSize: '0.72rem',
                                fontWeight: 700,
                                color: delta >= 0 ? '#059669' : '#DC2626',
                              }}
                            >
                              {delta >= 0 ? `+${delta}%` : `${delta}%`}
                            </span>
                          )}
                        </div>

                        {/* Progress Meter */}
                        <div style={{ width: '100%', height: 6, background: 'var(--paper-2)', borderRadius: 3, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${accuracyPct || 0}%`,
                              height: '100%',
                              background: isLatest
                                ? 'linear-gradient(90deg, #4F46E5, #2563EB)'
                                : 'linear-gradient(90deg, #818CF8, #6366F1)',
                              borderRadius: 3,
                              transition: 'width 0.4s ease',
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
};
