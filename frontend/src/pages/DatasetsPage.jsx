import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { projectsApi } from '../api/projects';
import { datasetsApi } from '../api/datasets';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonTable } from '../components/common/LoadingSkeleton';
import { Database, Plus, Copy, Check, Trash2, FolderGit2 } from 'lucide-react';
import { useDemoGuard } from '../hooks/useDemoGuard';

export const DatasetsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [datasets, setDatasets] = useState([]);
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '', file_path: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [copiedPath, setCopiedPath] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const projList = await projectsApi.getProjects();
      setProjects(projList);

      const activeProjId = selectedProjectId || (projList.length > 0 ? projList[0].id : null);
      if (activeProjId) {
        setSelectedProjectId(activeProjId);
        const dsList = await datasetsApi.getDatasets(activeProjId);
        setDatasets(dsList);
      } else {
        setDatasets([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load datasets');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshIndex]);

  const handleProjectChange = async (newProjId) => {
    setSelectedProjectId(newProjId);
    try {
      setLoading(true);
      const dsList = await datasetsApi.getDatasets(newProjId);
      setDatasets(dsList);
    } catch (err) {
      toast.error('Failed to load datasets for project');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !selectedProjectId) return;

    try {
      setIsSubmitting(true);
      await datasetsApi.createDataset(selectedProjectId, {
        name: form.name.trim(),
        description: form.description.trim() || null,
        file_path: form.file_path.trim() || null,
      });
      toast.success('Dataset registered successfully');
      setIsModalOpen(false);
      setForm({ name: '', description: '', file_path: '' });
      const dsList = await datasetsApi.getDatasets(selectedProjectId);
      setDatasets(dsList);
    } catch (err) {
      toast.error(err.message || 'Failed to create dataset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsSubmitting(true);
      await datasetsApi.deleteDataset(selectedProjectId, deleteTarget.id);
      toast.success(`Dataset "${deleteTarget.name}" deleted`);
      setIsDeleteOpen(false);
      setDeleteTarget(null);
      const dsList = await datasetsApi.getDatasets(selectedProjectId);
      setDatasets(dsList);
    } catch (err) {
      toast.error(err.message || 'Failed to delete dataset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyPath = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedPath(text);
    toast.success('Copied file path to clipboard');
    setTimeout(() => setCopiedPath(null), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
            Dataset Registry
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Manage training datasets, feature sets, and corpus locations across your projects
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
            onClick={guardAction(() => setIsModalOpen(true), 'Please log in to add datasets.')}
            className="btn btn-primary btn-sm"
            disabled={!selectedProjectId}
          >
            <Plus size={15} />
            Add Dataset
          </button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#FFFFFF', border: '1px solid var(--line)', padding: '6px 14px', borderRadius: 8, fontSize: '0.8rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
          <Database size={14} color="#4F46E5" />
          <span>Total Registered: <strong>{datasets.length}</strong> datasets</span>
        </div>
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, background: '#FFFFFF', border: '1px solid var(--line)', padding: '6px 14px', borderRadius: 8, fontSize: '0.8rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
          <FolderGit2 size={14} color="#2563EB" />
          <span>Project: <strong>{projects.find((p) => p.id === selectedProjectId)?.name || 'None'}</strong></span>
        </div>
      </div>

      {loading ? (
        <SkeletonTable rows={4} cols={4} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects created yet"
          description="Create an ML project first to start registering datasets."
          actionLabel="Create Project"
          onAction={guardAction(() => navigate('/projects?create=true'), 'Please log in to create a project.')}
        />
      ) : datasets.length === 0 ? (
        <EmptyState
          icon={Database}
          title="No datasets in this project"
          description="Register your first dataset to start organizing training data."
          actionLabel="Add Dataset"
          onAction={guardAction(() => setIsModalOpen(true), 'Please log in to add datasets.')}
        />
      ) : (
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Dataset Name</th>
                <th>Description</th>
                <th>Storage Path</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {datasets.map((d) => (
                <tr key={d.id}>
                  <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Database size={15} color="#CFC6FF" />
                      <span>{d.name}</span>
                    </div>
                  </td>
                  <td style={{ color: 'var(--text-secondary)' }}>{d.description || '—'}</td>
                  <td>
                    {d.file_path ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <code
                          style={{
                            fontSize: '0.75rem',
                            padding: '3px 8px',
                            borderRadius: 'var(--radius-xs)',
                            backgroundColor: 'var(--bg-subtle)',
                            border: '1px solid var(--border-subtle)',
                            color: 'var(--text-main)',
                            fontFamily: 'var(--font-mono)',
                          }}
                        >
                          {d.file_path}
                        </code>
                        <button
                          onClick={() => copyPath(d.file_path)}
                          className="btn-icon"
                          style={{ padding: '4px' }}
                          title="Copy file path"
                        >
                          {copiedPath === d.file_path ? <Check size={13} color="var(--status-completed)" /> : <Copy size={13} />}
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-dim)' }}>Not specified</span>
                    )}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      onClick={guardAction(() => {
                        setDeleteTarget(d);
                        setIsDeleteOpen(true);
                      }, 'Please log in to delete datasets.')}
                      className="btn-icon"
                      style={{ color: 'var(--accent-coral)', padding: '6px' }}
                      title="Delete Dataset"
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

      {/* Add Dataset Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Register Dataset"
        subtitle="Associate a dataset with the selected project"
      >
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Dataset Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder="e.g. churn_features_v1.parquet"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              autoFocus
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Description
            </label>
            <textarea
              className="input-base"
              rows={3}
              placeholder="Features included, train/val split, origin..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Storage File Path
            </label>
            <input
              type="text"
              className="input-base"
              placeholder="s3://bucket/data/churn.parquet or /data/train.csv"
              value={form.file_path}
              onChange={(e) => setForm({ ...form, file_path: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !form.name.trim()}>
              {isSubmitting ? 'Registering...' : 'Register Dataset'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Dataset"
        message={`Are you sure you want to delete dataset "${deleteTarget?.name}"?`}
        confirmText="Delete Dataset"
        isLoading={isSubmitting}
      />
    </div>
  );
};
