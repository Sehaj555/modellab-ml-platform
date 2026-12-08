import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useOutletContext, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Play,
  CheckCircle2,
  XCircle,
  Sparkles,
  Clock,
  Database,
  Cpu,
  Sliders,
  BarChart3,
  Layers,
  Plus,
  Trash2,
  Grid3X3,
} from 'lucide-react';
import { runsApi } from '../api/runs';
import { metricsApi } from '../api/metrics';
import { parametersApi } from '../api/parameters';
import { modelVersionsApi } from '../api/modelVersions';
import { useMilo } from '../context/MiloContext';
import { useToast } from '../context/ToastContext';
import { StatusBadge } from '../components/common/StatusBadge';
import { Modal } from '../components/common/Modal';
import { formatDuration, formatMetricValue } from '../components/workspace/RunInspectorPanel';

const ConfusionMatrixView = ({ confusionMatrix }) => {
  if (!confusionMatrix || !Array.isArray(confusionMatrix.matrix) || confusionMatrix.matrix.length === 0) {
    return null;
  }
  const matrix = confusionMatrix.matrix;
  const labels =
    Array.isArray(confusionMatrix.labels) && confusionMatrix.labels.length === matrix.length
      ? confusionMatrix.labels
      : matrix.map((_, i) => `Class ${i}`);

  const flatVals = matrix.flat().map((v) => Number(v) || 0);
  const maxVal = Math.max(...flatVals, 1);

  return (
    <section className="cosmic-panel" style={{ padding: '22px 24px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginBottom: 6 }}>
        <Grid3X3 size={17} color="var(--cyan)" />
        <h2 className="font-display" style={{ fontSize: '1.1rem', color: 'var(--off-white)' }}>
          Confusion Matrix
        </h2>
      </div>
      <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: 18 }}>
        Rows show actual labels; columns show predicted labels. Diagonal cells highlight correct predictions.
      </p>

      <div style={{ overflowX: 'auto' }}>
        <table style={{ borderCollapse: 'separate', borderSpacing: '6px', margin: '0 auto' }}>
          <thead>
            <tr>
              <th style={{ fontSize: '0.72rem', color: 'var(--text-muted)', padding: '6px 10px' }}>
                Actual \ Pred
              </th>
              {labels.map((lbl, idx) => (
                <th
                  key={`col-${idx}`}
                  className="font-mono"
                  style={{ fontSize: '0.76rem', color: 'var(--lavender)', padding: '6px 12px', textAlign: 'center' }}
                >
                  {lbl}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, rIdx) => (
              <tr key={`row-${rIdx}`}>
                <td
                  className="font-mono"
                  style={{ fontSize: '0.76rem', color: 'var(--lavender)', padding: '6px 12px', fontWeight: 600 }}
                >
                  {labels[rIdx]}
                </td>
                {row.map((val, cIdx) => {
                  const num = Number(val) || 0;
                  const intensity = Math.max(0.1, num / maxVal);
                  const isDiag = rIdx === cIdx;
                  const bg = isDiag
                    ? `rgba(183, 255, 74, ${(0.12 + intensity * 0.42).toFixed(2)})`
                    : `rgba(167, 139, 250, ${(0.06 + intensity * 0.34).toFixed(2)})`;
                  return (
                    <td
                      key={`cell-${rIdx}-${cIdx}`}
                      className="font-mono"
                      style={{
                        minWidth: 68,
                        height: 52,
                        textAlign: 'center',
                        borderRadius: '10px',
                        background: bg,
                        border: isDiag
                          ? '1px solid rgba(183, 255, 74, 0.38)'
                          : '1px solid rgba(167, 139, 250, 0.2)',
                        color: 'var(--off-white)',
                        fontWeight: isDiag ? 700 : 500,
                        fontSize: '0.88rem',
                      }}
                    >
                      {num}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
};

export const RunDetailsPage = () => {
  const { projectId, experimentId, runId } = useParams();
  const navigate = useNavigate();
  const { refreshIndex } = useOutletContext() || {};
  const { setMiloContext, openMilo } = useMilo();
  const toast = useToast();

  const [run, setRun] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modalType, setModalType] = useState(null); // 'metric' | 'param' | 'artifact' | null
  const [metricForm, setMetricForm] = useState({ name: '', value: '' });
  const [paramForm, setParamForm] = useState({ name: '', value: '' });
  const [artifactForm, setArtifactForm] = useState({ version: '', model_name: '', file_path: '' });
  const [submitting, setSubmitting] = useState(false);

  const loadRun = useCallback(async () => {
    setLoading(true);
    try {
      const data = await runsApi.getRunDetails(experimentId, runId);
      setRun(data);
      setMiloContext({
        contextType: 'run',
        contextId: data.id,
        label: `${data.project_name || 'Project'} · Run #${data.id}`,
      });
    } catch (err) {
      toast.error(err.message || 'Failed to load run details');
    } finally {
      setLoading(false);
    }
  }, [experimentId, runId, setMiloContext, toast]);

  useEffect(() => {
    loadRun();
  }, [loadRun, refreshIndex]);

  const handleTransition = async (action) => {
    try {
      if (action === 'start') await runsApi.startRun(experimentId, runId);
      else if (action === 'complete') await runsApi.completeRun(experimentId, runId);
      else if (action === 'fail') await runsApi.failRun(experimentId, runId);
      toast.success(`Run #${runId} updated`);
      await loadRun();
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  const handleAddMetric = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await metricsApi.createMetric(runId, metricForm);
      setModalType(null);
      setMetricForm({ name: '', value: '' });
      toast.success('Metric logged');
      await loadRun();
    } catch (err) {
      toast.error(err.message || 'Failed to log metric');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddParam = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await parametersApi.createParameter(runId, paramForm);
      setModalType(null);
      setParamForm({ name: '', value: '' });
      toast.success('Parameter logged');
      await loadRun();
    } catch (err) {
      toast.error(err.message || 'Failed to log parameter');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddArtifact = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await modelVersionsApi.createModelVersion(runId, artifactForm);
      setModalType(null);
      setArtifactForm({ version: '', model_name: run?.model_name || '', file_path: '' });
      toast.success('Model checkpoint registered');
      await loadRun();
    } catch (err) {
      toast.error(err.message || 'Failed to register artifact');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading && !run) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div className="skeleton" style={{ height: 42, width: '35%' }} />
        <div className="skeleton" style={{ height: 180, borderRadius: 20 }} />
        <div className="skeleton" style={{ height: 240, borderRadius: 20 }} />
      </div>
    );
  }

  if (!run) {
    return (
      <div className="cosmic-panel" style={{ padding: 36, textAlign: 'center' }}>
        <h2 className="font-display" style={{ color: 'var(--off-white)' }}>Run not found</h2>
        <button type="button" className="btn btn-secondary btn-sm" style={{ marginTop: 16 }} onClick={() => navigate(`/projects/${projectId}`)}>
          Return to Project Universe
        </button>
      </div>
    );
  }

  const dv = run.dataset_version;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Back link */}
      <div>
        <Link
          to={`/projects/${projectId || run.project_id}`}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 8,
            color: 'var(--lavender)',
            textDecoration: 'none',
            fontSize: '0.84rem',
            fontWeight: 600,
          }}
        >
          <ArrowLeft size={15} />
          <span>Back to {run.project_name || 'Project Universe'}</span>
        </Link>
      </div>

      {/* Run Header */}
      <section className="cosmic-panel" style={{ padding: '24px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 18 }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
            <h1 className="font-display" style={{ fontSize: 'clamp(1.5rem, 2.6vw, 2rem)', color: 'var(--off-white)' }}>
              Run #{run.id} · {run.model_name}
            </h1>
            <StatusBadge status={run.status} />
            {run.task_type && (
              <span className="cosmic-pill" style={{ textTransform: 'uppercase', fontSize: '0.68rem' }}>
                {run.task_type}
              </span>
            )}
          </div>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.86rem', marginTop: 6 }}>
            Experiment: <strong style={{ color: 'var(--off-white)' }}>{run.experiment_name}</strong>
          </p>
        </div>

        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          {run.status === 'PENDING' && (
            <button type="button" onClick={() => handleTransition('start')} className="btn btn-primary btn-sm">
              <Play size={14} />
              <span>Start Run</span>
            </button>
          )}
          {run.status === 'RUNNING' && (
            <>
              <button type="button" onClick={() => handleTransition('complete')} className="btn btn-primary btn-sm">
                <CheckCircle2 size={14} />
                <span>Mark Completed</span>
              </button>
              <button
                type="button"
                onClick={() => handleTransition('fail')}
                className="btn btn-secondary btn-sm"
                style={{ borderColor: 'rgba(255, 107, 129, 0.4)', color: 'var(--coral)' }}
              >
                <XCircle size={14} />
                <span>Mark Failed</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() =>
              openMilo({
                mode: 'investigate',
                context: { contextType: 'run', contextId: run.id, label: `Run #${run.id} (${run.model_name})` },
                prompt: `Explain Run #${run.id} (${run.model_name}), interpret its logged metrics and parameters, and recommend what to test next.`,
              })
            }
            className="btn btn-violet btn-sm"
          >
            <Sparkles size={14} />
            <span>Ask Milo</span>
          </button>
        </div>
      </section>

      {/* Core Metadata Strip */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 14 }}>
        <div className="cosmic-panel" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <Cpu size={14} color="var(--violet)" />
            <span>Model Architecture</span>
          </div>
          <div className="font-display" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--off-white)', marginTop: 6 }}>
            {run.model_name}
          </div>
        </div>

        <div className="cosmic-panel" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <Database size={14} color="var(--cyan)" />
            <span>Dataset Version</span>
          </div>
          <div className="font-mono" style={{ fontSize: '1rem', fontWeight: 600, color: dv ? 'var(--cyan)' : 'var(--text-dim)', marginTop: 6 }}>
            {dv ? `${dv.dataset_name || 'Dataset'} v${dv.version_number}` : 'Unlinked'}
          </div>
          {dv?.change_description && (
            <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 4 }}>{dv.change_description}</div>
          )}
        </div>

        <div className="cosmic-panel" style={{ padding: '16px 20px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <Clock size={14} color="var(--lime)" />
            <span>Training Duration</span>
          </div>
          <div className="font-mono" style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--off-white)', marginTop: 6 }}>
            {formatDuration(run.duration_seconds, run.status)}
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 4 }}>
            {run.started_at ? `Started ${new Date(run.started_at).toLocaleString()}` : 'Not started yet'}
          </div>
        </div>
      </div>

      {/* Metrics & Parameters Two-Column */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 20 }}>
        {/* Logged Metrics */}
        <section className="cosmic-panel" style={{ padding: '22px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <BarChart3 size={17} color="var(--lime)" />
              <h2 className="font-display" style={{ fontSize: '1.1rem', color: 'var(--off-white)' }}>
                Evaluation Metrics ({run.raw_metrics.length})
              </h2>
            </div>
            <button type="button" onClick={() => setModalType('metric')} className="btn btn-secondary btn-sm">
              <Plus size={13} />
              <span>Log Metric</span>
            </button>
          </div>

          {run.raw_metrics.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No metrics recorded for this run yet. Log metrics via the Python SDK or click &ldquo;Log Metric&rdquo;.
            </p>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(140px, 1fr))', gap: 10 }}>
              {run.raw_metrics.map((m) => (
                <div
                  key={m.id}
                  style={{
                    padding: '12px 14px',
                    borderRadius: '12px',
                    background: 'rgba(10, 11, 18, 0.65)',
                    border: '1px solid var(--glass-border)',
                    position: 'relative',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                    {m.name.replace(/_/g, ' ')}
                  </div>
                  <div className="font-display font-mono" style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--lime)', marginTop: 4 }}>
                    {formatMetricValue(m.name, m.value)}
                  </div>
                  <button
                    type="button"
                    aria-label={`Delete metric ${m.name}`}
                    onClick={async () => {
                      await metricsApi.deleteMetric(run.id, m.id);
                      await loadRun();
                    }}
                    style={{
                      position: 'absolute',
                      top: 8,
                      right: 8,
                      background: 'none',
                      border: 'none',
                      color: 'var(--text-dim)',
                      cursor: 'pointer',
                    }}
                  >
                    <Trash2 size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Parameters Configuration */}
        <section className="cosmic-panel" style={{ padding: '22px 24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Sliders size={17} color="var(--violet)" />
              <h2 className="font-display" style={{ fontSize: '1.1rem', color: 'var(--off-white)' }}>
                Parameter Configuration ({run.raw_parameters.length})
              </h2>
            </div>
            <button type="button" onClick={() => setModalType('param')} className="btn btn-secondary btn-sm">
              <Plus size={13} />
              <span>Log Param</span>
            </button>
          </div>

          {run.raw_parameters.length === 0 ? (
            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
              No hyperparameters logged for this run.
            </p>
          ) : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Parameter</th>
                    <th>Value</th>
                    <th style={{ width: 44 }} />
                  </tr>
                </thead>
                <tbody>
                  {run.raw_parameters.map((p) => (
                    <tr key={p.id}>
                      <td className="font-mono" style={{ color: 'var(--lavender)', fontSize: '0.82rem' }}>
                        {p.name}
                      </td>
                      <td className="font-mono" style={{ color: 'var(--off-white)', fontSize: '0.82rem' }}>
                        {p.value}
                      </td>
                      <td>
                        <button
                          type="button"
                          aria-label={`Delete parameter ${p.name}`}
                          onClick={async () => {
                            await parametersApi.deleteParameter(run.id, p.id);
                            await loadRun();
                          }}
                          style={{ background: 'none', border: 'none', color: 'var(--text-dim)', cursor: 'pointer' }}
                        >
                          <Trash2 size={13} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>

      {/* Confusion Matrix (Only shown when logged!) */}
      <ConfusionMatrixView confusionMatrix={run.confusion_matrix} />

      {/* Registered Model Artifacts */}
      <section className="cosmic-panel" style={{ padding: '22px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <Layers size={17} color="var(--cyan)" />
            <h2 className="font-display" style={{ fontSize: '1.1rem', color: 'var(--off-white)' }}>
              Model Artifacts & Checkpoints ({run.model_versions.length})
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setArtifactForm({ version: '', model_name: run.model_name, file_path: '' });
              setModalType('artifact');
            }}
            className="btn btn-secondary btn-sm"
          >
            <Plus size={13} />
            <span>Register Version</span>
          </button>
        </div>

        {run.model_versions.length === 0 ? (
          <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
            No model checkpoints registered for this run yet.
          </p>
        ) : (
          <div className="data-table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Version</th>
                  <th>Model</th>
                  <th>Artifact Path</th>
                  <th>Created</th>
                </tr>
              </thead>
              <tbody>
                {run.model_versions.map((mv) => (
                  <tr key={mv.id}>
                    <td className="font-mono" style={{ color: 'var(--cyan)', fontWeight: 600 }}>{mv.version}</td>
                    <td>{mv.model_name}</td>
                    <td className="font-mono" style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {mv.file_path || '—'}
                    </td>
                    <td style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>
                      {mv.created_at ? new Date(mv.created_at).toLocaleString() : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modals */}
      <Modal isOpen={modalType === 'metric'} onClose={() => setModalType(null)} title="Log Evaluation Metric">
        <form onSubmit={handleAddMetric} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input
            type="text"
            required
            className="input-base"
            placeholder="Metric name (e.g. accuracy, f1_score, rmse, val_loss)"
            value={metricForm.name}
            onChange={(e) => setMetricForm({ ...metricForm, name: e.target.value })}
            autoFocus
          />
          <input
            type="number"
            step="any"
            required
            className="input-base"
            placeholder="Numeric value (e.g. 0.924)"
            value={metricForm.value}
            onChange={(e) => setMetricForm({ ...metricForm, value: e.target.value })}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn btn-primary">Save Metric</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={modalType === 'param'} onClose={() => setModalType(null)} title="Log Hyperparameter">
        <form onSubmit={handleAddParam} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input
            type="text"
            required
            className="input-base"
            placeholder="Parameter name (e.g. learning_rate, max_depth)"
            value={paramForm.name}
            onChange={(e) => setParamForm({ ...paramForm, name: e.target.value })}
            autoFocus
          />
          <input
            type="text"
            required
            className="input-base"
            placeholder="Value (e.g. 0.001)"
            value={paramForm.value}
            onChange={(e) => setParamForm({ ...paramForm, value: e.target.value })}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn btn-primary">Save Parameter</button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={modalType === 'artifact'} onClose={() => setModalType(null)} title="Register Model Checkpoint">
        <form onSubmit={handleAddArtifact} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
          <input
            type="text"
            required
            className="input-base"
            placeholder="Version tag (e.g. v1.0)"
            value={artifactForm.version}
            onChange={(e) => setArtifactForm({ ...artifactForm, version: e.target.value })}
            autoFocus
          />
          <input
            type="text"
            required
            className="input-base"
            placeholder="Model name"
            value={artifactForm.model_name}
            onChange={(e) => setArtifactForm({ ...artifactForm, model_name: e.target.value })}
          />
          <input
            type="text"
            className="input-base"
            placeholder="Optional checkpoint path (e.g. models/xgb_v1.json)"
            value={artifactForm.file_path}
            onChange={(e) => setArtifactForm({ ...artifactForm, file_path: e.target.value })}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setModalType(null)}>Cancel</button>
            <button type="submit" disabled={submitting} className="btn btn-primary">Register</button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
