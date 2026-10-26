import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { metricsApi } from '../api/metrics';
import { parametersApi } from '../api/parameters';
import { useToast } from '../context/ToastContext';
import { ComparisonChart } from '../components/charts/ComparisonChart';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonCardList } from '../components/common/LoadingSkeleton';
import { GitCompare, Award, Sliders, FolderGit2, Check, BarChart3, Layers } from 'lucide-react';
import { useDemoGuard } from '../hooks/useDemoGuard';

export const ComparePage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { guardAction } = useDemoGuard();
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

      const activeProjId = selectedProjectId || (projList.length > 0 ? projList[0].id : null);
      if (activeProjId) {
        setSelectedProjectId(activeProjId);
        const exps = await experimentsApi.getExperiments(activeProjId);
        const allRunsList = [];

        await Promise.all(
          exps.map(async (exp) => {
            try {
              const expRuns = await runsApi.getRuns(exp.id);
              const enriched = await Promise.all(
                expRuns.map(async (r) => {
                  let mList = [];
                  let pList = [];
                  try {
                    mList = await metricsApi.getMetrics(r.id);
                  } catch {}
                  try {
                    pList = await parametersApi.getParameters(r.id);
                  } catch {}

                  const metricsObj = {};
                  mList.forEach((m) => {
                    metricsObj[m.name] = m.value;
                  });

                  const paramsObj = {};
                  pList.forEach((p) => {
                    paramsObj[p.name] = p.value;
                  });

                  return {
                    ...r,
                    run_id: r.id,
                    experimentName: exp.name,
                    metrics: metricsObj,
                    parameters: paramsObj,
                  };
                })
              );
              allRunsList.push(...enriched);
            } catch {}
          })
        );

        allRunsList.sort((a, b) => b.id - a.id);
        setRuns(allRunsList);

        const initial = new Set(allRunsList.slice(0, 3).map((r) => r.id));
        setSelectedRunIds(initial);
      } else {
        setRuns([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load comparison data');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshIndex]);

  const handleProjectChange = (id) => {
    setSelectedProjectId(id);
    setSelectedRunIds(new Set());
  };

  const toggleRun = (id) => {
    setSelectedRunIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const comparedRuns = useMemo(() => {
    return runs.filter((r) => selectedRunIds.has(r.id));
  }, [runs, selectedRunIds]);

  const allMetricKeys = useMemo(() => {
    return Array.from(new Set(comparedRuns.flatMap((r) => Object.keys(r.metrics || {}))));
  }, [comparedRuns]);

  const allParamKeys = useMemo(() => {
    return Array.from(new Set(comparedRuns.flatMap((r) => Object.keys(r.parameters || {}))));
  }, [comparedRuns]);

  const maxValuesPerMetric = useMemo(() => {
    const maxMap = {};
    allMetricKeys.forEach((k) => {
      let maxV = -Infinity;
      comparedRuns.forEach((r) => {
        const v = Number(r.metrics?.[k]);
        if (!isNaN(v) && v > maxV) maxV = v;
      });
      if (maxV !== -Infinity) maxMap[k] = maxV;
    });
    return maxMap;
  }, [allMetricKeys, comparedRuns]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Header & Project Selector */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
            Run Benchmark & Comparison Suite
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Multi-run metric comparison, hyperparameter differential matrix, and model rankings
          </p>
        </div>

        {projects.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontWeight: 600 }}>Active Project:</span>
            <select
              className="input-base"
              style={{ width: 'auto', padding: '6px 12px', minWidth: '180px', backgroundColor: 'var(--card)' }}
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Summary KPI Strip */}
      {projects.length > 0 && runs.length > 0 && (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', border: '1px solid var(--border-card)', padding: '8px 16px', borderRadius: 10, fontSize: '0.82rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
            <BarChart3 size={16} color="#4F46E5" />
            <span>Comparing: <strong style={{ color: '#4F46E5' }}>{selectedRunIds.size}</strong> of {runs.length} runs</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', border: '1px solid var(--border-card)', padding: '8px 16px', borderRadius: 10, fontSize: '0.82rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
            <Layers size={16} color="#7C3AED" />
            <span>Metrics Tracked: <strong>{allMetricKeys.length}</strong> parameters</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', border: '1px solid var(--border-card)', padding: '8px 16px', borderRadius: 10, fontSize: '0.82rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
            <FolderGit2 size={16} color="#2563EB" />
            <span>Project: <strong>{projects.find((p) => p.id === selectedProjectId)?.name || 'None'}</strong></span>
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonCardList count={3} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects available"
          description="Create a project with runs to compare models and parameters."
          actionLabel="Create Project"
          onAction={guardAction(() => navigate('/projects?create=true'), 'Please log in to create a project.')}
        />
      ) : runs.length === 0 ? (
        <EmptyState
          icon={GitCompare}
          title="No runs in this project"
          description="Execute runs in this workspace to benchmark accuracy, latency, and hyperparameters."
          actionLabel="Open Project Workspace"
          onAction={() => navigate(`/projects/${selectedProjectId}`)}
        />
      ) : (
        <>
          {/* Interactive Trial Selection Bar */}
          <div
            style={{
              backgroundColor: '#FFFFFF',
              border: '1px solid var(--border-card)',
              borderRadius: 'var(--radius-lg)',
              padding: '18px 22px',
              boxShadow: 'var(--card-shadow)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '8px' }}>
              <div style={{ fontSize: '0.82rem', fontWeight: 800, color: '#1E1B4B', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Select Trials to Compare ({selectedRunIds.size} of {runs.length} selected)
              </div>
              <div style={{ display: 'flex', gap: '6px' }}>
                <button
                  onClick={() => setSelectedRunIds(new Set(runs.map((r) => r.id)))}
                  className="btn btn-ghost btn-sm"
                  style={{ color: '#4F46E5', fontWeight: 700 }}
                >
                  Select All
                </button>
                <button
                  onClick={() => setSelectedRunIds(new Set())}
                  className="btn btn-ghost btn-sm"
                  style={{ color: '#64748B' }}
                >
                  Clear Selection
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {runs.map((r) => {
                const isSelected = selectedRunIds.has(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRun(r.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '7px 16px',
                      borderRadius: '9999px',
                      border: isSelected ? '1px solid #6366F1' : '1px solid #E2E8F0',
                      backgroundColor: isSelected ? '#EEF2FF' : '#FFFFFF',
                      color: isSelected ? '#1E1B4B' : '#64748B',
                      fontSize: '0.81rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all var(--transition-fast)',
                      boxShadow: isSelected ? '0 2px 8px rgba(99, 102, 241, 0.16)' : 'none',
                    }}
                  >
                    <span
                      style={{
                        width: 14,
                        height: 14,
                        borderRadius: '9999px',
                        border: isSelected ? '1px solid #4F46E5' : '1px solid #CBD5E1',
                        backgroundColor: isSelected ? '#4F46E5' : 'transparent',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        fontSize: '10px',
                        flexShrink: 0,
                      }}
                    >
                      {isSelected && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>Run #{r.id}</span>
                    <span style={{ color: isSelected ? '#4338CA' : '#94A3B8', fontSize: '0.75rem', fontWeight: 500 }}>
                      ({r.model_name})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {comparedRuns.length === 0 ? (
            <div
              style={{
                backgroundColor: 'var(--card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '48px',
                textAlign: 'center',
                color: 'var(--text-muted)',
              }}
            >
              Select at least one trial above to activate the comparison engine.
            </div>
          ) : (
            <>
              {/* Dynamic Grouped Comparison Bar Chart */}
              <ComparisonChart runs={comparedRuns} height={320} />

              {/* Performance Ranking Leaderboard */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--border-card)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '22px 26px',
                  boxShadow: 'var(--card-shadow)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
                    Model Performance Leaderboard
                  </h3>
                  <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Ranked by primary evaluation metric
                  </span>
                </div>
                
                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: '90px' }}>Rank</th>
                        <th>Run ID</th>
                        <th>Architecture</th>
                        <th>Experiment</th>
                        {allMetricKeys.map((k) => (
                          <th key={k} style={{ textTransform: 'capitalize' }}>
                            {k.replace(/_/g, ' ')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {[...comparedRuns]
                        .sort((a, b) => {
                          const valA = Number(Object.values(a.metrics || {})[0]) || 0;
                          const valB = Number(Object.values(b.metrics || {})[0]) || 0;
                          return valB - valA;
                        })
                        .map((r, rank) => (
                          <tr key={r.id}>
                            <td>
                              <span
                                style={{
                                  fontFamily: 'var(--font-mono)',
                                  fontWeight: 800,
                                  fontSize: '0.75rem',
                                  color: rank === 0 ? '#FFFFFF' : '#64748B',
                                  display: 'inline-flex',
                                  alignItems: 'center',
                                  gap: '4px',
                                  padding: rank === 0 ? '3px 10px' : '2px 8px',
                                  borderRadius: '9999px',
                                  background: rank === 0 ? 'linear-gradient(135deg, #4F46E5 0%, #7C3AED 100%)' : 'rgba(241, 245, 249, 0.8)',
                                  boxShadow: rank === 0 ? '0 2px 6px rgba(79, 70, 229, 0.35)' : 'none',
                                }}
                              >
                                {rank === 0 && <Award size={12} color="#FFFFFF" />}
                                #{rank + 1}
                              </span>
                            </td>
                            <td style={{ fontWeight: 700, fontFamily: 'var(--font-mono)', color: '#1E1B4B' }}>Run #{r.id}</td>
                            <td style={{ color: '#1E1B4B', fontWeight: 700 }}>{r.model_name}</td>
                            <td style={{ color: '#64748B' }}>{r.experimentName}</td>
                            {allMetricKeys.map((mk) => {
                              const val = r.metrics?.[mk];
                              const isTop = val !== undefined && val === maxValuesPerMetric[mk];

                              return (
                                <td key={mk} style={{ fontFamily: 'var(--font-mono)', fontWeight: 700 }}>
                                  {val !== undefined ? (
                                    <span
                                      style={{
                                        color: isTop ? '#4338CA' : '#1E1B4B',
                                        backgroundColor: isTop ? 'rgba(79, 70, 229, 0.12)' : 'transparent',
                                        border: isTop ? '1px solid rgba(79, 70, 229, 0.25)' : 'none',
                                        padding: isTop ? '3px 10px' : '0',
                                        borderRadius: '9999px',
                                      }}
                                    >
                                      {Number(val) > 1 ? Number(val).toFixed(2) : `${(Number(val) * 100).toFixed(1)}%`}
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>—</span>
                                  )}
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Hyperparameter Matrix */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--border-card)',
                  borderRadius: 'var(--radius-lg)',
                  padding: '22px 26px',
                  boxShadow: 'var(--card-shadow)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                  <h3 style={{ fontSize: '1.05rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
                    Hyperparameter Configuration Differential
                  </h3>
                  <span style={{ fontSize: '0.76rem', color: '#64748B' }}>
                    Rows with variance across models are highlighted
                  </span>
                </div>

                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th style={{ width: '220px' }}>Parameter</th>
                        {comparedRuns.map((r) => (
                          <th key={r.id}>
                            Run #{r.id} ({r.model_name})
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {allParamKeys.length === 0 ? (
                        <tr>
                          <td colSpan={comparedRuns.length + 1} style={{ textAlign: 'center', color: 'var(--text-dim)', padding: '24px' }}>
                            No hyperparameters recorded across the selected runs.
                          </td>
                        </tr>
                      ) : (
                        allParamKeys.map((pKey) => {
                          const values = comparedRuns.map((r) => r.parameters?.[pKey]);
                          const isDiff = new Set(values).size > 1;

                          return (
                            <tr key={pKey} style={{ backgroundColor: isDiff ? 'rgba(79, 70, 229, 0.05)' : undefined }}>
                              <td style={{ fontWeight: 700, color: isDiff ? '#1E1B4B' : 'var(--text-secondary)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <Sliders size={13} color={isDiff ? '#4F46E5' : 'currentColor'} />
                                  <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.8rem' }}>{pKey}</span>
                                </div>
                              </td>
                              {comparedRuns.map((r) => (
                                <td key={r.id} style={{ fontFamily: 'var(--font-mono)' }}>
                                  {r.parameters?.[pKey] !== undefined ? (
                                    <span style={{ color: isDiff ? '#1E1B4B' : 'var(--text-secondary)', fontWeight: isDiff ? 700 : 500 }}>
                                      {r.parameters[pKey]}
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>—</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
};
