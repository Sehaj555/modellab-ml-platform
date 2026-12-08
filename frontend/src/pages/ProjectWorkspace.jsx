import React, { Suspense, lazy, useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams, useOutletContext } from 'react-router-dom';
import {
  Plus,
  Play,
  Orbit,
  ListTree,
  Pause,
  RotateCcw,
  ChevronDown,
  BarChart3,
  GitCompare,
  Sparkles,
  Layers,
  Edit2,
  Trash2,
  FolderPlus,
} from 'lucide-react';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { metricsApi } from '../api/metrics';
import { parametersApi } from '../api/parameters';
import { modelVersionsApi } from '../api/modelVersions';
import { useToast } from '../context/ToastContext';
import { useMilo } from '../context/MiloContext';
import { useDemoGuard } from '../hooks/useDemoGuard';
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion';
import { RunInspectorPanel } from '../components/workspace/RunInspectorPanel';

const OrbitalUniverseScene = lazy(() =>
  import('../components/three/OrbitalUniverseScene').then((m) => ({ default: m.OrbitalUniverseScene }))
);
import { AccessibleOrbitTree } from '../components/workspace/AccessibleOrbitTree';
import { WorkspaceModals } from '../components/workspace/WorkspaceModals';
import { ProjectAnalyticsSection } from '../components/workspace/ProjectAnalyticsSection';
import { Modal } from '../components/common/Modal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonMetricGrid } from '../components/common/LoadingSkeleton';

export const ProjectWorkspace = () => {
  const { projectId: routeProjectId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const { setMiloContext, openMilo } = useMilo();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};
  const reducedMotion = usePrefersReducedMotion();

  const [projectsList, setProjectsList] = useState([]);
  const [activeProjectId, setActiveProjectId] = useState(routeProjectId || null);
  const [workspace, setWorkspace] = useState(null);
  const [loading, setLoading] = useState(true);
  const [viewMode, setViewMode] = useState(() => (reducedMotion ? 'tree' : 'orbit'));
  const [orbitPaused, setOrbitPaused] = useState(false);

  // Orbital Selection
  const [selectedExperimentId, setSelectedExperimentId] = useState(null);
  const [selectedRunId, setSelectedRunId] = useState(() => {
    const fromUrl = searchParams.get('runId');
    return fromUrl ? Number(fromUrl) : null;
  });
  const [inspectorDismissed, setInspectorDismissed] = useState(false);

  // Project Create/Edit Modals
  const [isNewProjectOpen, setIsNewProjectOpen] = useState(false);
  const [isEditProjectOpen, setIsEditProjectOpen] = useState(false);
  const [projectForm, setProjectForm] = useState({ name: '', description: '' });

  // Workspace Modals State
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [isMetricModalOpen, setIsMetricModalOpen] = useState(false);
  const [isParamModalOpen, setIsParamModalOpen] = useState(false);
  const [isModelVersionModalOpen, setIsModelVersionModalOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Forms
  const [expForm, setExpForm] = useState({ name: '', description: '' });
  const [runForm, setRunForm] = useState({
    experimentId: '',
    model_name: '',
    dataset_version_id: '',
  });
  const [metricForm, setMetricForm] = useState({ name: '', value: '' });
  const [paramForm, setParamForm] = useState({ name: '', value: '' });
  const [modelVersionForm, setModelVersionForm] = useState({
    version: '',
    model_name: '',
    file_path: '',
  });

  // Handle ?create=true query param seamlessly
  useEffect(() => {
    if (searchParams.get('create') === 'true') {
      searchParams.delete('create');
      setSearchParams(searchParams, { replace: true });
      guardAction(() => {
        setProjectForm({ name: '', description: '' });
        setIsNewProjectOpen(true);
      }, 'Please sign in to create a new project.')();
    }
  }, [searchParams, setSearchParams, guardAction]);

  // Load projects list and resolve active projectId
  const loadProjectsAndWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      const list = await projectsApi.getProjects();
      setProjectsList(list);

      if (list.length === 0) {
        setActiveProjectId(null);
        setWorkspace(null);
        return;
      }

      const resolvedId =
        routeProjectId && list.some((p) => String(p.id) === String(routeProjectId))
          ? String(routeProjectId)
          : String(list[0].id);

      setActiveProjectId(resolvedId);
      const data = await projectsApi.getProjectWorkspace(resolvedId);
      setWorkspace(data);

      // Auto-select best or latest run on first load so Reference #3's floating inspector shines immediately
      const fromUrl = searchParams.get('runId');
      if (fromUrl && data.runs?.some((r) => String(r.id) === String(fromUrl))) {
        setSelectedRunId(Number(fromUrl));
      } else if (!inspectorDismissed && data.runs?.length > 0) {
        setSelectedRunId((cur) => {
          if (cur && data.runs.some((r) => r.id === cur)) return cur;
          return data.summary?.best_run_id || data.runs[0].id;
        });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load project workspace');
    } finally {
      setLoading(false);
    }
  }, [routeProjectId, toast, inspectorDismissed]);

  useEffect(() => {
    loadProjectsAndWorkspace();
  }, [loadProjectsAndWorkspace, refreshIndex]);

  const project = workspace?.project || null;
  const summary = workspace?.summary || {};
  const experiments = workspace?.experiments || [];
  const runs = workspace?.runs || [];
  const datasets = workspace?.datasets || [];

  const activeRun = useMemo(
    () => (inspectorDismissed ? null : runs.find((r) => r.id === selectedRunId) || null),
    [runs, selectedRunId, inspectorDismissed]
  );

  // Keep Milo & Topbar Breadcrumb synced with active project / run
  useEffect(() => {
    if (activeRun) {
      setMiloContext({
        contextType: 'run',
        contextId: activeRun.id,
        label: project ? `${project.name} · Run #${activeRun.id}` : `Run #${activeRun.id}`,
      });
    } else if (project) {
      setMiloContext({
        contextType: 'project',
        contextId: project.id,
        label: project.name,
      });
    }
  }, [activeRun, project, setMiloContext]);

  const handleSwitchProject = (newId) => {
    setSelectedExperimentId(null);
    setSelectedRunId(null);
    setInspectorDismissed(false);
    navigate(`/projects/${newId}`);
  };

  const handleSelectRun = useCallback(
    (run) => {
      if (!run) {
        setSelectedRunId(null);
        return;
      }
      setInspectorDismissed(false);
      setSelectedRunId(run.id);
      setSelectedExperimentId(run.experiment_id);
    },
    []
  );

  const handleCloseInspector = useCallback(() => {
    setInspectorDismissed(true);
    setSelectedRunId(null);
  }, []);

  const handleResetFocus = useCallback(() => {
    setSelectedExperimentId(null);
  }, []);

  const openLaunchRunModal = (preferredExpId = null) => {
    guardAction(() => {
      if (experiments.length === 0) {
        toast.info('Create your first experiment before launching a run.');
        setIsExpModalOpen(true);
        return;
      }
      setRunForm({
        experimentId: String(preferredExpId || selectedExperimentId || experiments[0].id),
        model_name: '',
        dataset_version_id: '',
      });
      setIsRunModalOpen(true);
    }, 'Please sign in to launch runs.')();
  };

  // Project Create / Edit
  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!projectForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      const created = await projectsApi.createProject({
        name: projectForm.name.trim(),
        description: projectForm.description.trim() || null,
      });
      toast.success(`Project "${created.name}" created`);
      setIsNewProjectOpen(false);
      setProjectForm({ name: '', description: '' });
      navigate(`/projects/${created.id}`);
    } catch (err) {
      toast.error(err.message || 'Failed to create project');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUpdateProject = async (e) => {
    e.preventDefault();
    if (!project || !projectForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      await projectsApi.updateProject(project.id, {
        name: projectForm.name.trim(),
        description: projectForm.description.trim() || null,
      });
      toast.success('Project updated');
      setIsEditProjectOpen(false);
      await loadProjectsAndWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to update project');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Experiment / Run / Metric / Param / Artifact CRUD
  const handleCreateExperiment = async (e) => {
    e.preventDefault();
    if (!activeProjectId || !expForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      await experimentsApi.createExperiment(activeProjectId, {
        name: expForm.name.trim(),
        description: expForm.description.trim() || null,
      });
      toast.success('Experiment planet added to orbit');
      setIsExpModalOpen(false);
      setExpForm({ name: '', description: '' });
      await loadProjectsAndWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to create experiment');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateRun = async (e) => {
    e.preventDefault();
    if (!runForm.experimentId || !runForm.model_name.trim()) return;
    try {
      setIsSubmitting(true);
      const payload = { model_name: runForm.model_name.trim() };
      if (runForm.dataset_version_id) {
        payload.dataset_version_id = Number(runForm.dataset_version_id);
      }
      const created = await runsApi.createRun(Number(runForm.experimentId), payload);
      toast.success(`Run #${created.id} queued`);
      setIsRunModalOpen(false);
      setInspectorDismissed(false);
      setSelectedRunId(created.id);
      setSelectedExperimentId(Number(runForm.experimentId));
      await loadProjectsAndWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to create run');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStartRun = (run) => {
    guardAction(async () => {
      try {
        await runsApi.startRun(run.experiment_id, run.id);
        toast.success(`Run #${run.id} started`);
        await loadProjectsAndWorkspace();
      } catch (err) {
        toast.error(err.message || 'Failed to start run');
      }
    }, 'Please sign in to start runs.')();
  };

  const handleCompleteRun = (run) => {
    guardAction(async () => {
      try {
        await runsApi.completeRun(run.experiment_id, run.id);
        toast.success(`Run #${run.id} completed`);
        await loadProjectsAndWorkspace();
      } catch (err) {
        toast.error(err.message || 'Failed to complete run');
      }
    }, 'Please sign in to complete runs.')();
  };

  const handleFailRun = (run) => {
    guardAction(async () => {
      try {
        await runsApi.failRun(run.experiment_id, run.id);
        toast.info(`Run #${run.id} marked as failed`);
        await loadProjectsAndWorkspace();
      } catch (err) {
        toast.error(err.message || 'Failed to mark run as failed');
      }
    }, 'Please sign in to update runs.')();
  };

  const handleAddMetric = async (e) => {
    e.preventDefault();
    if (!activeRun || !metricForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      await metricsApi.createMetric(activeRun.id, {
        name: metricForm.name.trim(),
        value: Number(metricForm.value),
      });
      toast.success(`Metric "${metricForm.name}" logged`);
      setIsMetricModalOpen(false);
      setMetricForm({ name: '', value: '' });
      await loadProjectsAndWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to log metric');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddParam = async (e) => {
    e.preventDefault();
    if (!activeRun || !paramForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      await parametersApi.createParameter(activeRun.id, {
        name: paramForm.name.trim(),
        value: paramForm.value,
      });
      toast.success(`Parameter "${paramForm.name}" logged`);
      setIsParamModalOpen(false);
      setParamForm({ name: '', value: '' });
      await loadProjectsAndWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to log parameter');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddModelVersion = async (e) => {
    e.preventDefault();
    if (!activeRun || !modelVersionForm.version.trim()) return;
    try {
      setIsSubmitting(true);
      await modelVersionsApi.createModelVersion(activeRun.id, {
        version: modelVersionForm.version.trim(),
        model_name: modelVersionForm.model_name.trim() || activeRun.model_name,
        file_path: modelVersionForm.file_path.trim() || null,
      });
      toast.success(`Artifact "${modelVersionForm.version}" registered`);
      setIsModelVersionModalOpen(false);
      setModelVersionForm({ version: '', model_name: '', file_path: '' });
      await loadProjectsAndWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to register artifact');
    } finally {
      setIsSubmitting(false);
    }
  };

  const triggerDelete = (type, id, name, extraId = null) => {
    guardAction(() => {
      setDeleteTarget({ type, id, name, extraId });
      setIsDeleteOpen(true);
    }, `Please sign in to delete this ${type}.`)();
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsSubmitting(true);
      if (deleteTarget.type === 'project') {
        await projectsApi.deleteProject(deleteTarget.id);
        toast.success(`Project "${deleteTarget.name}" deleted`);
        setIsDeleteOpen(false);
        setDeleteTarget(null);
        navigate('/projects');
        await loadProjectsAndWorkspace();
        return;
      } else if (deleteTarget.type === 'experiment') {
        await experimentsApi.deleteExperiment(activeProjectId, deleteTarget.id);
        if (selectedExperimentId === deleteTarget.id) setSelectedExperimentId(null);
      } else if (deleteTarget.type === 'run') {
        await runsApi.deleteRun(deleteTarget.extraId, deleteTarget.id);
        if (selectedRunId === deleteTarget.id) handleCloseInspector();
      } else if (deleteTarget.type === 'metric') {
        await metricsApi.deleteMetric(activeRun.id, deleteTarget.id);
      } else if (deleteTarget.type === 'parameter') {
        await parametersApi.deleteParameter(activeRun.id, deleteTarget.id);
      }
      toast.success(`Deleted ${deleteTarget.name}`);
      setIsDeleteOpen(false);
      setDeleteTarget(null);
      await loadProjectsAndWorkspace();
    } catch (err) {
      toast.error(err.message || 'Delete failed');
    } finally {
      setIsSubmitting(false);
    }
  };

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  if (loading && !workspace) {
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
        <div className="skeleton" style={{ height: 54, width: '40%' }} />
        <div className="skeleton" style={{ height: 540, borderRadius: 24 }} />
        <SkeletonMetricGrid count={4} />
      </div>
    );
  }

  if (!loading && projectsList.length === 0) {
    return (
      <>
        <EmptyState
          icon={Orbit}
          title="Your galaxy is ready for its first project"
          description="Create your first ML research project to launch an interactive 3D orbital universe of experiments, runs, and analytics."
          actionLabel="Create First Project"
          onAction={guardAction(() => {
            setProjectForm({ name: '', description: '' });
            setIsNewProjectOpen(true);
          }, 'Please sign in to create a project.')}
        />
        <Modal
          isOpen={isNewProjectOpen}
          onClose={() => setIsNewProjectOpen(false)}
          title="Create New Research Project"
          subtitle="Initialize a central project planet for experiments, runs, and datasets."
        >
          <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <input
              type="text"
              required
              className="input-base"
              placeholder="e.g. Image Classification"
              value={projectForm.name}
              onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
              autoFocus
            />
            <textarea
              className="input-base"
              rows={3}
              placeholder="A study on model performance across architectures and data versions…"
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={() => setIsNewProjectOpen(false)}>
                Cancel
              </button>
              <button type="submit" className="btn btn-primary" disabled={isSubmitting}>
                Create Project
              </button>
            </div>
          </form>
        </Modal>
      </>
    );
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '26px' }}>
      {/* =========================================================
          UNIFIED PROJECT HEADER (WITH PROJECT SWITCHER + ACTIONS)
         ========================================================= */}
      <section
        id="universe-overview"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px', minWidth: 0 }}>
          <div
            style={{
              width: 48,
              height: 48,
              borderRadius: '14px',
              background:
                'linear-gradient(135deg, rgba(167, 139, 250, 0.28) 0%, rgba(183, 255, 74, 0.14) 100%)',
              border: '1px solid rgba(167, 139, 250, 0.42)',
              boxShadow: '0 0 24px -6px rgba(167, 139, 250, 0.5)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
            }}
          >
            <Layers size={21} color="var(--lavender)" />
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              {projectsList.length > 1 ? (
                <select
                  aria-label="Switch active project"
                  value={activeProjectId || ''}
                  onChange={(e) => handleSwitchProject(e.target.value)}
                  className="font-display"
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: 'var(--off-white)',
                    fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)',
                    fontWeight: 700,
                    letterSpacing: '-0.025em',
                    cursor: 'pointer',
                    outline: 'none',
                    paddingRight: '8px',
                  }}
                >
                  {projectsList.map((p) => (
                    <option key={p.id} value={p.id} style={{ background: '#11131E', color: '#F5F7FF', fontSize: '0.95rem' }}>
                      {p.name}
                    </option>
                  ))}
                </select>
              ) : (
                <h1
                  className="font-display"
                  style={{ fontSize: 'clamp(1.5rem, 2.5vw, 2.05rem)', color: 'var(--off-white)' }}
                >
                  {project?.name}
                </h1>
              )}

              <button
                type="button"
                className="btn-icon"
                style={{ width: 28, height: 28 }}
                title="Edit project"
                aria-label="Edit project"
                onClick={guardAction(() => {
                  setProjectForm({
                    name: project?.name || '',
                    description: project?.description || '',
                  });
                  setIsEditProjectOpen(true);
                }, 'Please sign in to edit projects.')}
              >
                <Edit2 size={13} />
              </button>

              <button
                type="button"
                className="btn-icon"
                style={{ width: 28, height: 28, color: 'var(--coral)' }}
                title="Delete project"
                aria-label="Delete project"
                onClick={() => project && triggerDelete('project', project.id, project.name)}
              >
                <Trash2 size={13} />
              </button>
            </div>

            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: 2 }}>
              {project?.description ||
                'A study on model performance across architectures, parameters, and dataset versions.'}
            </p>
          </div>
        </div>

        {/* Right Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '9px', flexWrap: 'wrap' }}>
          <button
            type="button"
            onClick={guardAction(() => {
              setProjectForm({ name: '', description: '' });
              setIsNewProjectOpen(true);
            }, 'Please sign in to create a project.')}
            className="btn btn-secondary btn-sm"
            title="Create new project"
          >
            <FolderPlus size={14} color="var(--lavender)" />
            <span>New Project</span>
          </button>

          <button
            type="button"
            onClick={() => openLaunchRunModal()}
            className="btn btn-secondary btn-sm"
          >
            <Play size={13} color="var(--cyan)" />
            <span>Launch Run</span>
          </button>

          <button
            type="button"
            onClick={guardAction(() => setIsExpModalOpen(true), 'Please sign in to create experiments.')}
            className="btn btn-primary btn-sm"
          >
            <Plus size={14} />
            <span>New Experiment</span>
          </button>
        </div>
      </section>

      {/* =========================================================
          FULL-BLEED GALACTIC ORBITAL UNIVERSE STAGE (MATCHING REF #3)
         ========================================================= */}
      <section
        aria-label="Project orbital experiment universe"
        style={{
          position: 'relative',
          height: 'clamp(500px, 64vh, 610px)',
          borderRadius: '26px',
          overflow: 'hidden',
          border: '1px solid rgba(167, 139, 250, 0.24)',
          background:
            'radial-gradient(ellipse 68% 62% at 46% 46%, rgba(139, 92, 246, 0.28) 0%, rgba(76, 29, 149, 0.16) 40%, rgba(9, 10, 20, 0.72) 100%)',
          boxShadow:
            '0 30px 90px -24px rgba(0, 0, 0, 0.9), inset 0 1px 0 rgba(245, 247, 255, 0.12)',
          display: 'flex',
        }}
      >
        {/* Subtle Glowing Nebula Horizon Mist along Bottom of Universe */}
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            bottom: 0,
            height: '120px',
            background:
              'linear-gradient(180deg, transparent 0%, rgba(88, 28, 135, 0.22) 55%, rgba(10, 11, 20, 0.88) 100%)',
            pointerEvents: 'none',
            zIndex: 6,
          }}
        />

        {/* 3D Orbital Canvas OR Accessible Tree */}
        <div style={{ flex: 1, position: 'relative', minWidth: 0 }}>
          {viewMode === 'orbit' ? (
            <Suspense
              fallback={
                <div
                  style={{
                    width: '100%',
                    height: '100%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--lavender)',
                    fontFamily: 'var(--font-mono)',
                    fontSize: '0.82rem',
                  }}
                >
                  Loading 3D Orbital Universe…
                </div>
              }
            >
              <OrbitalUniverseScene
                project={project}
                experiments={experiments}
                totalRuns={runs.length}
                selectedExperimentId={selectedExperimentId}
                selectedRunId={activeRun?.id ?? null}
                onSelectExperiment={(expId) =>
                  setSelectedExperimentId((cur) => (cur === expId ? null : expId))
                }
                onSelectRun={handleSelectRun}
                onResetFocus={handleResetFocus}
                paused={orbitPaused}
                reducedMotion={reducedMotion}
                fallback={
                  <AccessibleOrbitTree
                    project={project}
                    experiments={experiments}
                    primaryMetricName={summary.primary_metric_name}
                    selectedExperimentId={selectedExperimentId}
                    selectedRunId={activeRun?.id ?? null}
                    onSelectExperiment={setSelectedExperimentId}
                    onSelectRun={handleSelectRun}
                    onNewRunForExperiment={(expId) => openLaunchRunModal(expId)}
                    onDeleteExperiment={(exp) => triggerDelete('experiment', exp.id, exp.name)}
                  />
                }
              />
            </Suspense>
          ) : (
            <AccessibleOrbitTree
              project={project}
              experiments={experiments}
              primaryMetricName={summary.primary_metric_name}
              selectedExperimentId={selectedExperimentId}
              selectedRunId={activeRun?.id ?? null}
              onSelectExperiment={setSelectedExperimentId}
              onSelectRun={handleSelectRun}
              onNewRunForExperiment={(expId) => openLaunchRunModal(expId)}
              onDeleteExperiment={(exp) => triggerDelete('experiment', exp.id, exp.name)}
            />
          )}

          {/* Bottom-Left Cosmic Legend & Mode Toggle (Matching Reference #3) */}
          <div
            className="cosmic-glass"
            style={{
              position: 'absolute',
              left: 18,
              bottom: 18,
              padding: '10px 15px',
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              fontSize: '0.74rem',
              zIndex: 14,
              flexWrap: 'wrap',
            }}
          >
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--off-white)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--violet)', boxShadow: '0 0 8px var(--violet)' }} />
              Project (1)
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--off-white)' }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--lime)', boxShadow: '0 0 8px var(--lime)' }} />
              Experiments ({experiments.length})
            </span>
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, color: 'var(--off-white)' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--cyan)', boxShadow: '0 0 8px var(--cyan)' }} />
              Runs ({runs.length})
            </span>

            <div style={{ width: 1, height: 14, background: 'rgba(167, 139, 250, 0.25)' }} />

            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'orbit' ? 'tree' : 'orbit'))}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--lavender)',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                fontSize: '0.73rem',
                fontWeight: 600,
              }}
            >
              {viewMode === 'orbit' ? <ListTree size={13} /> : <Orbit size={13} />}
              <span>{viewMode === 'orbit' ? 'Tree View' : '3D Orbit'}</span>
            </button>

            {viewMode === 'orbit' && (
              <button
                type="button"
                onClick={() => setOrbitPaused((p) => !p)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--text-secondary)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '0.73rem',
                }}
              >
                {orbitPaused ? <Play size={12} /> : <Pause size={12} />}
                <span>{orbitPaused ? 'Play' : 'Pause'}</span>
              </button>
            )}

            {selectedExperimentId && viewMode === 'orbit' && (
              <button
                type="button"
                onClick={handleResetFocus}
                style={{
                  background: 'none',
                  border: 'none',
                  color: 'var(--lime)',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 4,
                  fontSize: '0.73rem',
                  fontWeight: 600,
                }}
              >
                <RotateCcw size={12} />
                <span>Reset</span>
              </button>
            )}
          </div>

          {/* Center-Bottom Scroll Cue inside Universe */}
          <button
            type="button"
            onClick={() => scrollToSection('project-analytics')}
            className="hide-on-mobile"
            style={{
              position: 'absolute',
              left: '50%',
              bottom: 14,
              transform: 'translateX(-50%)',
              zIndex: 14,
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              display: 'inline-flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 4,
              color: 'var(--lavender)',
              fontSize: '0.72rem',
            }}
          >
            <span>Scroll for Analytics</span>
            <span
              style={{
                width: 24,
                height: 24,
                borderRadius: '50%',
                border: '1px solid rgba(167, 139, 250, 0.42)',
                background: 'rgba(12, 14, 26, 0.72)',
                display: 'inline-flex',
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronDown size={13} />
            </span>
          </button>
        </div>

        {/* Floating Run Detail Inspector Card (Right Side, Matching Reference #3) */}
        {activeRun && (
          <div
            style={{
              position: 'absolute',
              top: 16,
              right: 78,
              bottom: 16,
              zIndex: 25,
              display: 'flex',
              alignItems: 'flex-start',
              maxWidth: 'calc(100% - 96px)',
            }}
          >
            <RunInspectorPanel
              projectId={activeProjectId}
              run={activeRun}
              onClose={handleCloseInspector}
              onStartRun={handleStartRun}
              onCompleteRun={handleCompleteRun}
              onFailRun={handleFailRun}
              onDeleteRun={(r) => triggerDelete('run', r.id, `Run #${r.id}`, r.experiment_id)}
              onAddMetric={guardAction(() => {
                setMetricForm({ name: '', value: '' });
                setIsMetricModalOpen(true);
              }, 'Please sign in to log metrics.')}
              onAddParam={guardAction(() => {
                setParamForm({ name: '', value: '' });
                setIsParamModalOpen(true);
              }, 'Please sign in to log parameters.')}
              onAddModelVersion={guardAction(() => {
                setModelVersionForm({ version: '', model_name: activeRun.model_name, file_path: '' });
                setIsModelVersionModalOpen(true);
              }, 'Please sign in to register artifacts.')}
              onDeleteMetric={(m) => triggerDelete('metric', m.id, `metric "${m.name}"`)}
              onDeleteParam={(p) => triggerDelete('parameter', p.id, `parameter "${p.name}"`)}
              onInspectWithMilo={(r) =>
                openMilo({
                  mode: 'investigate',
                  context: {
                    contextType: 'run',
                    contextId: r.id,
                    label: `${project?.name || 'Project'} · Run #${r.id}`,
                  },
                  prompt: `Analyze Run #${r.id} (${r.model_name}) in ${r.experiment_name}. Explain its performance and recommend next steps.`,
                })
              }
            />
          </div>
        )}

        {/* Right-Edge Vertical Navigation Pill (Matching Reference #3) */}
        <nav
          aria-label="Project sections"
          className="hide-on-mobile"
          style={{
            position: 'absolute',
            top: '50%',
            right: 14,
            transform: 'translateY(-50%)',
            zIndex: 20,
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            padding: '10px 6px',
            borderRadius: '999px',
            background: 'rgba(10, 11, 22, 0.78)',
            backdropFilter: 'blur(18px)',
            border: '1px solid rgba(167, 139, 250, 0.24)',
          }}
        >
          {[
            { id: 'universe-overview', label: 'Overview', icon: Orbit, active: true },
            { id: 'project-analytics', label: 'Analytics', icon: BarChart3 },
            { id: 'project-compare', label: 'Compare', icon: GitCompare },
            { id: 'project-insights', label: 'Insights', icon: Sparkles },
          ].map(({ id, label, icon: Icon, active }) => (
            <button
              key={id}
              type="button"
              onClick={() => scrollToSection(id)}
              title={label}
              aria-label={`Jump to ${label}`}
              style={{
                width: 46,
                height: 46,
                borderRadius: '50%',
                border: active ? '1px solid rgba(183, 255, 74, 0.55)' : '1px solid transparent',
                background: active ? 'rgba(183, 255, 74, 0.14)' : 'transparent',
                color: active ? 'var(--lime)' : 'var(--text-muted)',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: active ? '0 0 18px -4px rgba(183, 255, 74, 0.45)' : 'none',
              }}
            >
              <Icon size={16} />
            </button>
          ))}
        </nav>
      </section>

      {/* =========================================================
          DEDICATED ANALYTICAL WORKSPACE RIGHT BELOW THE UNIVERSE
         ========================================================= */}
      <ProjectAnalyticsSection
        projectId={activeProjectId}
        summary={summary}
        experiments={experiments}
        runs={runs}
        datasets={datasets}
        selectedRunId={activeRun?.id ?? null}
        onSelectRun={handleSelectRun}
      />

      {/* Project Create & Edit Modals */}
      <Modal
        isOpen={isNewProjectOpen}
        onClose={() => setIsNewProjectOpen(false)}
        title="Create New Research Project"
        subtitle="Initialize a new project planet for experiments, datasets, and runs."
      >
        <form onSubmit={handleCreateProject} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <div>
            <label htmlFor="new-proj-name" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Project Name *
            </label>
            <input
              id="new-proj-name"
              type="text"
              required
              className="input-base"
              placeholder="e.g. Image Classification"
              value={projectForm.name}
              onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="new-proj-desc" style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 }}>
              Description
            </label>
            <textarea
              id="new-proj-desc"
              className="input-base"
              rows={3}
              placeholder="A study on model performance across architectures and data versions…"
              value={projectForm.description}
              onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
            />
          </div>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsNewProjectOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !projectForm.name.trim()}>
              {isSubmitting ? 'Creating…' : 'Create Project'}
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        isOpen={isEditProjectOpen}
        onClose={() => setIsEditProjectOpen(false)}
        title="Edit Project"
        subtitle="Update project title or objective."
      >
        <form onSubmit={handleUpdateProject} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <input
            type="text"
            required
            className="input-base"
            value={projectForm.name}
            onChange={(e) => setProjectForm({ ...projectForm, name: e.target.value })}
          />
          <textarea
            className="input-base"
            rows={3}
            value={projectForm.description}
            onChange={(e) => setProjectForm({ ...projectForm, description: e.target.value })}
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
            <button type="button" className="btn btn-secondary" onClick={() => setIsEditProjectOpen(false)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !projectForm.name.trim()}>
              {isSubmitting ? 'Saving…' : 'Save Changes'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Experiment / Run / Metric / Param / Artifact / Delete Modals */}
      <WorkspaceModals
        experiments={experiments}
        datasets={datasets}
        activeRun={activeRun}
        isExpModalOpen={isExpModalOpen}
        setIsExpModalOpen={setIsExpModalOpen}
        expForm={expForm}
        setExpForm={setExpForm}
        onCreateExperiment={handleCreateExperiment}
        isRunModalOpen={isRunModalOpen}
        setIsRunModalOpen={setIsRunModalOpen}
        runForm={runForm}
        setRunForm={setRunForm}
        onCreateRun={handleCreateRun}
        isMetricModalOpen={isMetricModalOpen}
        setIsMetricModalOpen={setIsMetricModalOpen}
        metricForm={metricForm}
        setMetricForm={setMetricForm}
        onAddMetric={handleAddMetric}
        isParamModalOpen={isParamModalOpen}
        setIsParamModalOpen={setIsParamModalOpen}
        paramForm={paramForm}
        setParamForm={setParamForm}
        onAddParam={handleAddParam}
        isModelVersionModalOpen={isModelVersionModalOpen}
        setIsModelVersionModalOpen={setIsModelVersionModalOpen}
        modelVersionForm={modelVersionForm}
        setModelVersionForm={setModelVersionForm}
        onAddModelVersion={handleAddModelVersion}
        deleteTarget={deleteTarget}
        isDeleteOpen={isDeleteOpen}
        setIsDeleteOpen={setIsDeleteOpen}
        onConfirmDelete={handleConfirmDelete}
        isSubmitting={isSubmitting}
      />
    </div>
  );
};
