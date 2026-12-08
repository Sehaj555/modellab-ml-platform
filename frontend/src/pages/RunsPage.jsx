import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Play, CheckCircle2, XCircle, Trash2, Cpu, ArrowUpRight, Layers } from 'lucide-react';
import { projectsApi } from '../api/projects';
import { runsApi } from '../api/runs';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { formatDuration, formatMetricValue } from '../components/workspace/RunInspectorPanel';

export const RunsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [runs, setRuns] = useState([]);
  const [primaryMetric, setPrimaryMetric] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const projList = await projectsApi.getProjects();
      setProjects(projList);
      const activeId = selectedProjectId || (projList[0]?.id ? String(projList[0].id) : '');
      if (activeId) {
        setSelectedProjectId(activeId);
        const ws = await projectsApi.getProjectWorkspace(activeId);
        setRuns(ws.runs || []);
        setPrimaryMetric(ws.summary?.primary_metric_name || '');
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

  const visibleRuns =
    statusFilter === 'ALL' ? runs : runs.filter((r) => r.status === statusFilter);

  const handleTransition = async (run, action) => {
    try {
      if (action === 'start') await runsApi.startRun(run.experiment_id, run.id);
      else if (action === 'complete') await runsApi.completeRun(run.experiment_id, run.id);
      else if (action === 'fail') await runsApi.failRun(run.experiment_id, run.id);
      toast.success(`Run #${run.id} updated`);
      await loadData();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span className="cosmic-pill">
            <Cpu size={12} color="var(--cyan)" />
            <span>TRAINING RUNS</span>
          </span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.15rem)', color: 'var(--off-white)', marginTop: 10 }}>
            Experiment Runs
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            Track every training run lifecycle, duration, dataset version, and evaluation score.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {projects.length > 0 && (
            <select
              aria-label="Select project"
              className="input-base"
              style={{ width: 'auto', minWidth: 190, height: 38 }}
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>{p.name}</option>
              ))}
            </select>
          )}
          <select
            aria-label="Filter by status"
            className="input-base"
            style={{ width: 'auto', minWidth: 135, height: 38 }}
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="ALL">All Statuses</option>
            <option value="PENDING">Pending</option>
            <option value="RUNNING">Running</option>
            <option value="COMPLETED">Completed</option>
            <option value="FAILED">Failed</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 220, borderRadius: 20 }} />
      ) : visibleRuns.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No runs found"
          description="Create a run inside your Project Universe or log one directly using the ModelLab Python SDK."
          actionLabel="Open Project Universe"
          onAction={() => navigate(selectedProjectId ? `/projects/${selectedProjectId}` : '/projects')}
        />
      ) : (
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Run</th>
                <th>Experiment</th>
                <th>Model</th>
                <th>Dataset</th>
                <th>Duration</th>
                <th>Status</th>
                {primaryMetric && <th style={{ textTransform: 'capitalize' }}>{primaryMetric.replace(/_/g, ' ')}</th>}
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleRuns.map((r) => (
                <tr key={r.id}>
                  <td className="font-mono" style={{ fontWeight: 600, color: 'var(--off-white)' }}>Run #{r.id}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>{r.experiment_name}</td>
                  <td style={{ fontWeight: 600 }}>{r.model_name}</td>
                  <td className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--cyan)' }}>
                    {r.dataset_version ? `${r.dataset_version.dataset_name || 'Dataset'} v${r.dataset_version.version_number}` : '—'}
                  </td>
                  <td className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {formatDuration(r.duration_seconds, r.status)}
                  </td>
                  <td><StatusBadge status={r.status} size="sm" /></td>
                  {primaryMetric && (
                    <td className="font-mono" style={{ color: 'var(--lime)', fontWeight: 600 }}>
                      {r.metrics?.[primaryMetric] != null ? formatMetricValue(primaryMetric, r.metrics[primaryMetric]) : '—'}
                    </td>
                  )}
                  <td style={{ textAlign: 'right' }}>
                    <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      {r.status === 'PENDING' && (
                        <button type="button" className="btn-icon" style={{ width: 28, height: 28 }} title="Start Run" onClick={() => handleTransition(r, 'start')}>
                          <Play size={12} color="var(--lime)" />
                        </button>
                      )}
                      {r.status === 'RUNNING' && (
                        <>
                          <button type="button" className="btn-icon" style={{ width: 28, height: 28 }} title="Complete Run" onClick={() => handleTransition(r, 'complete')}>
                            <CheckCircle2 size={12} color="var(--lime)" />
                          </button>
                          <button type="button" className="btn-icon" style={{ width: 28, height: 28 }} title="Mark Failed" onClick={() => handleTransition(r, 'fail')}>
                            <XCircle size={12} color="var(--coral)" />
                          </button>
                        </>
                      )}
                      <Link
                        to={`/projects/${selectedProjectId}/experiments/${r.experiment_id}/runs/${r.id}`}
                        className="btn btn-secondary btn-sm"
                        style={{ padding: '4px 10px', fontSize: '0.74rem', textDecoration: 'none' }}
                      >
                        <span>Details</span>
                        <ArrowUpRight size={12} />
                      </Link>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ width: 28, height: 28, color: 'var(--coral)' }}
                        title="Delete run"
                        onClick={() => setDeleteTarget(r)}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <ConfirmModal
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={async () => {
          await runsApi.deleteRun(deleteTarget.experiment_id, deleteTarget.id);
          toast.success(`Deleted Run #${deleteTarget.id}`);
          setDeleteTarget(null);
          await loadData();
        }}
        title="Delete Run?"
        message={`Delete Run #${deleteTarget?.id} (${deleteTarget?.model_name}) and its logged metrics and parameters?`}
        confirmText="Delete Run"
      />
    </div>
  );
};
