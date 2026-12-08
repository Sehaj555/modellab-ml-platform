import React from 'react';
import { Modal } from '../common/Modal';
import { ConfirmModal } from '../common/ConfirmModal';

export const WorkspaceModals = ({
  experiments = [],
  datasets = [],
  activeRun,
  // Experiment modal
  isExpModalOpen,
  setIsExpModalOpen,
  expForm,
  setExpForm,
  onCreateExperiment,
  // Run modal
  isRunModalOpen,
  setIsRunModalOpen,
  runForm,
  setRunForm,
  onCreateRun,
  // Metric modal
  isMetricModalOpen,
  setIsMetricModalOpen,
  metricForm,
  setMetricForm,
  onAddMetric,
  // Param modal
  isParamModalOpen,
  setIsParamModalOpen,
  paramForm,
  setParamForm,
  onAddParam,
  // Model Version modal
  isModelVersionModalOpen,
  setIsModelVersionModalOpen,
  modelVersionForm,
  setModelVersionForm,
  onAddModelVersion,
  // Delete confirm
  deleteTarget,
  isDeleteOpen,
  setIsDeleteOpen,
  onConfirmDelete,
  isSubmitting,
}) => {
  // Flatten all dataset versions across the project so runs can link real dataset_version_id!
  const allDatasetVersions = datasets.flatMap((ds) =>
    (ds.versions || []).map((v) => ({
      id: v.id,
      label: `${ds.name} — v${v.version_number}${v.change_description ? ` (${v.change_description})` : ''}`,
    }))
  );

  return (
    <>
      {/* New Experiment */}
      <Modal
        isOpen={isExpModalOpen}
        onClose={() => setIsExpModalOpen(false)}
        title="New Experiment"
        subtitle="Creates a new orbiting experiment planet inside this project."
      >
        <form onSubmit={onCreateExperiment} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label htmlFor="exp-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Experiment Name *
            </label>
            <input
              id="exp-name"
              type="text"
              required
              className="input-base"
              placeholder="e.g. EfficientNet Architecture Sweep"
              value={expForm.name}
              onChange={(e) => setExpForm({ ...expForm, name: e.target.value })}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="exp-desc" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Hypothesis / Notes
            </label>
            <textarea
              id="exp-desc"
              className="input-base"
              rows={3}
              placeholder="What are you testing or comparing in this experiment?"
              value={expForm.description}
              onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsExpModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !expForm.name.trim()}>
              {isSubmitting ? 'Creating…' : 'Create Experiment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Launch Run (with real Dataset Version selector) */}
      <Modal
        isOpen={isRunModalOpen}
        onClose={() => setIsRunModalOpen(false)}
        title="Launch New Run"
        subtitle="Queue a new run moon orbiting the selected experiment."
      >
        <form onSubmit={onCreateRun} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label htmlFor="run-exp" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Experiment *
            </label>
            <select
              id="run-exp"
              required
              className="input-base"
              value={runForm.experimentId}
              onChange={(e) => setRunForm({ ...runForm, experimentId: e.target.value })}
            >
              {experiments.map((exp) => (
                <option key={exp.id} value={exp.id}>
                  {exp.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="run-model" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Model Architecture / Name *
            </label>
            <input
              id="run-model"
              type="text"
              required
              className="input-base"
              placeholder="e.g. EfficientNet-B0, XGBoost, ViT-Base"
              value={runForm.model_name}
              onChange={(e) => setRunForm({ ...runForm, model_name: e.target.value })}
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="run-dataset-ver" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Dataset Version (optional)
            </label>
            <select
              id="run-dataset-ver"
              className="input-base"
              value={runForm.dataset_version_id || ''}
              onChange={(e) => setRunForm({ ...runForm, dataset_version_id: e.target.value })}
            >
              <option value="">None / Unlinked</option>
              {allDatasetVersions.map((dv) => (
                <option key={dv.id} value={dv.id}>
                  {dv.label}
                </option>
              ))}
            </select>
            {allDatasetVersions.length === 0 && (
              <p style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 5 }}>
                Upload a CSV version under Datasets to track dataset shifts per run.
              </p>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsRunModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary"
              disabled={isSubmitting || !runForm.experimentId || !runForm.model_name.trim()}
            >
              {isSubmitting ? 'Launching…' : 'Create Run'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Log Metric */}
      <Modal
        isOpen={isMetricModalOpen}
        onClose={() => setIsMetricModalOpen(false)}
        title={`Log Metric — Run #${activeRun?.id || ''}`}
        subtitle="Record an evaluation score (e.g. accuracy, f1_score, val_loss)."
      >
        <form onSubmit={onAddMetric} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label htmlFor="metric-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Metric Name *
            </label>
            <input
              id="metric-name"
              type="text"
              required
              className="input-base"
              placeholder="accuracy, f1_score, val_loss"
              value={metricForm.name}
              onChange={(e) => setMetricForm({ ...metricForm, name: e.target.value })}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="metric-value" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Numeric Value *
            </label>
            <input
              id="metric-value"
              type="number"
              step="any"
              required
              className="input-base font-mono"
              placeholder="0.9264"
              value={metricForm.value}
              onChange={(e) => setMetricForm({ ...metricForm, value: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsMetricModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Record Metric'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Log Parameter */}
      <Modal
        isOpen={isParamModalOpen}
        onClose={() => setIsParamModalOpen(false)}
        title={`Log Parameter — Run #${activeRun?.id || ''}`}
        subtitle="Record a hyperparameter or preprocessing setting for reproducibility."
      >
        <form onSubmit={onAddParam} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label htmlFor="param-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Parameter Key *
            </label>
            <input
              id="param-name"
              type="text"
              required
              className="input-base font-mono"
              placeholder="learning_rate, batch_size, optimizer"
              value={paramForm.name}
              onChange={(e) => setParamForm({ ...paramForm, name: e.target.value })}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="param-value" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Value *
            </label>
            <input
              id="param-value"
              type="text"
              required
              className="input-base font-mono"
              placeholder="0.0001"
              value={paramForm.value}
              onChange={(e) => setParamForm({ ...paramForm, value: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsParamModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Record Parameter'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Register Model Artifact */}
      <Modal
        isOpen={isModelVersionModalOpen}
        onClose={() => setIsModelVersionModalOpen(false)}
        title={`Register Model Artifact — Run #${activeRun?.id || ''}`}
        subtitle="Track a checkpoint version or serialized weights path."
      >
        <form onSubmit={onAddModelVersion} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label htmlFor="mv-ver" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Version Tag *
            </label>
            <input
              id="mv-ver"
              type="text"
              required
              className="input-base font-mono"
              placeholder="v1.0.0"
              value={modelVersionForm.version}
              onChange={(e) => setModelVersionForm({ ...modelVersionForm, version: e.target.value })}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="mv-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Model Name
            </label>
            <input
              id="mv-name"
              type="text"
              className="input-base"
              placeholder={activeRun?.model_name || 'Model name'}
              value={modelVersionForm.model_name}
              onChange={(e) => setModelVersionForm({ ...modelVersionForm, model_name: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="mv-path" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Checkpoint Path
            </label>
            <input
              id="mv-path"
              type="text"
              className="input-base font-mono"
              placeholder="checkpoints/best_weights.pt"
              value={modelVersionForm.file_path}
              onChange={(e) => setModelVersionForm({ ...modelVersionForm, file_path: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsModelVersionModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
              {isSubmitting ? 'Saving…' : 'Register Version'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={onConfirmDelete}
        title={`Delete ${deleteTarget?.type || 'item'}`}
        message={`Are you sure you want to permanently delete "${deleteTarget?.name || ''}"?`}
        confirmText="Delete"
        isLoading={isSubmitting}
      />
    </>
  );
};
