import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { metricsApi } from '../api/metrics';
import { parametersApi } from '../api/parameters';
import { modelVersionsApi } from '../api/modelVersions';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonTable } from '../components/common/LoadingSkeleton';
import { Play, Plus, Trash2, Check, Cpu, FolderGit2, FlaskConical, Sliders, Tag } from 'lucide-react';
import { useDemoGuard } from '../hooks/useDemoGuard';

export const RunsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [experiments, setExperiments] = useState([]);
  const [runs, setRuns] = useState([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ experimentId: '', model_name: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Active run details modal
  const [activeRun, setActiveRun] = useState(null);
  const [activeMetrics, setActiveMetrics] = useState([]);
  const [activeParams, setActiveParams] = useState([]);
  const [activeVersion, setActiveVersion] = useState(null);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const projList = await projectsApi.getProjects();
      setProjects(projList);

      const activeProjId = selectedProjectId || (projList.length > 0 ? projList[0].id : null);
      if (activeProjId) {
        setSelectedProjectId(activeProjId);
        const exps = await experimentsApi.getExperiments(activeProjId);
        setExperiments(exps);

        if (exps.length > 0) {
          setCreateForm((prev) => ({ ...prev, experimentId: exps[0].id }));
        }

        const allRuns = [];
        await Promise.all(
          exps.map(async (exp) => {
            try {
              const expRuns = await runsApi.getRuns(exp.id);
              const enriched = await Promise.all(
                expRuns.map(async (r) => {
                  let mList = [];
                  try {
                    mList = await metricsApi.getMetrics(r.id);
                  } catch {}
                  return {
                    ...r,
                    experimentName: exp.name,
                    metrics: mList,
                  };
                })
              );
              allRuns.push(...enriched);
            } catch {}
          })
        );
        allRuns.sort((a, b) => b.id - a.id);
        setRuns(allRuns);
      } else {
        setRuns([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load runs');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshIndex]);

  const handleProjectChange = async (newProjId) => {
    setSelectedProjectId(newProjId);
  };

  const handleStart = async (r, e) => {
    e.stopPropagation();
    try {
      await runsApi.startRun(r.experiment_id, r.id);
      toast.success(`Run #${r.id} started.`);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to start run');
    }
  };

  const handleComplete = async (r, e) => {
    e.stopPropagation();
    try {
      await runsApi.completeRun(r.experiment_id, r.id);
      toast.success(`Run #${r.id} marked COMPLETED.`);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to complete run');
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!createForm.experimentId || !createForm.model_name.trim()) return;

    try {
      setIsSubmitting(true);
      await runsApi.createRun(createForm.experimentId, {
        model_name: createForm.model_name.trim(),
      });
      toast.success('Run queued successfully');
      setIsCreateOpen(false);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create run');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsSubmitting(true);
      await runsApi.deleteRun(deleteTarget.experiment_id, deleteTarget.id);
      toast.success(`Run #${deleteTarget.id} deleted`);
      setIsDeleteOpen(false);
      setDeleteTarget(null);
      if (activeRun && activeRun.id === deleteTarget.id) {
        setActiveRun(null);
      }
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete run');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openDetails = async (r) => {
    setActiveRun(r);
    try {
      const [m, p, mv] = await Promise.all([
        metricsApi.getMetrics(r.id),
        parametersApi.getParameters(r.id),
        modelVersionsApi.getModelVersions(r.id),
      ]);
      setActiveMetrics(m);
      setActiveParams(p);
      setActiveVersion(mv && mv.length > 0 ? mv[0] : null);
    } catch {}
  };

  const filteredRuns = runs.filter((r) => {
    if (statusFilter === 'ALL') return true;
    return r.status === statusFilter;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
            Run Executions
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Track, start, and review model execution trials and evaluation metrics
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {projects.length > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Project:</span>
              <select
                className="input-base"
                style={{ width: 'auto', padding: '6px 12px' }}
                value={selectedProjectId}
                onChange={(e) => handleProjectChange(e.target.value)}
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id} style={{ background: 'var(--card)', color: 'var(--text-main)' }}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={guardAction(() => {
              if (experiments.length === 0) {
                toast.info('Create an experiment before queueing a run.');
              } else {
                setIsCreateOpen(true);
              }
            }, 'Please log in to queue runs.')}
            className="btn btn-primary btn-sm"
            disabled={!selectedProjectId}
          >
            <Plus size={15} />
            Queue Run
          </button>
        </div>
      </div>

      {/* Filter pills */}
      <div
        style={{
          display: 'flex',
          gap: '8px',
          padding: '5px',
          backgroundColor: 'rgba(203, 213, 225, 0.45)',
          borderRadius: '9999px',
          border: '1px solid rgba(203, 213, 225, 0.5)',
          width: 'fit-content',
        }}
      >
        {['ALL', 'COMPLETED', 'RUNNING', 'PENDING'].map((status) => (
          <button
            key={status}
            onClick={() => setStatusFilter(status)}
            style={{
              padding: '6px 16px',
              borderRadius: '9999px',
              border: 'none',
              backgroundColor: statusFilter === status ? '#ffffff' : 'transparent',
              color: statusFilter === status ? 'var(--violet-ink)' : 'var(--text-secondary)',
              fontSize: '0.78rem',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease',
              boxShadow: statusFilter === status ? '0 4px 14px rgba(15, 42, 67, 0.08)' : 'none',
            }}
          >
            {status} ({status === 'ALL' ? runs.length : runs.filter((r) => r.status === status).length})
          </button>
        ))}
      </div>

      {loading ? (
        <SkeletonTable rows={5} cols={5} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects found"
          description="Create an ML project first before logging model runs."
          actionLabel="Create Project"
          onAction={guardAction(() => navigate('/projects?create=true'), 'Please log in to create a project.')}
        />
      ) : filteredRuns.length === 0 ? (
        <EmptyState
          icon={Play}
          title="No runs match filter"
          description="Launch a new run trial or change the status filter."
          actionLabel="Launch Run"
          onAction={guardAction(() => {
            if (experiments.length === 0) {
              toast.info('Create an experiment first');
            } else {
              setIsCreateOpen(true);
            }
          }, 'Please log in to launch runs.')}
        />
      ) : (
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Run ID</th>
                <th>Model Architecture</th>
                <th>Experiment</th>
                <th>Status</th>
                <th>Key Metrics</th>
                <th>State Control</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredRuns.map((r) => (
                <tr key={r.id} onClick={() => openDetails(r)} style={{ cursor: 'pointer' }}>
                  <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-main)' }}>#{r.id}</td>
                  <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Cpu size={15} color="var(--violet-ink)" />
                      <span>{r.model_name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{r.experimentName}</td>
                  <td>
                    <StatusBadge status={r.status} size="sm" />
                  </td>
                  <td>
                    {r.metrics && r.metrics.length > 0 ? (
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {r.metrics.slice(0, 2).map((m) => (
                          <span
                            key={m.id}
                            style={{
                              fontSize: '0.72rem',
                              padding: '2px 8px',
                              borderRadius: '9999px',
                              backgroundColor: 'rgba(203, 213, 225, 0.65)',
                              border: '1px solid rgba(203, 213, 225, 0.6)',
                              color: 'var(--text-main)',
                              fontFamily: 'var(--font-mono)',
                              fontWeight: 600,
                            }}
                          >
                            {m.name}: {m.value > 1 ? m.value : `${(m.value * 100).toFixed(1)}%`}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>No metrics</span>
                    )}
                  </td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      {r.status === 'PENDING' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            guardAction(() => handleStart(r, e), 'Please log in to start runs.')();
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                        >
                          <Play size={12} color="var(--violet-ink)" />
                          Start
                        </button>
                      )}
                      {r.status === 'RUNNING' && (
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            guardAction(() => handleComplete(r, e), 'Please log in to complete runs.')();
                          }}
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '3px 8px', fontSize: '0.72rem', borderColor: 'var(--status-completed-border)' }}
                        >
                          <Check size={12} color="var(--status-completed)" />
                          Complete
                        </button>
                      )}
                    </div>
                  </td>
                  <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                    <button
                      onClick={() => {
                        guardAction(() => {
                          setDeleteTarget(r);
                          setIsDeleteOpen(true);
                        }, 'Please log in to delete runs.')();
                      }}
                      className="btn-icon"
                      style={{ color: 'var(--accent-coral)', padding: '6px' }}
                      title="Delete Run"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Queue Run Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Queue Run"
        subtitle="Initialize a new trial in the selected project"
      >
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Experiment Pipeline *
            </label>
            <select
              className="input-base"
              value={createForm.experimentId}
              onChange={(e) => setCreateForm({ ...createForm, experimentId: e.target.value })}
            >
              {experiments.map((e) => (
                <option key={e.id} value={e.id} style={{ background: 'var(--card)', color: 'var(--text-main)' }}>
                  {e.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Model Architecture Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder="e.g. XGBoost, RandomForest, MLP"
              value={createForm.model_name}
              onChange={(e) => setCreateForm({ ...createForm, model_name: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsCreateOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !createForm.model_name.trim()}>
              {isSubmitting ? 'Queueing...' : 'Launch Run'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Inspect Run Details Modal */}
      {activeRun && (
        <Modal
          isOpen={Boolean(activeRun)}
          onClose={() => setActiveRun(null)}
          title={`Run #${activeRun.id} — ${activeRun.model_name}`}
          subtitle={`Experiment: ${activeRun.experimentName}`}
          maxWidth="640px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <StatusBadge status={activeRun.status} />
              <button
                onClick={() => navigate(`/projects/${selectedProjectId}?tab=runs&runId=${activeRun.id}`)}
                className="btn btn-secondary btn-sm"
              >
                Open in Workspace
              </button>
            </div>

            {/* Metrics */}
            <div>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase' }}>
                Metrics ({activeMetrics.length})
              </h4>
              {activeMetrics.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>No metrics recorded</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '8px' }}>
                  {activeMetrics.map((m) => (
                    <div key={m.id} style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-subtle)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', fontWeight: 600 }}>{m.name}</div>
                      <div style={{ fontSize: '1.15rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-main)', marginTop: '2px' }}>
                        {m.value > 1 ? m.value : `${(m.value * 100).toFixed(1)}%`}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Parameters */}
            <div>
              <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase' }}>
                Hyperparameters ({activeParams.length})
              </h4>
              {activeParams.length === 0 ? (
                <div style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>No hyperparameters recorded</div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '8px' }}>
                  {activeParams.map((p) => (
                    <div key={p.id} style={{ padding: '8px 12px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-card-elevated)', border: '1px solid var(--border-subtle)' }}>
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>{p.name}</div>
                      <div style={{ fontSize: '0.85rem', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>{p.value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Model Version */}
            {activeVersion && (
              <div>
                <h4 style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '10px', textTransform: 'uppercase' }}>
                  Artifact Checkpoint
                </h4>
                <div style={{ padding: '12px 16px', borderRadius: 'var(--radius-md)', backgroundColor: 'rgba(107,75,255, 0.14)', border: '1px solid #CFC6FF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{activeVersion.version}</span> &bull; <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{activeVersion.model_name}</span>
                    {activeVersion.file_path && <div style={{ fontSize: '0.75rem', color: 'var(--violet-ink)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>{activeVersion.file_path}</div>}
                  </div>
                </div>
              </div>
            )}
          </div>
        </Modal>
      )}

      {/* Delete confirmation */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Run"
        message={`Are you sure you want to delete Run #${deleteTarget?.id}?`}
        confirmText="Delete Run"
        isLoading={isSubmitting}
      />
    </div>
  );
};
