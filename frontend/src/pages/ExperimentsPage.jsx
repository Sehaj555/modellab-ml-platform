import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import {
  FlaskConical,
  Plus,
  Trash2,
  ArrowUpRight,
  FolderGit2,
  Play,
} from 'lucide-react';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { useToast } from '../context/ToastContext';
import { useMilo } from '../context/MiloContext';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonCardList } from '../components/common/LoadingSkeleton';
import { useDemoGuard } from '../hooks/useDemoGuard';

const ORBIT_ACCENTS = ['#A78BFA', '#B7FF4A', '#6EE7E0', '#FFB4A2'];

export const ExperimentsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { setMiloContext } = useMilo();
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

  const loadExperimentsForProject = useCallback(async (projId) => {
    if (!projId) {
      setExperiments([]);
      return;
    }
    const expList = await experimentsApi.getExperiments(projId);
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
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoading(true);
    projectsApi
      .getProjects()
      .then(async (projList) => {
        if (!mounted) return;
        setProjects(projList);
        const activeId = selectedProjectId || (projList[0] ? String(projList[0].id) : '');
        setSelectedProjectId(activeId);
        if (activeId) {
          const p = projList.find((x) => String(x.id) === String(activeId));
          setMiloContext({
            contextType: 'project',
            contextId: Number(activeId),
            label: p?.name || `Project #${activeId}`,
          });
          await loadExperimentsForProject(activeId);
        }
      })
      .catch((err) => toast.error(err.message || 'Failed to load experiments'))
      .finally(() => mounted && setLoading(false));
    return () => {
      mounted = false;
    };
  }, [refreshIndex]);

  const handleProjectChange = async (newProjId) => {
    setSelectedProjectId(newProjId);
    const p = projects.find((x) => String(x.id) === String(newProjId));
    setMiloContext({
      contextType: 'project',
      contextId: Number(newProjId),
      label: p?.name || `Project #${newProjId}`,
    });
    try {
      setLoading(true);
      await loadExperimentsForProject(newProjId);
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
      toast.success('Experiment created');
      setIsModalOpen(false);
      setForm({ name: '', description: '' });
      await loadExperimentsForProject(selectedProjectId);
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
      await loadExperimentsForProject(selectedProjectId);
    } catch (err) {
      toast.error(err.message || 'Failed to delete experiment');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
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
          <span className="cosmic-pill">EXPERIMENT PIPELINES</span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', marginTop: 12 }}>
            Experiments
          </h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 5 }}>
            Organize hypotheses and jump straight into any project&apos;s orbital universe.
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
            onClick={guardAction(() => setIsModalOpen(true), 'Please sign in to create experiments.')}
            className="btn btn-primary"
            disabled={!selectedProjectId}
          >
            <Plus size={15} />
            <span>New Experiment</span>
          </button>
        </div>
      </div>

      {loading ? (
        <SkeletonCardList count={4} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects found"
          description="Create a project first before setting up experiments."
          actionLabel="Create Project"
          onAction={guardAction(() => navigate('/projects?create=true'), 'Please sign in to create a project.')}
        />
      ) : experiments.length === 0 ? (
        <EmptyState
          icon={FlaskConical}
          title="No experiments in this project"
          description="Create your first experiment to place a new planet into this project's orbital universe."
          actionLabel="New Experiment"
          onAction={guardAction(() => setIsModalOpen(true), 'Please sign in to create experiments.')}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(330px, 1fr))',
            gap: '22px',
          }}
        >
          {experiments.map((exp, idx) => {
            const accent = ORBIT_ACCENTS[idx % ORBIT_ACCENTS.length];
            return (
              <div
                key={exp.id}
                role="button"
                tabIndex={0}
                className="cosmic-panel card-hover"
                onClick={() => navigate(`/projects/${selectedProjectId}`)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate(`/projects/${selectedProjectId}`);
                  }
                }}
                style={{
                  padding: '24px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '18px',
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
                    <div
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: '12px',
                        background: `${accent}1A`,
                        border: `1px solid ${accent}44`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <FlaskConical size={19} color={accent} />
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        guardAction(() => {
                          setDeleteTarget(exp);
                          setIsDeleteOpen(true);
                        }, 'Please sign in to delete experiments.')();
                      }}
                      className="btn-icon"
                      style={{ color: 'var(--coral)', width: 30, height: 30 }}
                      title="Delete experiment"
                      aria-label={`Delete ${exp.name}`}
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>

                  <h2 className="font-display" style={{ fontSize: '1.16rem', color: 'var(--off-white)', marginBottom: 8 }}>
                    {exp.name}
                  </h2>

                  <p
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.55,
                      minHeight: '2.8em',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {exp.description || 'Active experiment pipeline.'}
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    paddingTop: '14px',
                    borderTop: '1px solid var(--glass-border)',
                    fontSize: '0.78rem',
                  }}
                >
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--text-secondary)' }}>
                    <Play size={12} color="var(--cyan)" />
                    <strong className="font-mono" style={{ color: 'var(--off-white)' }}>
                      {runCounts[exp.id] || 0}
                    </strong>{' '}
                    runs logged
                  </span>

                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4, color: 'var(--lime)', fontWeight: 600 }}>
                    <span>Open Universe</span>
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Create Experiment"
        subtitle="Add a new experiment planet to the selected project."
      >
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="exp-pg-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Experiment Name *
            </label>
            <input
              id="exp-pg-name"
              type="text"
              required
              className="input-base"
              placeholder="e.g. ResNet50 Augmentation Study"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              autoFocus
            />
          </div>

          <div>
            <label htmlFor="exp-pg-desc" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Hypothesis / Notes
            </label>
            <textarea
              id="exp-pg-desc"
              className="input-base"
              rows={3}
              placeholder="Describe what you are comparing…"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" onClick={() => setIsModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !form.name.trim()}>
              {isSubmitting ? 'Creating…' : 'Create Experiment'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Experiment"
        message={`Delete "${deleteTarget?.name}" and all runs inside it?`}
        confirmText="Delete Experiment"
        isLoading={isSubmitting}
      />
    </div>
  );
};
