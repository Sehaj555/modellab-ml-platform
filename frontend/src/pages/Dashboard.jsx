import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import {
  Play,
  Check,
  Plus,
  ArrowUpRight,
  Orbit,
  BookOpen,
  Sparkles,
  FlaskConical,
  Layers,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { projectsApi } from '../api/projects';
import { runsApi } from '../api/runs';
import { StatusBadge } from '../components/common/StatusBadge';
import { EmptyState } from '../components/common/EmptyState';
import { formatDuration, formatMetricValue } from '../components/workspace/RunInspectorPanel';

export const Dashboard = () => {
  const { user } = useAuth();
  const { guardAction } = useDemoGuard();
  const navigate = useNavigate();
  const toast = useToast();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedPid, setSelectedPid] = useState(null);
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [runsLoading, setRunsLoading] = useState(false);

  useEffect(() => {
    setLoading(true);
    projectsApi
      .getProjects()
      .then((list) => {
        setProjects(list);
        setSelectedPid((cur) => (cur && list.some((p) => p.id === cur) ? cur : list[0]?.id ?? null));
      })
      .catch((err) => toast.error(err.message || 'Failed to load projects'))
      .finally(() => setLoading(false));
  }, [refreshIndex, toast]);

  const loadWorkspace = useCallback(async () => {
    if (!selectedPid) {
      setWorkspace(null);
      return;
    }
    setRunsLoading(true);
    try {
      const ws = await projectsApi.getProjectWorkspace(selectedPid);
      setWorkspace(ws);
    } catch (err) {
      toast.error(err.message || 'Unable to load project runs');
    } finally {
      setRunsLoading(false);
    }
  }, [selectedPid, toast]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace, refreshIndex]);

  const handleRunAction = (run, kind) => {
    guardAction(async () => {
      try {
        await (kind === 'start' ? runsApi.startRun : runsApi.completeRun)(run.experiment_id, run.id);
        toast.success(kind === 'start' ? `Run #${run.id} started` : `Run #${run.id} completed`);
        loadWorkspace();
      } catch (err) {
        toast.error(err.message || 'Action failed');
      }
    }, `Please sign in to ${kind} runs.`)();
  };

  const activeProject = projects.find((p) => p.id === selectedPid);
  const runs = workspace?.runs || [];
  const primaryMetric = workspace?.summary?.primary_metric_name || '';
  const completedCount = runs.filter((r) => r.status === 'COMPLETED').length;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
      {/* Welcome Hero Banner */}
      <section
        className="cosmic-panel"
        style={{
          padding: 'clamp(24px, 3.5vw, 38px)',
          background:
            'radial-gradient(ellipse 60% 100% at 92% 15%, rgba(167, 139, 250, 0.2), transparent 65%), radial-gradient(ellipse 40% 70% at 74% 85%, rgba(183, 255, 74, 0.08), transparent 60%), linear-gradient(160deg, rgba(26, 29, 43, 0.88) 0%, rgba(14, 16, 26, 0.94) 100%)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '24px',
        }}
      >
        <div style={{ maxWidth: '600px' }}>
          <span className="cosmic-pill" style={{ marginBottom: '14px' }}>
            RESEARCH COMMAND
          </span>
          <h1
            className="font-display"
            style={{
              fontSize: 'clamp(1.8rem, 3.2vw, 2.5rem)',
              marginTop: '12px',
              color: 'var(--off-white)',
            }}
          >
            Welcome back, <span style={{ color: 'var(--lime)' }}>{user?.username || 'Researcher'}</span>.
          </h1>
          <p
            style={{
              fontSize: '0.96rem',
              color: 'var(--text-secondary)',
              marginTop: '10px',
              lineHeight: 1.6,
            }}
          >
            Step into a project universe to inspect experiments, compare dataset versions, or explore
            your grounded research paper library.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={guardAction(
              () => navigate('/projects?create=true'),
              'Please sign in to create a new project.'
            )}
            className="btn btn-primary"
          >
            <Plus size={16} />
            <span>New Project</span>
          </button>

          {activeProject && (
            <Link to={`/projects/${activeProject.id}`} className="btn btn-secondary">
              <Orbit size={16} color="var(--violet)" />
              <span>Open Active Universe</span>
            </Link>
          )}
        </div>
      </section>

      {/* Quick Portals */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))',
          gap: '16px',
        }}
      >
        <Link
          to="/projects"
          className="cosmic-panel card-hover"
          style={{
            padding: '20px 22px',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Active Projects</div>
            <div className="font-display" style={{ fontSize: '1.8rem', fontWeight: 700, color: 'var(--off-white)', marginTop: 4 }}>
              {loading ? '–' : projects.length}
            </div>
          </div>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '12px',
              background: 'var(--violet-dim)',
              border: '1px solid var(--violet-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Layers size={19} color="var(--violet)" />
          </div>
        </Link>

        <Link
          to="/research-library"
          className="cosmic-panel card-hover"
          style={{
            padding: '20px 22px',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Research Library</div>
            <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--off-white)', marginTop: 8 }}>
              Papers &amp; RAG Q&amp;A
            </div>
          </div>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '12px',
              background: 'var(--cyan-dim)',
              border: '1px solid var(--cyan-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <BookOpen size={19} color="var(--cyan)" />
          </div>
        </Link>

        <Link
          to="/intelligence"
          className="cosmic-panel card-hover"
          style={{
            padding: '20px 22px',
            textDecoration: 'none',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>Experiment Intelligence</div>
            <div className="font-display" style={{ fontSize: '1.05rem', fontWeight: 600, color: 'var(--off-white)', marginTop: 8 }}>
              Investigate metric shifts
            </div>
          </div>
          <div
            style={{
              width: 42,
              height: 42,
              borderRadius: '12px',
              background: 'var(--lime-dim)',
              border: '1px solid var(--lime-border)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Sparkles size={19} color="var(--lime)" />
          </div>
        </Link>
      </section>

      {/* Projects & Recent Runs Split */}
      <section
        style={{
          display: 'grid',
          gridTemplateColumns: 'minmax(240px, 300px) minmax(0, 1fr)',
          gap: '24px',
          alignItems: 'start',
        }}
        className="home-split-grid"
      >
        {/* Project Selector Column */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <h2 style={{ fontSize: '1.1rem', color: 'var(--off-white)' }}>Your Projects</h2>
            <Link to="/projects" style={{ fontSize: '0.78rem', color: 'var(--violet)', textDecoration: 'none' }}>
              All →
            </Link>
          </div>

          {loading ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div className="skeleton" style={{ height: 70 }} />
              <div className="skeleton" style={{ height: 70 }} />
            </div>
          ) : projects.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No projects yet"
              description="Create your first research project to launch experiments."
              actionLabel="Create Project"
              onAction={guardAction(
                () => navigate('/projects?create=true'),
                'Please sign in to create a project.'
              )}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {projects.map((p) => {
                const isSelected = p.id === selectedPid;
                return (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setSelectedPid(p.id)}
                    style={{
                      width: '100%',
                      textAlign: 'left',
                      padding: '15px 16px',
                      borderRadius: '14px',
                      cursor: 'pointer',
                      border: isSelected
                        ? '1px solid rgba(183, 255, 74, 0.36)'
                        : '1px solid var(--glass-border)',
                      background: isSelected
                        ? 'linear-gradient(135deg, rgba(183, 255, 74, 0.1) 0%, rgba(167, 139, 250, 0.12) 100%)'
                        : 'rgba(17, 19, 30, 0.7)',
                      transition: 'all var(--transition-fast)',
                    }}
                  >
                    <div
                      className="font-display"
                      style={{
                        fontSize: '0.94rem',
                        fontWeight: 600,
                        color: isSelected ? 'var(--lime)' : 'var(--off-white)',
                      }}
                    >
                      {p.name}
                    </div>
                    <div
                      style={{
                        fontSize: '0.78rem',
                        color: 'var(--text-muted)',
                        marginTop: 4,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {p.description || 'Active research workspace'}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Runs Feed for Selected Project (powered by cached workspace payload) */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '12px',
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.2rem', color: 'var(--off-white)' }}>
                {activeProject ? activeProject.name : 'Recent Runs'}
              </h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: 2 }}>
                {runs.length > 0
                  ? `${completedCount} of ${runs.length} runs completed`
                  : 'Select a project to inspect its run activity'}
              </p>
            </div>

            {activeProject && (
              <Link
                to={`/projects/${activeProject.id}`}
                className="btn btn-violet btn-sm"
              >
                <span>Open Project Universe</span>
                <ArrowUpRight size={14} />
              </Link>
            )}
          </div>

          {runsLoading ? (
            <div className="cosmic-panel" style={{ padding: 24 }}>
              <div className="skeleton" style={{ height: 140 }} />
            </div>
          ) : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Model</th>
                    <th>Experiment</th>
                    <th>Dataset</th>
                    <th>Duration</th>
                    <th>Status</th>
                    <th style={{ textTransform: 'capitalize' }}>
                      {primaryMetric ? primaryMetric.replace(/_/g, ' ') : 'Score'}
                    </th>
                    <th style={{ textAlign: 'right' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={7}
                        style={{
                          textAlign: 'center',
                          padding: '40px 20px',
                          color: 'var(--text-muted)',
                        }}
                      >
                        No runs recorded in this project yet.
                      </td>
                    </tr>
                  ) : (
                    runs.slice(0, 10).map((r) => {
                      const metricKey =
                        (primaryMetric && r.metrics?.[primaryMetric] != null && primaryMetric) ||
                        Object.keys(r.metrics || {})[0] ||
                        '';
                      const metricVal = metricKey ? r.metrics?.[metricKey] : null;
                      return (
                        <tr key={r.id}>
                          <td style={{ fontWeight: 600 }}>
                            {r.model_name}{' '}
                            <span className="font-mono" style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                              #{r.id}
                            </span>
                          </td>
                          <td style={{ color: 'var(--text-secondary)' }}>{r.experiment_name}</td>
                          <td className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--cyan)' }}>
                            {r.dataset_version
                              ? `${r.dataset_version.dataset_name || 'Dataset'} v${r.dataset_version.version_number}`
                              : '—'}
                          </td>
                          <td className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                            {formatDuration(r.duration_seconds, r.status)}
                          </td>
                          <td>
                            <StatusBadge status={r.status} size="sm" />
                          </td>
                          <td className="font-mono" style={{ fontWeight: 600, color: 'var(--lime)' }}>
                            {metricVal != null ? formatMetricValue(metricKey, metricVal) : '—'}
                          </td>
                          <td style={{ textAlign: 'right' }}>
                            {r.status === 'PENDING' && (
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleRunAction(r, 'start')}
                              >
                                <Play size={12} />
                                <span>Start</span>
                              </button>
                            )}
                            {r.status === 'RUNNING' && (
                              <button
                                type="button"
                                className="btn btn-primary btn-sm"
                                onClick={() => handleRunAction(r, 'complete')}
                              >
                                <Check size={12} />
                                <span>Complete</span>
                              </button>
                            )}
                            {(r.status === 'COMPLETED' || r.status === 'FAILED') && activeProject && (
                              <Link
                                to={`/projects/${activeProject.id}/experiments/${r.experiment_id}/runs/${r.id}`}
                                className="btn btn-ghost btn-sm"
                              >
                                Details →
                              </Link>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>

      <style>{`
        @media (max-width: 860px) {
          .home-split-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
