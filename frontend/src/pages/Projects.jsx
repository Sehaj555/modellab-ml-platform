import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, useOutletContext } from 'react-router-dom';
import { projectsApi } from '../api/projects';
import { useToast } from '../context/ToastContext';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonCardList } from '../components/common/LoadingSkeleton';
import {
  FolderGit2,
  Plus,
  Search,
  MoreVertical,
  Edit2,
  Trash2,
  ChevronRight,
  FlaskConical,
  Play,
  Calendar,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useDemoGuard } from '../hooks/useDemoGuard';

export const Projects = () => {
  const navigate = useNavigate();
  const { isDemo, isAuthenticated } = useAuth();
  const { guardAction } = useDemoGuard();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [summaries, setSummaries] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');

  // Modals state
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [activeProject, setActiveProject] = useState(null);

  // Form states
  const [formName, setFormName] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Check URL query param for ?create=true
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      if (isDemo || !isAuthenticated) {
        searchParams.delete('create');
        setSearchParams(searchParams, { replace: true });
        guardAction(() => {})('Please log in to create projects.');
        return;
      }
      setIsCreateOpen(true);
      searchParams.delete('create');
      setSearchParams(searchParams, { replace: true });
    }
  }, [searchParams, setSearchParams, isDemo, isAuthenticated, guardAction]);

  const loadProjects = useCallback(async () => {
    try {
      setLoading(true);
      const data = await projectsApi.getProjects();
      setProjects(data);

      const sumMap = {};
      await Promise.all(
        data.map(async (p) => {
          try {
            const sum = await projectsApi.getProjectSummary(p.id);
            sumMap[p.id] = sum;
          } catch {
            // summary fallback
          }
        })
      );
      setSummaries(sumMap);
    } catch (err) {
      toast.error(err.message || 'Failed to fetch projects');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadProjects();
  }, [loadProjects, refreshIndex]);

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!formName.trim()) return;

    try {
      setIsSubmitting(true);
      const created = await projectsApi.createProject({
        name: formName.trim(),
        description: formDesc.trim() || null,
      });
      toast.success(`Project "${created.name}" created successfully`);
      setIsCreateOpen(false);
      setFormName('');
      setFormDesc('');
      loadProjects();
    } catch (err) {
      toast.error(err.message || 'Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEdit = async (e) => {
    e.preventDefault();
    if (!activeProject || !formName.trim()) return;

    try {
      setIsSubmitting(true);
      await projectsApi.updateProject(activeProject.id, {
        name: formName.trim(),
        description: formDesc.trim() || null,
      });
      toast.success('Project updated successfully');
      setIsEditOpen(false);
      setActiveProject(null);
      loadProjects();
    } catch (err) {
      toast.error(err.message || 'Failed to update project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!activeProject) return;

    try {
      setIsSubmitting(true);
      await projectsApi.deleteProject(activeProject.id);
      toast.success(`Project "${activeProject.name}" deleted`);
      setIsDeleteOpen(false);
      setActiveProject(null);
      loadProjects();
    } catch (err) {
      toast.error(err.message || 'Failed to delete project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const openEditModal = (p, e) => {
    e.stopPropagation();
    guardAction(() => {
      setActiveProject(p);
      setFormName(p.name);
      setFormDesc(p.description || '');
      setIsEditOpen(true);
    }, 'Please log in to edit projects.')();
  };

  const openDeleteModal = (p, e) => {
    e.stopPropagation();
    guardAction(() => {
      setActiveProject(p);
      setIsDeleteOpen(true);
    }, 'Please log in to delete projects.')();
  };

  const filteredProjects = projects.filter((p) =>
    p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      {/* Header & Controls */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, letterSpacing: '-0.02em', color: '#1E1B4B' }}>
            Machine Learning Projects
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Root workspaces containing datasets, experiment configurations, and model versions
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {/* Search */}
          <div style={{ position: 'relative', width: '240px' }}>
            <Search
              size={15}
              style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-dim)' }}
            />
            <input
              type="text"
              className="input-base"
              style={{ paddingLeft: '36px' }}
              placeholder="Search projects..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

           <button
            onClick={guardAction(() => {
              setFormName('');
              setFormDesc('');
              setIsCreateOpen(true);
            }, 'Please log in to create a new project.')}
            className="btn btn-primary">
            <Plus size={16} />
            New Project
          </button>
        </div>
      </div>

      {/* Projects Grid */}
      {loading ? (
        <SkeletonCardList count={6} />
      ) : filteredProjects.length === 0 ? (
        projects.length === 0 ? (
          <EmptyState
            icon={FolderGit2}
            title="Your ML workspace is empty."
            description="Create your first project to start organizing datasets, experiments, and model runs."
            actionLabel="Create Project"
            onAction={guardAction(() => {
              setFormName('');
              setFormDesc('');
              setIsCreateOpen(true);
            }, 'Please log in to create a new project.')}
          />
        ) : (
          <div className="card-surface" style={{ padding: '48px', textAlign: 'center', color: 'var(--text-muted)' }}>
            No projects match "{searchQuery}"
          </div>
        )
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))',
            gap: '20px',
          }}
        >
          {filteredProjects.map((p) => {
            const summary = summaries[p.id] || {};
            return (
              <div
                key={p.id}
                className="card-surface card-hover"
                onClick={() => navigate(`/projects/${p.id}`)}
                style={{
                  borderRadius: 'var(--radius-lg)',
                  backgroundColor: '#FFFFFF',
                  border: '1px solid var(--border-card)',
                  boxShadow: 'var(--card-shadow)',
                  padding: '24px',
                  cursor: 'pointer',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  position: 'relative',
                  overflow: 'hidden',
                  transition: 'all 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#818CF8';
                  e.currentTarget.style.transform = 'translateY(-3px)';
                  e.currentTarget.style.boxShadow = 'var(--card-shadow-elevated)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = 'var(--border-card)';
                  e.currentTarget.style.transform = 'none';
                  e.currentTarget.style.boxShadow = 'var(--card-shadow)';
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
                      <FolderGit2 size={20} />
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <button
                        onClick={(e) => openEditModal(p, e)}
                        className="btn-icon"
                        title="Edit Project"
                        style={{ padding: '6px' }}
                      >
                        <Edit2 size={14} />
                      </button>
                      <button
                        onClick={(e) => openDeleteModal(p, e)}
                        className="btn-icon"
                        title="Delete Project"
                        style={{ padding: '6px', color: '#DC2626' }}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>

                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '8px', letterSpacing: '-0.01em' }}>
                    {p.name}
                  </h3>

                  <p
                    style={{
                      fontSize: '0.835rem',
                      color: 'var(--text-secondary)',
                      lineHeight: 1.5,
                      minHeight: '2.8em',
                      display: '-webkit-box',
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: 'vertical',
                      overflow: 'hidden',
                    }}
                  >
                    {p.description || 'No description provided for this project.'}
                  </p>
                </div>

                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    paddingTop: '16px',
                    marginTop: '18px',
                    borderTop: '1px solid var(--line)',
                    fontSize: '0.78rem',
                  }}
                >
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.74rem', fontWeight: 600, background: 'var(--paper-2)', padding: '3px 8px', borderRadius: 6, color: '#1E1B4B' }}>
                      <FlaskConical size={12} color="#4F46E5" />
                      <strong>{summary.total_experiments || 0}</strong> Exps
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.74rem', fontWeight: 600, background: 'var(--paper-2)', padding: '3px 8px', borderRadius: 6, color: '#1E1B4B' }}>
                      <Play size={11} color="#2563EB" />
                      <strong>{summary.total_runs || 0}</strong> Runs
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', color: 'var(--violet-ink)', fontWeight: 700 }}>
                    <span>Workspace</span>
                    <ChevronRight size={14} color="var(--violet-ink)" />
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create Project Modal */}
      <Modal
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        title="Create New ML Project"
        subtitle="Initialize a container for experiments, datasets, and runs"
      >
        <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Project Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder="e.g. Fraud Detection Engine"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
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
              placeholder="Describe the objective, hypotheses, or model architecture..."
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsCreateOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !formName.trim()}>
              {isSubmitting ? 'Creating...' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Edit Project Modal */}
      <Modal
        isOpen={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        title="Edit Project"
        subtitle="Update project metadata"
      >
        <form onSubmit={handleEdit} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Project Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Description
            </label>
            <textarea
              className="input-base"
              rows={3}
              value={formDesc}
              onChange={(e) => setFormDesc(e.target.value)}
              style={{ resize: 'vertical' }}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsEditOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !formName.trim()}>
              {isSubmitting ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Project Modal */}
      <ConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete Project"
        message={`Are you sure you want to delete "${activeProject?.name}"? All associated datasets, experiments, runs, parameters, metrics, and model versions will be permanently removed.`}
        confirmText="Delete Project"
        isLoading={isSubmitting}
      />
    </div>
  );
};
