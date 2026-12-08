import React from 'react';
import { Link } from 'react-router-dom';
import {
  X,
  Database,
  Sliders,
  Cpu,
  Clock,
  CheckCircle2,
  XCircle,
  Play,
  Plus,
  Trash2,
  Layers,
  Sparkles,
  ArrowRight,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';

export function formatDuration(seconds, status) {
  if (seconds == null || Number.isNaN(seconds)) {
    if (status === 'RUNNING') return 'In progress';
    if (status === 'PENDING') return 'Not started';
    return '—';
  }
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const mins = Math.floor(seconds / 60);
  const rem = Math.round(seconds % 60);
  if (mins < 60) return rem > 0 ? `${mins}m ${rem}s` : `${mins} min`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function formatMetricValue(name, val) {
  const num = Number(val);
  if (Number.isNaN(num)) return String(val);
  const lower = (name || '').toLowerCase();
  const isRate =
    (lower.includes('acc') ||
      lower.includes('precision') ||
      lower.includes('recall') ||
      lower.includes('auc')) &&
    num >= 0 &&
    num <= 1;
  if (isRate) return `${(num * 100).toFixed(2)}%`;
  if (Math.abs(num) < 10) return num.toFixed(3);
  return num.toFixed(2);
}

export const RunInspectorPanel = ({
  projectId,
  run,
  onClose,
  onStartRun,
  onCompleteRun,
  onFailRun,
  onDeleteRun,
  onAddMetric,
  onAddParam,
  onAddModelVersion,
  onDeleteMetric,
  onDeleteParam,
  onInspectWithMilo,
}) => {
  if (!run) return null;

  const rawMetrics = run.raw_metrics || [];
  const rawParams = run.raw_parameters || [];
  const modelVersions = run.model_versions || [];
  const dv = run.dataset_version;

  return (
    <aside
      aria-label={`Run #${run.id} details`}
      className="cosmic-panel"
      style={{
        width: 'min(360px, 100%)',
        maxHeight: '100%',
        display: 'flex',
        flexDirection: 'column',
        background:
          'linear-gradient(168deg, rgba(22, 26, 42, 0.94) 0%, rgba(12, 14, 24, 0.96) 100%)',
        border: '1px solid rgba(183, 255, 74, 0.3)',
        boxShadow:
          '0 24px 64px -16px rgba(0, 0, 0, 0.85), 0 0 36px -14px rgba(183, 255, 74, 0.24)',
        overflow: 'hidden',
      }}
    >
      {/* Top Header */}
      <div
        style={{
          padding: '18px 20px 14px',
          borderBottom: '1px solid var(--glass-border)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: '12px',
        }}
      >
        <div style={{ minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span
              style={{
                width: 9,
                height: 9,
                borderRadius: '50%',
                background:
                  run.status === 'COMPLETED'
                    ? 'var(--lime)'
                    : run.status === 'RUNNING'
                    ? 'var(--cyan)'
                    : run.status === 'FAILED'
                    ? 'var(--coral)'
                    : 'var(--violet)',
                boxShadow: '0 0 10px currentColor',
                flexShrink: 0,
              }}
            />
            <h3
              className="font-display"
              style={{ fontSize: '1.15rem', color: 'var(--off-white)', margin: 0 }}
            >
              Run #{run.id}
            </h3>
          </div>
          <div
            style={{
              fontSize: '0.76rem',
              color: 'var(--text-muted)',
              marginTop: 4,
              whiteSpace: 'nowrap',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
            }}
          >
            {run.experiment_name} · {run.model_name}
          </div>
        </div>

        <button
          type="button"
          className="btn-icon"
          onClick={onClose}
          aria-label="Close run inspector"
          style={{ width: 30, height: 30, borderRadius: '9999px' }}
        >
          <X size={14} />
        </button>
      </div>

      {/* Scrollable Body */}
      <div style={{ padding: '16px 20px 20px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
        {/* Performance Metrics Grid */}
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '10px',
            }}
          >
            <span style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
              Performance
            </span>
            <button
              type="button"
              onClick={onAddMetric}
              className="btn btn-ghost btn-sm"
              style={{ padding: '3px 9px', fontSize: '0.72rem', color: 'var(--lime)' }}
            >
              <Plus size={12} />
              <span>Metric</span>
            </button>
          </div>

          {rawMetrics.length === 0 ? (
            <div
              style={{
                padding: '14px',
                borderRadius: '12px',
                background: 'rgba(10, 11, 18, 0.55)',
                border: '1px dashed var(--glass-border)',
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                textAlign: 'center',
              }}
            >
              No metrics logged for this run yet.
            </div>
          ) : (
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: `repeat(${Math.min(3, rawMetrics.length)}, minmax(0, 1fr))`,
                gap: '8px',
              }}
            >
              {rawMetrics.map((m, idx) => (
                <div
                  key={m.id || `${m.name}-${idx}`}
                  style={{
                    padding: '10px 11px',
                    borderRadius: '12px',
                    background:
                      idx === 0 ? 'rgba(183, 255, 74, 0.08)' : 'rgba(17, 19, 30, 0.82)',
                    border:
                      idx === 0
                        ? '1px solid rgba(183, 255, 74, 0.34)'
                        : '1px solid var(--glass-border)',
                    position: 'relative',
                  }}
                >
                  <div
                    style={{
                      fontSize: '0.68rem',
                      color: idx === 0 ? 'var(--lime)' : 'var(--text-muted)',
                      textTransform: 'capitalize',
                      whiteSpace: 'nowrap',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      paddingRight: 14,
                    }}
                    title={m.name}
                  >
                    {m.name.replace(/_/g, ' ')}
                  </div>
                  <div
                    className="font-display font-mono"
                    style={{
                      fontSize: '1.08rem',
                      fontWeight: 700,
                      color: idx === 0 ? 'var(--lime)' : 'var(--off-white)',
                      marginTop: 4,
                    }}
                  >
                    {formatMetricValue(m.name, m.value)}
                  </div>
                  {onDeleteMetric && m.id && (
                    <button
                      type="button"
                      onClick={() => onDeleteMetric(m)}
                      title={`Delete ${m.name}`}
                      aria-label={`Delete metric ${m.name}`}
                      style={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-dim)',
                        cursor: 'pointer',
                        padding: 2,
                      }}
                    >
                      <X size={10} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Core Metadata Rows (Dataset, Model, Status, Duration) */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '10px',
            padding: '14px',
            borderRadius: '14px',
            background: 'rgba(10, 11, 18, 0.56)',
            border: '1px solid var(--glass-border)',
            fontSize: '0.82rem',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-muted)' }}>
              <Database size={14} color="var(--cyan)" />
              Dataset
            </span>
            <span className="font-mono" style={{ color: 'var(--off-white)', fontWeight: 500, textAlign: 'right' }}>
              {dv ? `${dv.dataset_name || 'Dataset'} v${dv.version_number}` : 'Unlinked'}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-muted)' }}>
              <Cpu size={14} color="var(--violet)" />
              Model
            </span>
            <span style={{ color: 'var(--off-white)', fontWeight: 600, textAlign: 'right' }}>
              {run.model_name}
            </span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-muted)' }}>
              <CheckCircle2 size={14} color="var(--lime)" />
              Status
            </span>
            <StatusBadge status={run.status} size="sm" />
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, color: 'var(--text-muted)' }}>
              <Clock size={14} color="var(--lavender)" />
              Duration
            </span>
            <span className="font-mono" style={{ color: 'var(--off-white)' }}>
              {formatDuration(run.duration_seconds, run.status)}
            </span>
          </div>
        </div>

        {/* Parameters Section */}
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
              <Sliders size={12} color="var(--violet)" />
              Parameters ({rawParams.length})
            </span>
            <button
              type="button"
              onClick={onAddParam}
              className="btn btn-ghost btn-sm"
              style={{ padding: '3px 9px', fontSize: '0.72rem', color: 'var(--lavender)' }}
            >
              <Plus size={12} />
              <span>Param</span>
            </button>
          </div>

          {rawParams.length === 0 ? (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>No parameters recorded.</p>
          ) : (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
              {rawParams.map((p, idx) => (
                <span
                  key={p.id || `${p.name}-${idx}`}
                  className="font-mono"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: '0.74rem',
                    padding: '4px 9px',
                    borderRadius: '8px',
                    background: 'rgba(167, 139, 250, 0.1)',
                    border: '1px solid rgba(167, 139, 250, 0.22)',
                    color: 'var(--off-white)',
                  }}
                >
                  <span style={{ color: 'var(--lavender)' }}>{p.name}:</span>
                  <span>{p.value}</span>
                  {onDeleteParam && p.id && (
                    <button
                      type="button"
                      onClick={() => onDeleteParam(p)}
                      aria-label={`Delete parameter ${p.name}`}
                      style={{
                        background: 'none',
                        border: 'none',
                        color: 'var(--text-dim)',
                        cursor: 'pointer',
                        display: 'inline-flex',
                        padding: 0,
                      }}
                    >
                      <X size={11} />
                    </button>
                  )}
                </span>
              ))}
            </div>
          )}
        </div>

        {/* Model Artifacts */}
        <div>
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
              <Layers size={12} color="var(--cyan)" />
              Artifacts ({modelVersions.length})
            </span>
            <button
              type="button"
              onClick={onAddModelVersion}
              className="btn btn-ghost btn-sm"
              style={{ padding: '3px 9px', fontSize: '0.72rem', color: 'var(--cyan)' }}
            >
              <Plus size={12} />
              <span>Version</span>
            </button>
          </div>
          {modelVersions.length === 0 ? (
            <p style={{ fontSize: '0.78rem', color: 'var(--text-dim)' }}>No model checkpoints registered.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              {modelVersions.map((mv) => (
                <div
                  key={mv.id}
                  style={{
                    padding: '8px 10px',
                    borderRadius: '10px',
                    background: 'rgba(17, 19, 30, 0.8)',
                    border: '1px solid var(--glass-border)',
                    fontSize: '0.76rem',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span className="font-mono" style={{ color: 'var(--cyan)', fontWeight: 600 }}>
                    {mv.version}
                  </span>
                  <span
                    style={{
                      color: 'var(--text-muted)',
                      overflow: 'hidden',
                      textOverflow: 'ellipsis',
                      whiteSpace: 'nowrap',
                    }}
                    title={mv.file_path || mv.model_name}
                  >
                    {mv.file_path || mv.model_name}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Lifecycle & Action Footer */}
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            paddingTop: '12px',
            borderTop: '1px solid var(--glass-border)',
          }}
        >
          {projectId && (
            <Link
              to={`/projects/${projectId}/experiments/${run.experiment_id}/runs/${run.id}`}
              className="btn btn-secondary btn-sm"
              style={{ width: '100%', justifyContent: 'center', textDecoration: 'none' }}
            >
              <span>View Full Details</span>
              <ArrowRight size={13} />
            </Link>
          )}
          <div style={{ display: 'flex', gap: '8px' }}>
            {run.status === 'PENDING' && (
              <button
                type="button"
                onClick={() => onStartRun(run)}
                className="btn btn-primary btn-sm"
                style={{ flex: 1 }}
              >
                <Play size={13} />
                <span>Start Run</span>
              </button>
            )}
            {run.status === 'RUNNING' && (
              <>
                <button
                  type="button"
                  onClick={() => onCompleteRun(run)}
                  className="btn btn-primary btn-sm"
                  style={{ flex: 1 }}
                >
                  <CheckCircle2 size={13} />
                  <span>Complete</span>
                </button>
                {onFailRun && (
                  <button
                    type="button"
                    onClick={() => onFailRun(run)}
                    className="btn btn-secondary btn-sm"
                    style={{ borderColor: 'rgba(255, 107, 129, 0.35)', color: 'var(--coral)' }}
                    title="Mark run as failed"
                  >
                    <XCircle size={13} />
                  </button>
                )}
              </>
            )}
            {onInspectWithMilo && (
              <button
                type="button"
                onClick={() => onInspectWithMilo(run)}
                className="btn btn-violet btn-sm"
                style={{ flex: 1 }}
              >
                <Sparkles size={13} />
                <span>Ask Milo</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onDeleteRun(run)}
              className="btn-icon"
              title="Delete run"
              aria-label={`Delete Run #${run.id}`}
              style={{ color: 'var(--coral)' }}
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    </aside>
  );
};
