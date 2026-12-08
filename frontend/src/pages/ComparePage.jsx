import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { GitCompare, Sliders, BarChart3, ArrowUpRight, Sparkles } from 'lucide-react';
import { projectsApi } from '../api/projects';
import { useToast } from '../context/ToastContext';
import { useMilo } from '../context/MiloContext';
import { ComparisonChart } from '../components/charts/ComparisonChart';
import { EmptyState } from '../components/common/EmptyState';
import { StatusBadge } from '../components/common/StatusBadge';
import { formatMetricValue } from '../components/workspace/RunInspectorPanel';

export const ComparePage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { setMiloContext } = useMilo();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [runs, setRuns] = useState([]);
  const [selectedRunIds, setSelectedRunIds] = useState(new Set());
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const projList = await projectsApi.getProjects();
      setProjects(projList);
      const activeId = selectedProjectId || (projList[0]?.id ? String(projList[0].id) : '');
      if (activeId) {
        setSelectedProjectId(activeId);
        const ws = await projectsApi.getProjectWorkspace(activeId);
        const wsRuns = ws.runs || [];
        setRuns(wsRuns);
        setSelectedRunIds(new Set(wsRuns.slice(0, 4).map((r) => r.id)));
        setMiloContext({
          contextType: 'project',
          contextId: Number(activeId),
          label: ws.project?.name || `Project #${activeId}`,
        });
      } else {
        setRuns([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load runs for comparison');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, setMiloContext, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshIndex]);

  const toggleRun = (id) => {
    setSelectedRunIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (next.size > 1) next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const selectedRuns = useMemo(
    () => runs.filter((r) => selectedRunIds.has(r.id)),
    [runs, selectedRunIds]
  );

  const allMetricKeys = useMemo(
    () => Array.from(new Set(selectedRuns.flatMap((r) => Object.keys(r.metrics || {})))).sort(),
    [selectedRuns]
  );

  const allParamKeys = useMemo(
    () => Array.from(new Set(selectedRuns.flatMap((r) => Object.keys(r.parameters || {})))).sort(),
    [selectedRuns]
  );

  const chartGroups = useMemo(
    () =>
      selectedRuns
        .filter((r) => Object.keys(r.metrics || {}).length > 0)
        .map((r) => ({
          id: r.id,
          label: `Run #${r.id} (${r.model_name})`,
          metrics: r.metrics || {},
        })),
    [selectedRuns]
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span className="cosmic-pill">
            <GitCompare size={12} color="var(--lime)" />
            <span>RUN COMPARISON ENGINE</span>
          </span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.15rem)', color: 'var(--off-white)', marginTop: 10 }}>
            Compare Runs Side-by-Side
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            Compare metrics, hyperparameters, and dataset versions across runs in your project.
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {projects.length > 0 && (
            <select
              aria-label="Select project"
              className="input-base"
              style={{ width: 'auto', minWidth: 190, height: 38 }}
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}
          {selectedProjectId && (
            <Link to={`/intelligence?projectId=${selectedProjectId}`} className="btn btn-primary btn-sm">
              <Sparkles size={14} />
              <span>Investigate Shifts</span>
            </Link>
          )}
        </div>
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 240, borderRadius: 20 }} />
      ) : runs.length === 0 ? (
        <EmptyState
          icon={GitCompare}
          title="No runs available to compare"
          description="Log runs via the Project Universe or Python SDK to compare metrics and hyperparameters side-by-side."
          actionLabel="Open Project Universe"
          onAction={() => navigate('/projects')}
        />
      ) : (
        <>
          {/* Run Selector Pills */}
          <section className="cosmic-panel" style={{ padding: '18px 22px' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.07em', marginBottom: 10 }}>
              Select Runs ({selectedRunIds.size} of {runs.length})
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {runs.map((r) => {
                const active = selectedRunIds.has(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRun(r.id)}
                    style={{
                      padding: '6px 13px',
                      borderRadius: '9999px',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                      border: active ? '1px solid var(--lime-border)' : '1px solid var(--glass-border)',
                      background: active ? 'var(--lime-dim)' : 'rgba(10, 11, 18, 0.6)',
                      color: active ? 'var(--lime)' : 'var(--text-secondary)',
                      cursor: 'pointer',
                    }}
                  >
                    Run #{r.id} · {r.model_name}
                  </button>
                );
              })}
            </div>
          </section>

          {chartGroups.length > 0 && (
            <ComparisonChart groups={chartGroups} title="Metric Comparison Across Selected Runs" height={240} />
          )}

          {/* Metrics Matrix */}
          <section className="cosmic-panel" style={{ padding: '22px 24px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <BarChart3 size={16} color="var(--lime)" />
              <h2 className="font-display" style={{ fontSize: '1.06rem', color: 'var(--off-white)' }}>
                Metrics Matrix
              </h2>
            </div>
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Run</th>
                    <th>Model</th>
                    <th>Dataset</th>
                    <th>Status</th>
                    {allMetricKeys.map((k) => (
                      <th key={k} style={{ textTransform: 'capitalize' }}>{k.replace(/_/g, ' ')}</th>
                    ))}
                    <th style={{ textAlign: 'right' }}>Details</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedRuns.map((r) => (
                    <tr key={r.id}>
                      <td className="font-mono" style={{ fontWeight: 600, color: 'var(--off-white)' }}>Run #{r.id}</td>
                      <td>{r.model_name}</td>
                      <td className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--cyan)' }}>
                        {r.dataset_version ? `${r.dataset_version.dataset_name || 'Dataset'} v${r.dataset_version.version_number}` : '—'}
                      </td>
                      <td><StatusBadge status={r.status} size="sm" /></td>
                      {allMetricKeys.map((k) => (
                        <td key={k} className="font-mono" style={{ color: r.metrics?.[k] != null ? 'var(--lime)' : 'var(--text-dim)' }}>
                          {r.metrics?.[k] != null ? formatMetricValue(k, r.metrics[k]) : '—'}
                        </td>
                      ))}
                      <td style={{ textAlign: 'right' }}>
                        <Link
                          to={`/projects/${selectedProjectId}/experiments/${r.experiment_id}/runs/${r.id}`}
                          style={{ color: 'var(--cyan)', fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                        >
                          <span>Open</span>
                          <ArrowUpRight size={12} />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Hyperparameters Diff Table */}
          {allParamKeys.length > 0 && (
            <section className="cosmic-panel" style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <Sliders size={16} color="var(--violet)" />
                <h2 className="font-display" style={{ fontSize: '1.06rem', color: 'var(--off-white)' }}>
                  Hyperparameter Diff
                </h2>
              </div>
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Parameter</th>
                      {selectedRuns.map((r) => (
                        <th key={r.id} className="font-mono">Run #{r.id}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {allParamKeys.map((pKey) => {
                      const vals = selectedRuns.map((r) => r.parameters?.[pKey] ?? '—');
                      const differs = new Set(vals).size > 1;
                      return (
                        <tr key={pKey} style={{ background: differs ? 'rgba(167, 139, 250, 0.06)' : undefined }}>
                          <td className="font-mono" style={{ color: differs ? 'var(--lime)' : 'var(--lavender)' }}>
                            {pKey}
                          </td>
                          {vals.map((v, idx) => (
                            <td key={idx} className="font-mono" style={{ color: 'var(--off-white)' }}>
                              {v}
                            </td>
                          ))}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
