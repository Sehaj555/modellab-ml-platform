import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  Database,
  Plus,
  Upload,
  Download,
  Trash2,
  GitCompare,
  FolderGit2,
  FileSpreadsheet,
  AlertTriangle,
  BarChart2,
  CheckCircle2,
} from 'lucide-react';
import { projectsApi } from '../api/projects';
import { datasetsApi } from '../api/datasets';
import { useToast } from '../context/ToastContext';
import { useMilo } from '../context/MiloContext';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonTable } from '../components/common/LoadingSkeleton';
import { useDemoGuard } from '../hooks/useDemoGuard';

function formatBytes(bytes) {
  if (!bytes && bytes !== 0) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DatasetsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { setMiloContext } = useMilo();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [datasets, setDatasets] = useState([]);
  const [selectedDatasetId, setSelectedDatasetId] = useState(null);
  const [versions, setVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [versionsLoading, setVersionsLoading] = useState(false);

  // Version comparison & profile state
  const [versionA, setVersionA] = useState('');
  const [versionB, setVersionB] = useState('');
  const [comparing, setComparing] = useState(false);
  const [diffResult, setDiffResult] = useState(null);
  const [activeProfile, setActiveProfile] = useState(null);
  const [profilingId, setProfilingId] = useState(null);

  // Modals
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [createForm, setCreateForm] = useState({ name: '', description: '', file_path: '' });

  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState(null);
  const [uploadNote, setUploadNote] = useState('');

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadDatasetsForProject = useCallback(
    async (projId) => {
      if (!projId) {
        setDatasets([]);
        setSelectedDatasetId(null);
        setVersions([]);
        return;
      }
      try {
        const list = await datasetsApi.getDatasets(projId);
        setDatasets(list);
        setSelectedDatasetId((prev) =>
          prev && list.some((d) => d.id === prev) ? prev : list[0]?.id ?? null
        );
      } catch (err) {
        toast.error(err.message || 'Failed to load datasets');
      }
    },
    [toast]
  );

  useEffect(() => {
    let active = true;
    setLoading(true);
    projectsApi
      .getProjects()
      .then(async (projList) => {
        if (!active) return;
        setProjects(projList);
        const targetId = selectedProjectId || (projList[0] ? String(projList[0].id) : '');
        setSelectedProjectId(targetId);
        if (targetId) await loadDatasetsForProject(targetId);
      })
      .catch((err) => toast.error(err.message || 'Failed to load projects'))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [refreshIndex]);

  const loadVersions = useCallback(async () => {
    if (!selectedProjectId || !selectedDatasetId) {
      setVersions([]);
      setDiffResult(null);
      setActiveProfile(null);
      return;
    }
    try {
      setVersionsLoading(true);
      const list = await datasetsApi.getVersions(selectedProjectId, selectedDatasetId);
      setVersions(list);
      setDiffResult(null);
      setActiveProfile(null);
      if (list.length >= 2) {
        setVersionA(String(list[list.length - 1].version_number));
        setVersionB(String(list[0].version_number));
      } else {
        setVersionA('');
        setVersionB('');
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load dataset versions');
    } finally {
      setVersionsLoading(false);
    }
  }, [selectedProjectId, selectedDatasetId, toast]);

  useEffect(() => {
    loadVersions();
  }, [loadVersions]);

  const handleProjectChange = async (newId) => {
    setSelectedProjectId(newId);
    setSelectedDatasetId(null);
    setLoading(true);
    await loadDatasetsForProject(newId);
    setLoading(false);
  };

  const handleCreateDataset = async (e) => {
    e.preventDefault();
    if (!createForm.name.trim() || !selectedProjectId) return;
    try {
      setIsSubmitting(true);
      const created = await datasetsApi.createDataset(selectedProjectId, {
        name: createForm.name.trim(),
        description: createForm.description.trim() || null,
        file_path: createForm.file_path.trim() || null,
      });
      toast.success(`Dataset "${created.name}" registered`);
      setIsCreateOpen(false);
      setCreateForm({ name: '', description: '', file_path: '' });
      await loadDatasetsForProject(selectedProjectId);
      setSelectedDatasetId(created.id);
    } catch (err) {
      toast.error(err.message || 'Failed to register dataset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUploadVersion = async (e) => {
    e.preventDefault();
    if (!uploadFile || !selectedProjectId || !selectedDatasetId) return;
    try {
      setIsSubmitting(true);
      const created = await datasetsApi.uploadVersion(
        selectedProjectId,
        selectedDatasetId,
        uploadFile,
        uploadNote
      );
      toast.success(`Uploaded version v${created.version_number}`);
      setIsUploadOpen(false);
      setUploadFile(null);
      setUploadNote('');
      await loadVersions();
    } catch (err) {
      toast.error(err.message || 'CSV upload failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCompareVersions = async () => {
    if (!versionA || !versionB || versionA === versionB) {
      toast.error('Select two different versions to compare.');
      return;
    }
    try {
      setComparing(true);
      const res = await datasetsApi.compareVersions(
        selectedProjectId,
        selectedDatasetId,
        Number(versionA),
        Number(versionB)
      );
      setDiffResult(res);
    } catch (err) {
      toast.error(err.message || 'Unable to compare dataset versions');
    } finally {
      setComparing(false);
    }
  };

  const handleInspectProfile = async (v) => {
    if (activeProfile?.version_id === v.id) {
      setActiveProfile(null);
      return;
    }
    try {
      setProfilingId(v.id);
      const prof = await datasetsApi.getVersionProfile(selectedProjectId, selectedDatasetId, v.id);
      setActiveProfile(prof);
    } catch (err) {
      toast.error(err.message || 'Could not profile CSV version');
    } finally {
      setProfilingId(null);
    }
  };

  const handleDeleteDataset = async () => {
    if (!deleteTarget) return;
    try {
      setIsSubmitting(true);
      await datasetsApi.deleteDataset(selectedProjectId, deleteTarget.id);
      toast.success(`Dataset "${deleteTarget.name}" deleted`);
      setIsDeleteOpen(false);
      setDeleteTarget(null);
      await loadDatasetsForProject(selectedProjectId);
    } catch (err) {
      toast.error(err.message || 'Failed to delete dataset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const selectedDataset = datasets.find((d) => d.id === selectedDatasetId) || null;

  useEffect(() => {
    if (selectedDataset) {
      setMiloContext({
        contextType: 'dataset',
        contextId: selectedDataset.id,
        label: selectedDataset.name,
      });
    }
  }, [selectedDataset, setMiloContext]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header */}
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
          <span className="cosmic-pill">DATASET EVOLUTION</span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', marginTop: 12 }}>
            Datasets &amp; Versions
          </h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 5 }}>
            Upload versioned CSV snapshots, inspect feature distributions, and trace data drift across runs.
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {projects.length > 0 && (
            <select
              aria-label="Select project"
              className="input-base"
              style={{ width: 'auto', minWidth: 190, borderRadius: '9999px', padding: '8px 16px' }}
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          )}

          <button
            type="button"
            onClick={guardAction(() => setIsCreateOpen(true), 'Please sign in to register datasets.')}
            className="btn btn-primary"
            disabled={!selectedProjectId}
          >
            <Plus size={15} />
            <span>Register Dataset</span>
          </button>
        </div>
      </div>

      {/* Main Content */}
      {loading ? (
        <SkeletonTable rows={4} cols={4} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects yet"
          description="Create a research project first to start versioning datasets."
          actionLabel="Create Project"
          onAction={guardAction(() => navigate('/projects?create=true'), 'Please sign in to create a project.')}
        />
      ) : datasets.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No datasets in this project"
          description="Register a dataset and upload CSV versions so your runs and Experiment Intelligence can track distribution shifts."
          actionLabel="Register Dataset"
          onAction={guardAction(() => setIsCreateOpen(true), 'Please sign in to register datasets.')}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'minmax(250px, 310px) minmax(0, 1fr)',
            gap: '24px',
            alignItems: 'start',
          }}
          className="datasets-split-grid"
        >
          {/* LEFT: Project Dataset Collection */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div style={{ fontSize: '0.74rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', paddingLeft: 4 }}>
              Project Datasets ({datasets.length})
            </div>

            {datasets.map((ds) => {
              const active = ds.id === selectedDatasetId;
              return (
                <div
                  key={ds.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => setSelectedDatasetId(ds.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedDatasetId(ds.id);
                    }
                  }}
                  style={{
                    padding: '16px 18px',
                    borderRadius: '16px',
                    cursor: 'pointer',
                    border: active
                      ? '1px solid rgba(110, 231, 224, 0.42)'
                      : '1px solid var(--glass-border)',
                    background: active
                      ? 'linear-gradient(145deg, rgba(110, 231, 224, 0.11) 0%, rgba(17, 19, 30, 0.9) 100%)'
                      : 'rgba(17, 19, 30, 0.72)',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    gap: 10,
                    transition: 'all var(--transition-fast)',
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <Database size={15} color={active ? 'var(--cyan)' : 'var(--violet)'} />
                      <span
                        className="font-display"
                        style={{
                          fontWeight: 600,
                          fontSize: '0.95rem',
                          color: active ? 'var(--off-white)' : 'var(--text-secondary)',
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                        }}
                      >
                        {ds.name}
                      </span>
                    </div>
                    <p
                      style={{
                        fontSize: '0.77rem',
                        color: 'var(--text-muted)',
                        marginTop: 5,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {ds.description || 'No description'}
                    </p>
                  </div>

                  <button
                    type="button"
                    className="btn-icon"
                    style={{ width: 28, height: 28, color: 'var(--coral)', flexShrink: 0 }}
                    title="Delete dataset"
                    aria-label={`Delete ${ds.name}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      guardAction(() => {
                        setDeleteTarget(ds);
                        setIsDeleteOpen(true);
                      }, 'Please sign in to delete datasets.')();
                    }}
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* RIGHT: Selected Dataset Versions, Profiling & Diff */}
          {selectedDataset && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
              {/* Dataset Header + Upload CTA */}
              <div
                className="cosmic-panel"
                style={{
                  padding: '22px 26px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14,
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <h2 className="font-display" style={{ fontSize: '1.35rem', color: 'var(--off-white)' }}>
                      {selectedDataset.name}
                    </h2>
                    <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--cyan)', background: 'var(--cyan-dim)', padding: '2px 9px', borderRadius: '999px' }}>
                      {versions.length} {versions.length === 1 ? 'version' : 'versions'}
                    </span>
                  </div>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {selectedDataset.description || 'Upload CSV snapshots to track schema and distribution changes.'}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={guardAction(() => {
                    setUploadFile(null);
                    setUploadNote('');
                    setIsUploadOpen(true);
                  }, 'Please sign in to upload dataset versions.')}
                  className="btn btn-primary btn-sm"
                >
                  <Upload size={14} />
                  <span>Upload CSV Version</span>
                </button>
              </div>

              {/* Version Timeline */}
              {versionsLoading ? (
                <div className="cosmic-panel" style={{ padding: 24 }}>
                  <div className="skeleton" style={{ height: 110 }} />
                </div>
              ) : versions.length === 0 ? (
                <div
                  className="cosmic-panel"
                  style={{ padding: '42px 24px', textAlign: 'center', borderStyle: 'dashed' }}
                >
                  <FileSpreadsheet size={28} color="var(--cyan)" style={{ marginBottom: 10 }} />
                  <h3 style={{ fontSize: '1.05rem', color: 'var(--off-white)' }}>No CSV versions uploaded yet</h3>
                  <p style={{ fontSize: '0.84rem', color: 'var(--text-muted)', maxWidth: 420, margin: '6px auto 16px' }}>
                    Upload your first CSV snapshot to enable SHA-256 versioning, column profiling, and Experiment Intelligence drift checks.
                  </p>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={guardAction(() => setIsUploadOpen(true), 'Please sign in to upload CSV versions.')}
                  >
                    <Upload size={14} />
                    <span>Upload v1 CSV</span>
                  </button>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {versions.map((v) => (
                    <div
                      key={v.id}
                      className="cosmic-panel"
                      style={{
                        padding: '16px 20px',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '12px',
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                          <span
                            className="font-mono"
                            style={{
                              padding: '5px 11px',
                              borderRadius: '10px',
                              background: 'var(--lime-dim)',
                              border: '1px solid var(--lime-border)',
                              color: 'var(--lime)',
                              fontWeight: 700,
                              fontSize: '0.82rem',
                            }}
                          >
                            v{v.version_number}
                          </span>
                          <div>
                            <div style={{ fontSize: '0.88rem', fontWeight: 600, color: 'var(--off-white)' }}>
                              {v.change_description || `Snapshot v${v.version_number}`}
                            </div>
                            <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                              {formatBytes(v.file_size)}
                              {v.file_hash ? ` · sha256:${v.file_hash.slice(0, 10)}` : ''}
                              {v.created_at ? ` · ${new Date(v.created_at).toLocaleDateString()}` : ''}
                            </div>
                          </div>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                          {v.file_path && (
                            <>
                              <button
                                type="button"
                                className="btn btn-secondary btn-sm"
                                onClick={() => handleInspectProfile(v)}
                                disabled={profilingId === v.id}
                              >
                                <BarChart2 size={13} color="var(--cyan)" />
                                <span>
                                  {profilingId === v.id
                                    ? 'Profiling…'
                                    : activeProfile?.version_id === v.id
                                    ? 'Hide Profile'
                                    : 'Profile'}
                                </span>
                              </button>
                              <button
                                type="button"
                                className="btn-icon"
                                title={`Download v${v.version_number} CSV`}
                                aria-label={`Download version ${v.version_number}`}
                                onClick={() =>
                                  datasetsApi
                                    .downloadVersion(
                                      selectedProjectId,
                                      selectedDatasetId,
                                      v.id,
                                      `${selectedDataset.name}_v${v.version_number}.csv`
                                    )
                                    .catch((err) => toast.error(err.message || 'Download failed'))
                                }
                              >
                                <Download size={14} />
                              </button>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Inline Version Profile Drawer */}
                      {activeProfile?.version_id === v.id && (
                        <div
                          style={{
                            padding: '14px 16px',
                            borderRadius: '12px',
                            background: 'rgba(10, 11, 18, 0.72)',
                            border: '1px solid rgba(110, 231, 224, 0.22)',
                            display: 'flex',
                            flexDirection: 'column',
                            gap: '12px',
                          }}
                        >
                          <div style={{ display: 'flex', gap: 18, flexWrap: 'wrap', fontSize: '0.78rem' }}>
                            <span>
                              Rows:{' '}
                              <strong className="font-mono" style={{ color: 'var(--off-white)' }}>
                                {activeProfile.row_count}
                              </strong>
                            </span>
                            <span>
                              Columns:{' '}
                              <strong className="font-mono" style={{ color: 'var(--cyan)' }}>
                                {activeProfile.columns.length}
                              </strong>
                            </span>
                            <span>
                              Duplicate Rows:{' '}
                              <strong className="font-mono" style={{ color: activeProfile.duplicate_rows > 0 ? 'var(--peach)' : 'var(--lime)' }}>
                                {activeProfile.duplicate_rows}
                              </strong>
                            </span>
                          </div>

                          <div
                            style={{
                              display: 'grid',
                              gridTemplateColumns: 'repeat(auto-fill, minmax(190px, 1fr))',
                              gap: 8,
                            }}
                          >
                            {Object.entries(activeProfile.column_profiles || {}).map(([col, info]) => (
                              <div
                                key={col}
                                style={{
                                  padding: '10px 12px',
                                  borderRadius: 10,
                                  background: 'rgba(26, 29, 43, 0.65)',
                                  border: '1px solid var(--glass-border)',
                                  fontSize: '0.74rem',
                                }}
                              >
                                <div className="font-mono" style={{ fontWeight: 600, color: 'var(--off-white)' }}>
                                  {col}
                                </div>
                                <div style={{ color: 'var(--text-muted)', marginTop: 3 }}>
                                  {info.kind} · {info.missing_count} missing
                                </div>
                                {info.kind === 'numeric' ? (
                                  <div className="font-mono" style={{ color: 'var(--cyan)', marginTop: 4 }}>
                                    μ={info.mean} · σ={info.std}
                                  </div>
                                ) : (
                                  <div className="font-mono" style={{ color: 'var(--lavender)', marginTop: 4 }}>
                                    {Object.entries(info.proportions || {})
                                      .slice(0, 3)
                                      .map(([k, p]) => `${k}: ${(p * 100).toFixed(0)}%`)
                                      .join(' · ')}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Version Comparison & Drift Panel */}
              {versions.length >= 2 && (
                <div className="cosmic-panel" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '18px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <GitCompare size={17} color="var(--lime)" />
                      <h3 className="font-display" style={{ fontSize: '1.08rem', color: 'var(--off-white)' }}>
                        Compare Versions &amp; Distribution Shifts
                      </h3>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                      <select
                        aria-label="Baseline version"
                        className="input-base font-mono"
                        style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}
                        value={versionA}
                        onChange={(e) => setVersionA(e.target.value)}
                      >
                        {versions.map((v) => (
                          <option key={v.id} value={v.version_number}>
                            v{v.version_number}
                          </option>
                        ))}
                      </select>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>vs</span>
                      <select
                        aria-label="Target version"
                        className="input-base font-mono"
                        style={{ width: 'auto', padding: '6px 12px', fontSize: '0.8rem' }}
                        value={versionB}
                        onChange={(e) => setVersionB(e.target.value)}
                      >
                        {versions.map((v) => (
                          <option key={v.id} value={v.version_number}>
                            v{v.version_number}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={handleCompareVersions}
                        disabled={comparing}
                        className="btn btn-primary btn-sm"
                      >
                        {comparing ? 'Analyzing…' : 'Compare CSVs'}
                      </button>
                    </div>
                  </div>

                  {diffResult && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                      {/* Delta Summary Chips */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 }}>
                        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(10,11,18,0.6)', border: '1px solid var(--glass-border)' }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Row Count</div>
                          <div className="font-mono" style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--off-white)', marginTop: 4 }}>
                            {diffResult.row_count.version_a} → {diffResult.row_count.version_b}{' '}
                            <span style={{ color: diffResult.row_count.difference >= 0 ? 'var(--lime)' : 'var(--peach)', fontSize: '0.8rem' }}>
                              ({diffResult.row_count.difference >= 0 ? '+' : ''}
                              {diffResult.row_count.difference})
                            </span>
                          </div>
                        </div>

                        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(10,11,18,0.6)', border: '1px solid var(--glass-border)' }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Schema Changes</div>
                          <div className="font-mono" style={{ fontSize: '0.86rem', color: 'var(--cyan)', marginTop: 4 }}>
                            +{diffResult.columns.added.length} added · -{diffResult.columns.removed.length} removed
                          </div>
                        </div>

                        <div style={{ padding: '12px 14px', borderRadius: 12, background: 'rgba(10,11,18,0.6)', border: '1px solid var(--glass-border)' }}>
                          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Duplicate Rows</div>
                          <div className="font-mono" style={{ fontSize: '0.96rem', fontWeight: 700, color: 'var(--off-white)', marginTop: 4 }}>
                            {diffResult.duplicate_rows.version_a} → {diffResult.duplicate_rows.version_b}
                          </div>
                        </div>
                      </div>

                      {/* Missing-Value Shifts */}
                      {Object.keys(diffResult.missing_deltas || {}).length > 0 && (
                        <div>
                          <div style={{ fontSize: '0.76rem', fontWeight: 600, color: 'var(--peach)', marginBottom: 8 }}>
                            Missing-Value Changes Detected
                          </div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                            {Object.entries(diffResult.missing_deltas).map(([col, delta]) => (
                              <span
                                key={col}
                                className="font-mono"
                                style={{
                                  fontSize: '0.74rem',
                                  padding: '4px 10px',
                                  borderRadius: 999,
                                  background: 'var(--peach-dim)',
                                  border: '1px solid rgba(255,180,162,0.32)',
                                  color: 'var(--peach)',
                                }}
                              >
                                {col}: {delta > 0 ? `+${delta}` : delta} missing
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Feature & Class Distribution Shifts */}
                      {(diffResult.distribution_shifts || []).length > 0 ? (
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.78rem', fontWeight: 600, color: 'var(--lime)', marginBottom: 10 }}>
                            <AlertTriangle size={14} />
                            <span>Distribution Shifts ({diffResult.distribution_shifts.length})</span>
                          </div>
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 10 }}>
                            {diffResult.distribution_shifts.map((shift) => (
                              <div
                                key={shift.column}
                                style={{
                                  padding: '12px 14px',
                                  borderRadius: 12,
                                  background: 'rgba(10, 11, 18, 0.68)',
                                  border: `1px solid ${shift.severity === 'high' ? 'rgba(255,180,162,0.38)' : 'rgba(167,139,250,0.28)'}`,
                                  fontSize: '0.76rem',
                                }}
                              >
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                  <span className="font-mono" style={{ fontWeight: 700, color: 'var(--off-white)' }}>
                                    {shift.column}
                                  </span>
                                  <span
                                    style={{
                                      fontSize: '0.66rem',
                                      textTransform: 'uppercase',
                                      fontWeight: 700,
                                      color: shift.severity === 'high' ? 'var(--peach)' : 'var(--lavender)',
                                    }}
                                  >
                                    {shift.severity} shift
                                  </span>
                                </div>
                                {shift.kind === 'numeric' ? (
                                  <div className="font-mono" style={{ color: 'var(--cyan)', marginTop: 6 }}>
                                    Mean: {shift.mean_a} → {shift.mean_b} (Δ {shift.mean_delta >= 0 ? '+' : ''}
                                    {shift.mean_delta})
                                  </div>
                                ) : (
                                  <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginTop: 6 }}>
                                    {Object.entries(shift.classes || {})
                                      .slice(0, 4)
                                      .map(([cls, vals]) => (
                                        <div key={cls} className="font-mono" style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--text-secondary)' }}>
                                          <span>class {cls}</span>
                                          <span>
                                            {(vals.version_a * 100).toFixed(1)}% → {(vals.version_b * 100).toFixed(1)}%
                                          </span>
                                        </div>
                                      ))}
                                  </div>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : (
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.82rem', color: 'var(--lime)' }}>
                          <CheckCircle2 size={15} />
                          <span>No major feature or class distribution shifts detected between these two versions.</span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Register Dataset Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Register Dataset"
        subtitle="Create a versioned dataset container inside the active project."
      >
        <form onSubmit={handleCreateDataset} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="ds-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Dataset Name *
            </label>
            <input
              id="ds-name"
              type="text"
              required
              className="input-base"
              placeholder="e.g. CIFAR-10 Metadata or Credit Fraud Features"
              value={createForm.name}
              onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="ds-desc" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Description
            </label>
            <textarea
              id="ds-desc"
              className="input-base"
              rows={3}
              placeholder="Source, target variable, preprocessing pipeline…"
              value={createForm.description}
              onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
            />
          </div>
          <div>
            <label htmlFor="ds-path" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Reference Path (optional)
            </label>
            <input
              id="ds-path"
              type="text"
              className="input-base font-mono"
              placeholder="data/train.csv"
              value={createForm.file_path}
              onChange={(e) => setCreateForm({ ...createForm, file_path: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsCreateOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !createForm.name.trim()}>
              {isSubmitting ? 'Registering…' : 'Register Dataset'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Upload CSV Version Modal */}
      <Modal
        isOpen={isUploadOpen}
        onClose={() => setIsUploadOpen(false)}
        title={`Upload CSV Version — ${selectedDataset?.name || ''}`}
        subtitle="Creates an immutable SHA-256 versioned snapshot for profiling and diffing."
      >
        <form onSubmit={handleUploadVersion} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="ver-file" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              CSV File * (max 25 MB)
            </label>
            <input
              id="ver-file"
              type="file"
              accept=".csv,text/csv"
              required
              className="input-base"
              onChange={(e) => setUploadFile(e.target.files?.[0] || null)}
            />
          </div>
          <div>
            <label htmlFor="ver-note" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Change Description
            </label>
            <input
              id="ver-note"
              type="text"
              className="input-base"
              placeholder="e.g. Removed null age rows and rebalanced class split"
              value={uploadNote}
              onChange={(e) => setUploadNote(e.target.value)}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsUploadOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !uploadFile}>
              {isSubmitting ? 'Uploading…' : 'Upload Version'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Dataset Confirm */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDeleteDataset}
        title="Delete Dataset"
        message={`Delete "${deleteTarget?.name}" and its stored versions? Datasets referenced by existing runs are protected.`}
        confirmText="Delete Dataset"
        isLoading={isSubmitting}
      />

      <style>{`
        @media (max-width: 860px) {
          .datasets-split-grid {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
