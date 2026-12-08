import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FlaskConical,
  Layers,
  Award,
  TrendingUp,
  Database,
  ArrowUpRight,
  Sparkles,
} from 'lucide-react';
import { MetricTrendChart } from '../charts/MetricTrendChart';
import { ComparisonChart } from '../charts/ComparisonChart';
import { LossCurveChart } from '../charts/LossCurveChart';
import { StatusBadge } from '../common/StatusBadge';
import { formatMetricValue, formatDuration } from './RunInspectorPanel';

export const ProjectAnalyticsSection = ({
  projectId,
  summary = {},
  experiments = [],
  runs = [],
  datasets = [],
  selectedRunId,
  onSelectRun,
}) => {
  const [expFilter, setExpFilter] = useState('ALL');
  const [datasetFilter, setDatasetFilter] = useState('ALL');
  const [metricOverride, setMetricOverride] = useState('');

  const availableMetrics = summary.available_metrics || [];
  const activeMetric =
    metricOverride && availableMetrics.includes(metricOverride)
      ? metricOverride
      : summary.primary_metric_name || availableMetrics[0] || '';

  // All dataset versions linked to any run in this project
  const linkedDatasetVersions = useMemo(() => {
    const map = new Map();
    runs.forEach((r) => {
      if (r.dataset_version) {
        map.set(r.dataset_version.id, {
          id: r.dataset_version.id,
          label: `${r.dataset_version.dataset_name || 'Dataset'} v${r.dataset_version.version_number}`,
          changeDescription: r.dataset_version.change_description,
        });
      }
    });
    return Array.from(map.values());
  }, [runs]);

  // Apply real filters
  const filteredRuns = useMemo(() => {
    return runs.filter((r) => {
      if (expFilter !== 'ALL' && String(r.experiment_id) !== String(expFilter)) return false;
      if (
        datasetFilter !== 'ALL' &&
        String(r.dataset_version_id || '') !== String(datasetFilter)
      ) {
        return false;
      }
      return true;
    });
  }, [runs, expFilter, datasetFilter]);

  // Live filtered KPIs
  const filteredStats = useMemo(() => {
    const isLowerBetter = activeMetric.toLowerCase().includes('loss');
    const scored = filteredRuns.filter((r) => activeMetric && r.metrics?.[activeMetric] != null);
    const vals = scored.map((r) => Number(r.metrics[activeMetric]));
    let bestVal = null;
    let bestRun = null;
    scored.forEach((r) => {
      const v = Number(r.metrics[activeMetric]);
      if (bestVal === null || (isLowerBetter ? v < bestVal : v > bestVal)) {
        bestVal = v;
        bestRun = r;
      }
    });
    const durations = filteredRuns
      .map((r) => r.duration_seconds)
      .filter((d) => d != null && !Number.isNaN(Number(d)));
    return {
      totalRuns: filteredRuns.length,
      completedRuns: filteredRuns.filter((r) => r.status === 'COMPLETED').length,
      failedRuns: filteredRuns.filter((r) => r.status === 'FAILED').length,
      avgDuration: durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : null,
      bestVal,
      bestRun,
      avgVal: vals.length > 0 ? vals.reduce((a, b) => a + b, 0) / vals.length : null,
    };
  }, [filteredRuns, activeMetric]);

  // Multi-series chronological trend grouped by Experiment
  const multiSeriesTrend = useMemo(() => {
    if (!activeMetric) return [];
    const byExp = new Map();
    [...filteredRuns]
      .sort((a, b) => a.id - b.id)
      .forEach((r) => {
        if (r.metrics?.[activeMetric] == null) return;
        const key = r.experiment_name || `Exp #${r.experiment_id}`;
        if (!byExp.has(key)) byExp.set(key, []);
        byExp.get(key).push({
          runId: r.id,
          modelName: r.model_name,
          value: Number(r.metrics[activeMetric]),
          status: r.status,
          datasetLabel: r.dataset_version
            ? `${r.dataset_version.dataset_name || 'Dataset'} v${r.dataset_version.version_number}`
            : null,
          run: r,
        });
      });

    return Array.from(byExp.entries()).map(([name, points]) => ({ name, points }));
  }, [filteredRuns, activeMetric]);

  // Experiment Comparison (average metric per experiment across non-loss metrics)
  const experimentComparisonGroups = useMemo(() => {
    const targetExps =
      expFilter === 'ALL'
        ? experiments
        : experiments.filter((e) => String(e.id) === String(expFilter));

    return targetExps
      .map((exp) => {
        const expRuns = filteredRuns.filter((r) => r.experiment_id === exp.id);
        const metricBuckets = {};
        expRuns.forEach((r) => {
          Object.entries(r.metrics || {}).forEach(([k, v]) => {
            if (!metricBuckets[k]) metricBuckets[k] = [];
            metricBuckets[k].push(Number(v));
          });
        });
        const avgMetrics = {};
        Object.entries(metricBuckets).forEach(([k, arr]) => {
          avgMetrics[k] = arr.reduce((a, b) => a + b, 0) / arr.length;
        });
        return {
          id: exp.id,
          label: exp.name,
          metrics: avgMetrics,
        };
      })
      .filter((g) => Object.keys(g.metrics).length > 0);
  }, [experiments, filteredRuns, expFilter]);

  // Dataset Version Performance Impact Comparison
  const datasetImpactRows = useMemo(() => {
    if (!activeMetric || linkedDatasetVersions.length === 0) return [];
    const isLowerBetter = activeMetric.toLowerCase().includes('loss');
    return linkedDatasetVersions
      .map((dv) => {
        const matching = runs.filter(
          (r) => r.dataset_version_id === dv.id && r.metrics?.[activeMetric] != null
        );
        if (matching.length === 0) return null;
        const vals = matching.map((r) => Number(r.metrics[activeMetric]));
        const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
        const best = isLowerBetter ? Math.min(...vals) : Math.max(...vals);
        return {
          ...dv,
          runCount: matching.length,
          avg,
          best,
        };
      })
      .filter(Boolean);
  }, [linkedDatasetVersions, runs, activeMetric]);

  const metricDisplay = activeMetric ? activeMetric.replace(/_/g, ' ') : 'Metric';

  return (
    <section
      id="project-analytics"
      style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}
    >
      {/* Header + Filter Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h2 className="font-display" style={{ fontSize: '1.5rem', color: 'var(--off-white)' }}>
            Project Analytics
          </h2>
          <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', marginTop: 4 }}>
            Comprehensive view of experiments, runs, metrics, and dataset version impact.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <select
            aria-label="Filter by experiment"
            className="input-base"
            style={{ width: 'auto', minWidth: 155, padding: '7px 14px', borderRadius: '9999px', fontSize: '0.8rem' }}
            value={expFilter}
            onChange={(e) => setExpFilter(e.target.value)}
          >
            <option value="ALL">All Experiments</option>
            {experiments.map((exp) => (
              <option key={exp.id} value={exp.id}>
                {exp.name}
              </option>
            ))}
          </select>

          {linkedDatasetVersions.length > 0 && (
            <select
              aria-label="Filter by dataset version"
              className="input-base"
              style={{ width: 'auto', minWidth: 155, padding: '7px 14px', borderRadius: '9999px', fontSize: '0.8rem' }}
              value={datasetFilter}
              onChange={(e) => setDatasetFilter(e.target.value)}
            >
              <option value="ALL">All Dataset Versions</option>
              {linkedDatasetVersions.map((dv) => (
                <option key={dv.id} value={dv.id}>
                  {dv.label}
                </option>
              ))}
            </select>
          )}

          {availableMetrics.length > 1 && (
            <select
              aria-label="Select primary metric"
              className="input-base"
              style={{ width: 'auto', minWidth: 135, padding: '7px 14px', borderRadius: '9999px', fontSize: '0.8rem', textTransform: 'capitalize' }}
              value={activeMetric}
              onChange={(e) => setMetricOverride(e.target.value)}
            >
              {availableMetrics.map((m) => (
                <option key={m} value={m}>
                  {m.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* 4 KPI Strip */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
          gap: '16px',
        }}
      >
        <div className="cosmic-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--violet-dim)', border: '1px solid var(--violet-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <FlaskConical size={18} color="var(--violet)" />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Experiments</div>
            <div className="font-display font-mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--off-white)' }}>
              {expFilter === 'ALL' ? experiments.length : 1}
            </div>
          </div>
        </div>

        <div className="cosmic-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--cyan-dim)', border: '1px solid var(--cyan-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Layers size={18} color="var(--cyan)" />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Total Runs</div>
            <div className="font-display font-mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--off-white)' }}>
              {filteredStats.totalRuns}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
              {filteredStats.completedRuns} completed
              {filteredStats.failedRuns > 0 ? ` · ${filteredStats.failedRuns} failed` : ''}
            </div>
          </div>
        </div>

        <div className="cosmic-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--lime-dim)', border: '1px solid var(--lime-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <Award size={18} color="var(--lime)" />
          </div>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
              Best {metricDisplay}
            </div>
            <div className="font-display font-mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--lime)' }}>
              {filteredStats.bestVal != null ? formatMetricValue(activeMetric, filteredStats.bestVal) : '—'}
            </div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
              {filteredStats.bestRun ? `Run #${filteredStats.bestRun.id} · ${filteredStats.bestRun.model_name}` : 'No scores yet'}
            </div>
          </div>
        </div>

        <div className="cosmic-panel" style={{ padding: '18px 20px', display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 42, height: 42, borderRadius: 12, background: 'rgba(196, 181, 253, 0.12)', border: '1px solid rgba(196, 181, 253, 0.28)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <TrendingUp size={18} color="var(--lavender)" />
          </div>
          <div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
              Avg {metricDisplay}
            </div>
            <div className="font-display font-mono" style={{ fontSize: '1.65rem', fontWeight: 700, color: 'var(--cyan)' }}>
              {filteredStats.avgVal != null ? formatMetricValue(activeMetric, filteredStats.avgVal) : '—'}
            </div>
            {filteredStats.avgDuration != null && (
              <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                Avg duration {formatDuration(filteredStats.avgDuration, 'COMPLETED')}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3 Refined Cosmic Charts Side-by-Side (Matching Reference #3 Triad) */}
      <div
        id="project-compare"
        className="analytics-triad-grid"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
          gap: '18px',
        }}
      >
        <MetricTrendChart
          series={multiSeriesTrend}
          metricName={activeMetric || 'accuracy'}
          title={`${metricDisplay.charAt(0).toUpperCase() + metricDisplay.slice(1)} Across Runs`}
          height={215}
          onSelectRun={onSelectRun}
        />

        <ComparisonChart
          groups={experimentComparisonGroups}
          title="Experiment Comparison"
          height={215}
        />

        <LossCurveChart runs={filteredRuns} height={215} />
      </div>

      <style>{`
        @media (max-width: 1180px) {
          .analytics-triad-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>

      {/* Dataset Version Performance Comparison Strip */}
      {datasetImpactRows.length > 0 && (
        <div className="cosmic-panel" style={{ padding: '20px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 10, marginBottom: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Database size={16} color="var(--cyan)" />
              <h3 className="font-display" style={{ fontSize: '1rem', color: 'var(--off-white)' }}>
                Dataset Version Comparison
              </h3>
            </div>
            <Link to="/datasets" style={{ fontSize: '0.78rem', color: 'var(--cyan)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 4 }}>
              <span>Inspect CSV diffs</span>
              <ArrowUpRight size={13} />
            </Link>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: '12px',
            }}
          >
            {datasetImpactRows.map((row) => (
              <div
                key={row.id}
                style={{
                  padding: '14px 16px',
                  borderRadius: '14px',
                  background: 'rgba(10, 11, 18, 0.58)',
                  border: '1px solid var(--glass-border)',
                  display: 'flex',
                  flexDirection: 'column',
                  gap: '6px',
                }}
              >
                <div className="font-mono" style={{ fontSize: '0.82rem', fontWeight: 600, color: 'var(--cyan)' }}>
                  {row.label}
                </div>
                {row.changeDescription && (
                  <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    {row.changeDescription}
                  </div>
                )}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginTop: 6 }}>
                  <span style={{ fontSize: '0.73rem', color: 'var(--text-secondary)' }}>
                    Avg ({row.runCount} {row.runCount === 1 ? 'run' : 'runs'})
                  </span>
                  <span className="font-mono" style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--lime)' }}>
                    {formatMetricValue(activeMetric, row.avg)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Clickable Runs Table */}
      {filteredRuns.length > 0 && (
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Run</th>
                <th>Experiment</th>
                <th>Model</th>
                <th>Dataset Version</th>
                <th>Duration</th>
                <th>Status</th>
                <th style={{ textTransform: 'capitalize' }}>{metricDisplay}</th>
                <th style={{ textAlign: 'right' }}>Details</th>
              </tr>
            </thead>
            <tbody>
              {filteredRuns.slice(0, 15).map((r) => {
                const val = activeMetric ? r.metrics?.[activeMetric] : null;
                const isSel = r.id === selectedRunId;
                return (
                  <tr
                    key={r.id}
                    onClick={() => onSelectRun?.(r)}
                    style={{
                      cursor: 'pointer',
                      background: isSel ? 'rgba(183, 255, 74, 0.06)' : undefined,
                    }}
                  >
                    <td className="font-mono" style={{ fontWeight: 600, color: isSel ? 'var(--lime)' : 'var(--off-white)' }}>
                      Run #{r.id}
                    </td>
                    <td style={{ color: 'var(--text-secondary)' }}>{r.experiment_name}</td>
                    <td style={{ fontWeight: 600 }}>{r.model_name}</td>
                    <td className="font-mono" style={{ color: 'var(--cyan)', fontSize: '0.78rem' }}>
                      {r.dataset_version
                        ? `${r.dataset_version.dataset_name || 'Dataset'} v${r.dataset_version.version_number}`
                        : '—'}
                    </td>
                    <td className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                      {formatDuration(r.duration_seconds, r.status)}
                    </td>
                    <td>
                      <StatusBadge status={r.status} size="sm" />
                    </td>
                    <td className="font-mono" style={{ fontWeight: 600, color: 'var(--lime)' }}>
                      {val != null ? formatMetricValue(activeMetric, val) : '—'}
                    </td>
                    <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <Link
                        to={`/projects/${projectId}/experiments/${r.experiment_id}/runs/${r.id}`}
                        style={{
                          fontSize: '0.76rem',
                          color: 'var(--cyan)',
                          textDecoration: 'none',
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 3,
                        }}
                      >
                        <span>Open</span>
                        <ArrowUpRight size={12} />
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Experiment Intelligence Banner */}
      <div
        id="project-insights"
        className="cosmic-panel"
        style={{
          padding: '22px 26px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
          background:
            'linear-gradient(95deg, rgba(167, 139, 250, 0.14) 0%, rgba(17, 19, 30, 0.88) 60%, rgba(183, 255, 74, 0.08) 100%)',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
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
            <Sparkles size={19} color="var(--violet)" />
          </div>
          <div>
            <div className="font-display" style={{ fontSize: '1.06rem', fontWeight: 700, color: 'var(--off-white)' }}>
              Experiment Intelligence
            </div>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              Investigate why performance shifted across dataset versions, hyperparameters, and runs.
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/datasets" className="btn btn-secondary btn-sm">
            <Database size={14} color="var(--cyan)" />
            <span>Datasets ({datasets.length})</span>
          </Link>
          <Link to={`/intelligence?projectId=${projectId}`} className="btn btn-primary btn-sm">
            <Sparkles size={14} />
            <span>Generate Insights</span>
          </Link>
        </div>
      </div>
    </section>
  );
};
