import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonCardList } from '../components/common/LoadingSkeleton';
import { FlaskConical, Plus, Trash2, ChevronRight, FolderGit2 } from 'lucide-react';
import { useDemoGuard } from '../hooks/useDemoGuard';

export const ExperimentsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [experiments, setExperiments] = useState([]);
  const [runCounts, setRunCounts] = useState({});
  const [loading, setLoading] = useState(true);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [form, setForm] = useState({ name: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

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
        const expList = await experimentsApi.getExperiments(activeProjId);
        setExperiments(expList);

        const counts = {};
        await Promise.all(
          expList.map(async (exp) => {
            try {
              const runs = await runsApi.getRuns(exp.id);
              counts[exp.id] = runs.length;
            } catch {}
          })
        );
        setRunCounts(counts);
      } else {
        setExperiments([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load experiments');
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
      const expList = await experimentsApi.getExperiments(newProjId);
      setExperiments(expList);
      const counts = {};
      await Promise.all(
        expList.map(async (exp) => {
          try {
            const runs = await runsApi.getRuns(exp.id);
            counts[exp.id] = runs.length;
          } catch {}
        })
      );
      setRunCounts(counts);
    } catch {
      toast.error('Failed to load experiments');
    } finally {
      setLoading(false);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!form.name.trim() || !selectedProjectId) return;

    try {
      setIsSubmitting(true);
      await experimentsApi.createExperiment(selectedProjectId, {
        name: form.name.trim(),
        description: form.description.trim() || null,
      });
      toast.success('Experiment created successfully');
      setIsModalOpen(false);
      setForm({ name: '', description: '' });
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to create experiment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsSubmitting(true);
      await experimentsApi.deleteExperiment(selectedProjectId, deleteTarget.id);
      toast.success(`Experiment "${deleteTarget.name}" deleted`);
      setIsDeleteOpen(false);
      setDeleteTarget(null);
      loadData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete experiment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
            Experiment Pipelines
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Structured experiment configurations, hypotheses, and iteration setups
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
            onClick={guardAction(() => setIsModalOpen(true), 'Please log in to create experiments.')}
            className="btn btn-primary btn-sm"
            disabled={!selectedProjectId}
          >
            <Plus size={15} />
            New Experiment
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonCardList count={4} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects found"
          description="Create a project first before establishing experiment workflows."
          actionLabel="Create Project"
          onAction={guardAction(() => navigate('/projects?create=true'), 'Please log in to create a project.')}
        />
      ) : experiments.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No experiments in this project"
          description="Create your first experiment to start tracking model runs and hyperparameters."
          actionLabel="New Experiment"
          onAction={guardAction(() => setIsModalOpen(true), 'Please log in to create experiments.')}
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
          {experiments.map((exp) => (
            <div
              key={exp.id}
              className="card-surface card-hover"
              onClick={() => navigate(`/projects/${selectedProjectId}?tab=experiments`)}
              style={{
                padding: '24px',
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: '#FFFFFF',
              }}
            >
              {/* Top colored accent stripe */}
              <div
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  height: 3,
                  background: 'linear-gradient(90deg, #4F46E5 0%, #2563EB 50%, #7C3AED 100%)',
                }}
              />

              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                  <div
                    style={{
                      width: 42,
                      height: 42,
                      borderRadius: '10px',
                      background: 'linear-gradient(135deg, #EEF2FF 0%, #E0E7FF 100%)',
                      border: '1px solid #C7D2FE',
                      color: '#4F46E5',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <FlaskConical size={20} />
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      guardAction(() => {
                        setDeleteTarget(exp);
                        setIsDeleteOpen(true);
                      }, 'Please log in to delete experiments.')();
                    }}
                    className="btn-icon"
                    style={{ color: '#DC2626', padding: '6px' }}
                    title="Delete Experiment"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>

                <h3 style={{ fontSize: '1.12rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '8px', letterSpacing: '-0.01em' }}>
                  {exp.name}
                </h3>

                <p
                  style={{
                    fontSize: '0.825rem',
                    color: 'var(--text-secondary)',
                    lineHeight: 1.5,
                    minHeight: '2.8em',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                    overflow: 'hidden',
                  }}
                >
                  {exp.description || 'No description provided.'}
                </p>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingTop: '16px',
                  marginTop: '16px',
                  borderTop: '1px solid rgba(203, 213, 225, 0.45)',
                  fontSize: '0.78rem',
                }}
              >
                <span style={{ color: 'var(--text-muted)' }}>
                  <strong style={{ color: 'var(--text-main)' }}>{runCounts[exp.id] || 0}</strong> runs logged
                </span>

                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--violet-ink)', fontWeight: 700 }}>
                  <span>Open Pipeline</span>
                  <ChevronRight size={14} color="var(--violet-ink)" />
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Create Experiment Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Experiment"
        subtitle="Initialize an experiment pipeline in the selected project"
      >
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Experiment Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder="e.g. Baseline Logistic vs Tree Ensemble"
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
              placeholder="Describe research goals, model configurations..."
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !form.name.trim()}>
              {isSubmitting ? 'Creating...' : 'Create Experiment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Experiment"
        message={`Are you sure you want to delete experiment "${deleteTarget?.name}"? All runs within will be removed.`}
        confirmText="Delete Experiment"
        isLoading={isSubmitting}
      />
    </div>
  );
};
