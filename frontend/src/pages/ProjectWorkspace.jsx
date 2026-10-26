import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useParams, useNavigate, useSearchParams, useOutletContext } from 'react-router-dom';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { datasetsApi } from '../api/datasets';
import { metricsApi } from '../api/metrics';
import { parametersApi } from '../api/parameters';
import { modelVersionsApi } from '../api/modelVersions';
import { useToast } from '../context/ToastContext';
import { MetricCard } from '../components/common/MetricCard';
import { StatusBadge } from '../components/common/StatusBadge';
import { MetricTrendChart } from '../components/charts/MetricTrendChart';
import { ComparisonChart } from '../components/charts/ComparisonChart';
import { Modal } from '../components/common/Modal';
import { ConfirmModal } from '../components/common/ConfirmModal';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonMetricGrid, SkeletonTable, SkeletonCardList } from '../components/common/LoadingSkeleton';
import { useDemoGuard } from '../hooks/useDemoGuard';
import {
  FolderGit2,
  Database,
  FlaskConical,
  Play,
  Layers,
  GitCompare,
  Plus,
  PlayCircle,
  CheckCircle,
  Clock,
  Award,
  ChevronRight,
  Edit2,
  Trash2,
  ExternalLink,
  Copy,
  Check,
  FileCode,
  Tag,
  Sliders,
  BarChart2,
  Cpu,
  ArrowUpRight,
  TrendingUp,
} from 'lucide-react';

export const ProjectWorkspace = () => {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};

  // Active tab: overview | datasets | experiments | runs | model-versions | compare
  const currentTab = searchParams.get('tab') || 'overview';
  const selectedRunIdFromUrl = searchParams.get('runId');

  const setTab = (tab) => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  };

  // State
  const [project, setProject] = useState(null);
  const [summary, setSummary] = useState(null);
  const [datasets, setDatasets] = useState([]);
  const [experiments, setExperiments] = useState([]);
  const [runs, setRuns] = useState([]);
  const [runsByExp, setRunsByExp] = useState({});
  const [modelVersions, setModelVersions] = useState([]);
  const [loading, setLoading] = useState(true);

  // Run selection for comparison tab
  const [selectedRunIds, setSelectedRunIds] = useState(new Set());

  // Run details drawer / modal
  const [activeRunDetails, setActiveRunDetails] = useState(null);
  const [runDetailsLoading, setRunDetailsLoading] = useState(false);
  const [runMetrics, setRunMetrics] = useState([]);
  const [runParameters, setRunParameters] = useState([]);
  const [runModelVersion, setRunModelVersion] = useState(null);

  // Modals
  const [isDatasetModalOpen, setIsDatasetModalOpen] = useState(false);
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [isRunModalOpen, setIsRunModalOpen] = useState(false);
  const [isAddMetricModalOpen, setIsAddMetricModalOpen] = useState(false);
  const [isAddParamModalOpen, setIsAddParamModalOpen] = useState(false);
  const [isAddModelVersionModalOpen, setIsAddModelVersionModalOpen] = useState(false);

  // Delete modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { type, id, name, extraId }
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Forms
  const [datasetForm, setDatasetForm] = useState({ name: '', description: '', file_path: '' });
  const [expForm, setExpForm] = useState({ name: '', description: '' });
  const [runForm, setRunForm] = useState({ experimentId: '', model_name: '' });
  const [metricForm, setMetricForm] = useState({ name: '', value: '' });
  const [paramForm, setParamForm] = useState({ name: '', value: '' });
  const [modelVersionForm, setModelVersionForm] = useState({ version: '', model_name: '', file_path: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Copied file path indicator
  const [copiedPath, setCopiedPath] = useState(null);

  // Load project workspace data
  const loadWorkspace = useCallback(async () => {
    try {
      setLoading(true);
      const proj = await projectsApi.getProject(projectId);
      setProject(proj);

      const sum = await projectsApi.getProjectSummary(projectId);
      setSummary(sum);

      const dsList = await datasetsApi.getDatasets(projectId);
      setDatasets(dsList);

      const exps = await experimentsApi.getExperiments(projectId);
      setExperiments(exps);

      // Fetch runs for all experiments
      const expRunsMap = {};
      const allRunsList = [];
      const allModelVersionsList = [];

      await Promise.all(
        exps.map(async (exp) => {
          try {
            const expRuns = await runsApi.getRuns(exp.id);
            expRunsMap[exp.id] = expRuns;

            // Fetch metrics and parameters for comparison & overview
            const enriched = await Promise.all(
              expRuns.map(async (r) => {
                let mList = [];
                let pList = [];
                let mvList = [];
                try {
                  mList = await metricsApi.getMetrics(r.id);
                } catch {}
                try {
                  pList = await parametersApi.getParameters(r.id);
                } catch {}
                try {
                  mvList = await modelVersionsApi.getModelVersions(r.id);
                  if (mvList && mvList.length > 0) {
                    mvList.forEach((mv) => {
                      allModelVersionsList.push({
                        ...mv,
                        runId: r.id,
                        experimentId: exp.id,
                        experimentName: exp.name,
                      });
                    });
                  }
                } catch {}

                const metricsObj = {};
                mList.forEach((m) => {
                  metricsObj[m.name] = m.value;
                });

                const paramsObj = {};
                pList.forEach((p) => {
                  paramsObj[p.name] = p.value;
                });

                return {
                  ...r,
                  experimentId: exp.id,
                  experimentName: exp.name,
                  metrics: metricsObj,
                  rawMetrics: mList,
                  parameters: paramsObj,
                  rawParameters: pList,
                  modelVersion: mvList[0] || null,
                };
              })
            );

            allRunsList.push(...enriched);
          } catch (err) {
            console.error('Error fetching runs for exp', exp.id, err);
          }
        })
      );

      allRunsList.sort((a, b) => b.id - a.id);
      setRuns(allRunsList);
      setRunsByExp(expRunsMap);
      setModelVersions(allModelVersionsList);

      // Auto-select first 3 completed runs for comparison by default
      if (allRunsList.length > 0) {
        setSelectedRunIds((prev) => {
          if (prev.size === 0) {
            const initial = new Set(allRunsList.slice(0, 3).map((r) => r.id));
            return initial;
          }
          return prev;
        });
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load project workspace');
    } finally {
      setLoading(false);
    }
  }, [projectId, toast]);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace, refreshIndex]);

  // Load specific run details when opened
  const openRunDetails = async (run) => {
    setActiveRunDetails(run);
    setRunDetailsLoading(true);
    try {
      const [m, p, mv] = await Promise.all([
        metricsApi.getMetrics(run.id),
        parametersApi.getParameters(run.id),
        modelVersionsApi.getModelVersions(run.id),
      ]);
      setRunMetrics(m);
      setRunParameters(p);
      setRunModelVersion(mv && mv.length > 0 ? mv[0] : null);
    } catch (err) {
      toast.error('Failed to load run metrics');
    } finally {
      setRunDetailsLoading(false);
    }
  };

  // Check URL runId parameter
  useEffect(() => {
    if (selectedRunIdFromUrl && runs.length > 0) {
      const target = runs.find((r) => String(r.id) === String(selectedRunIdFromUrl));
      if (target) {
        openRunDetails(target);
      }
    }
  }, [selectedRunIdFromUrl, runs]);

  // Run status actions: Start & Complete
  const handleStartRun = async (run, e) => {
    if (e) e.stopPropagation();
    guardAction(async () => {
      try {
        await runsApi.startRun(run.experimentId, run.id);
        toast.success(`Run #${run.id} started. Telemetry active.`);
        loadWorkspace();
        if (activeRunDetails && activeRunDetails.id === run.id) {
          setActiveRunDetails((prev) => ({ ...prev, status: 'RUNNING' }));
        }
      } catch (err) {
        toast.error(err.message || 'Failed to start run');
      }
    }, 'Please log in to start runs.')();
  };

  const handleCompleteRun = async (run, e) => {
    if (e) e.stopPropagation();
    guardAction(async () => {
      try {
        await runsApi.completeRun(run.experimentId, run.id);
        toast.success(`Run #${run.id} marked COMPLETED.`);
        loadWorkspace();
        if (activeRunDetails && activeRunDetails.id === run.id) {
          setActiveRunDetails((prev) => ({ ...prev, status: 'COMPLETED' }));
        }
      } catch (err) {
        toast.error(err.message || 'Failed to complete run');
      }
    }, 'Please log in to complete runs.')();
  };

  // Form handlers
  const handleCreateDataset = async (e) => {
    e.preventDefault();
    if (!datasetForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      await datasetsApi.createDataset(projectId, {
        name: datasetForm.name.trim(),
        description: datasetForm.description.trim() || null,
        file_path: datasetForm.file_path.trim() || null,
      });
      toast.success('Dataset registered successfully');
      setIsDatasetModalOpen(false);
      setDatasetForm({ name: '', description: '', file_path: '' });
      loadWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to create dataset');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCreateExperiment = async (e) => {
    e.preventDefault();
    if (!expForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      await experimentsApi.createExperiment(projectId, {
        name: expForm.name.trim(),
        description: expForm.description.trim() || null,
      });
      toast.success('Experiment initialized');
      setIsExpModalOpen(false);
      setExpForm({ name: '', description: '' });
      loadWorkspace();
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
      const newRun = await runsApi.createRun(runForm.experimentId, {
        model_name: runForm.model_name.trim(),
      });
      toast.success(`Run #${newRun.id} queued successfully`);
      setIsRunModalOpen(false);
      loadWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to create run');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddMetric = async (e) => {
    e.preventDefault();
    if (!activeRunDetails || !metricForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      const created = await metricsApi.createMetric(activeRunDetails.id, {
        name: metricForm.name.trim(),
        value: metricForm.value,
      });
      toast.success(`Metric "${created.name}" recorded`);
      setIsAddMetricModalOpen(false);
      openRunDetails(activeRunDetails);
      loadWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to add metric');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddParameter = async (e) => {
    e.preventDefault();
    if (!activeRunDetails || !paramForm.name.trim()) return;
    try {
      setIsSubmitting(true);
      const created = await parametersApi.createParameter(activeRunDetails.id, {
        name: paramForm.name.trim(),
        value: paramForm.value,
      });
      toast.success(`Parameter "${created.name}" recorded`);
      setIsAddParamModalOpen(false);
      openRunDetails(activeRunDetails);
      loadWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to add parameter');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAddVersion = async (e) => {
    e.preventDefault();
    if (!activeRunDetails || !modelVersionForm.version.trim()) return;
    try {
      setIsSubmitting(true);
      const created = await modelVersionsApi.createModelVersion(activeRunDetails.id, {
        version: modelVersionForm.version.trim(),
        model_name: modelVersionForm.model_name.trim() || activeRunDetails.model_name,
        file_path: modelVersionForm.file_path.trim() || null,
      });
      toast.success(`Model version "${created.version}" registered`);
      setIsAddModelVersionModalOpen(false);
      openRunDetails(activeRunDetails);
      loadWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to create model version');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Generic delete trigger
  const confirmDelete = (type, id, name, extraId = null) => {
    guardAction(() => {
      setDeleteTarget({ type, id, name, extraId });
      setIsDeleteModalOpen(true);
    }, `Please log in to delete this ${type}.`)();
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsSubmitting(true);
      if (deleteTarget.type === 'dataset') {
    await datasetsApi.deleteDataset(projectId, deleteTarget.id);

    const updatedDatasets = await datasetsApi.getDatasets(projectId);
    setDatasets(updatedDatasets);

    toast.success(`Dataset "${deleteTarget.name}" deleted`);
} else if (deleteTarget.type === 'experiment') {
        await experimentsApi.deleteExperiment(projectId, deleteTarget.id);
        toast.success(`Experiment "${deleteTarget.name}" deleted`);
      } else if (deleteTarget.type === 'run') {
        await runsApi.deleteRun(deleteTarget.extraId, deleteTarget.id);
        toast.success(`Run #${deleteTarget.id} deleted`);
        if (activeRunDetails && activeRunDetails.id === deleteTarget.id) {
          setActiveRunDetails(null);
        }
      } else if (deleteTarget.type === 'metric') {
        await metricsApi.deleteMetric(activeRunDetails.id, deleteTarget.id);
        toast.success('Metric deleted');
        openRunDetails(activeRunDetails);
      } else if (deleteTarget.type === 'parameter') {
        await parametersApi.deleteParameter(activeRunDetails.id, deleteTarget.id);
        toast.success('Parameter deleted');
        openRunDetails(activeRunDetails);
      }
      setIsDeleteModalOpen(false);
      setDeleteTarget(null);
      loadWorkspace();
    } catch (err) {
      toast.error(err.message || 'Failed to delete');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Best model and highest metric across workspace
  const { bestModelName, highestMetricValue, highestMetricName } = useMemo(() => {
    let bestVal = -1;
    let bestM = 'None';
    let bestMetric = 'Score';
    runs.forEach((r) => {
      Object.entries(r.metrics || {}).forEach(([k, v]) => {
        const num = Number(v);
        if (num > bestVal) {
          bestVal = num;
          bestM = r.model_name;
          bestMetric = k;
        }
      });
    });
    return {
      bestModelName: bestM,
      highestMetricValue: bestVal,
      highestMetricName: bestMetric,
    };
  }, [runs]);

  // Chart data for Overview Trend
  const trendData = useMemo(() => {
    return runs
      .filter((r) => Object.keys(r.metrics || {}).length > 0)
      .slice(0, 15)
      .reverse()
      .map((r) => {
        const firstKey = Object.keys(r.metrics)[0];
        return {
          runId: r.id,
          modelName: r.model_name,
          metricName: firstKey,
          value: Number(r.metrics[firstKey]),
          status: r.status,
          timestamp: r.completed_at || r.started_at,
        };
      });
  }, [runs]);

  // Selected runs for comparison
  const comparedRuns = useMemo(() => {
    return runs.filter((r) => selectedRunIds.has(r.id));
  }, [runs, selectedRunIds]);

  const toggleRunSelection = (runId) => {
    setSelectedRunIds((prev) => {
      const next = new Set(prev);
      if (next.has(runId)) {
        next.delete(runId);
      } else {
        next.add(runId);
      }
      return next;
    });
  };

  const copyToClipboard = (text) => {
    navigator.clipboard.writeText(text);
    setCopiedPath(text);
    toast.success('Path copied to clipboard');
    setTimeout(() => setCopiedPath(null), 2000);
  };

  const tabs = [
    { id: 'overview', label: 'Unified Dashboard', icon: BarChart2 },
    { id: 'experiments', label: 'Experiments', count: experiments.length, icon: FlaskConical },
    { id: 'runs', label: 'All Runs', count: runs.length, icon: Play },
    { id: 'compare', label: 'Deep Compare', count: selectedRunIds.size, icon: GitCompare },
    { id: 'datasets', label: 'Datasets', count: datasets.length, icon: Database },
    { id: 'model-versions', label: 'Model Artifacts', count: modelVersions.length, icon: Layers },
  ];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      {/* Top Workspace Header with Project Title & Tabs */}
      <div
        className="card-surface"
        style={{
          padding: '26px 30px 18px',
          position: 'relative',
          overflow: 'hidden',
          backgroundColor: 'rgba(255, 255, 255, 0.85)',
          backdropFilter: 'blur(20px)',
          WebkitBackdropFilter: 'blur(20px)',
          border: '1px solid var(--border-card)',
          borderRadius: 'var(--radius-lg)',
          boxShadow: 'var(--card-shadow)',
        }}
      >
        {/* Scientific Accent Line */}
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: '4px',
            background: 'linear-gradient(90deg, #4F46E5 0%, #2563EB 50%, #7C3AED 100%)',
          }}
        />

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '22px', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span
                style={{
                  fontSize: '0.72rem',
                  fontWeight: 800,
                  color: '#4338CA',
                  textTransform: 'uppercase',
                  letterSpacing: '0.08em',
                  backgroundColor: 'rgba(79, 70, 229, 0.12)',
                  padding: '3px 10px',
                  borderRadius: '9999px',
                  border: '1px solid rgba(79, 70, 229, 0.25)',
                }}
              >
                ML Workspace
              </span>
              <span style={{ color: 'rgba(203, 213, 225, 0.6)' }}>&bull;</span>
              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                PROJECT #{projectId}
              </span>
            </div>

            <h1 style={{ fontSize: '1.8rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.025em' }}>
              {project?.name || 'Loading Project...'}
            </h1>
            <p style={{ fontSize: '0.86rem', color: 'var(--text-secondary)', marginTop: '4px', maxWidth: '640px' }}>
              {project?.description || 'Active research environment for model experiments and tracking.'}
            </p>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={guardAction(() => {
                if (experiments.length === 0) {
                  toast.info('Please create an experiment before queueing a run.');
                  setIsExpModalOpen(true);
                } else {
                  setRunForm({ experimentId: experiments[0].id, model_name: 'RandomForest' });
                  setIsRunModalOpen(true);
                }
              }, 'Please log in to launch runs.')}
              className="btn btn-primary"
              style={{
                borderRadius: '9999px',
                padding: '8px 18px',
                fontSize: '0.82rem',
                fontWeight: 700,
                boxShadow: '0 4px 14px rgba(107,75,255, 0.28)',
              }}
            >
              <Play size={14} color="#ffffff" strokeWidth={2.5} />
              <span>Launch Run</span>
            </button>
            <button
              onClick={guardAction(() => setIsExpModalOpen(true), 'Please log in to create experiments.')}
              className="btn btn-secondary"
              style={{
                borderRadius: '9999px',
                padding: '8px 18px',
                fontSize: '0.82rem',
                fontWeight: 700,
                backgroundColor: 'rgba(255, 255, 255, 0.9)',
              }}
            >
              <Plus size={14} color="var(--violet-ink)" strokeWidth={2.5} />
              <span>New Experiment</span>
            </button>
          </div>
        </div>

        {/* Tab Navigation (Sense Floating Pill Tabs) */}
        <div
          style={{
            display: 'flex',
            gap: '8px',
            overflowX: 'auto',
            padding: '6px',
            backgroundColor: 'rgba(203, 213, 225, 0.45)',
            borderRadius: '9999px',
            border: '1px solid rgba(203, 213, 225, 0.5)',
          }}
        >
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = currentTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setTab(tab.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '7px',
                  padding: '8px 16px',
                  background: isActive ? '#ffffff' : 'transparent',
                  border: 'none',
                  borderRadius: '9999px',
                  boxShadow: isActive ? '0 4px 14px rgba(15, 42, 67, 0.08)' : 'none',
                  color: isActive ? 'var(--text-main)' : 'var(--text-secondary)',
                  fontWeight: isActive ? 700 : 500,
                  fontSize: '0.82rem',
                  cursor: 'pointer',
                  whiteSpace: 'nowrap',
                  transition: 'all 0.18s ease',
                }}
              >
                <Icon size={15} color={isActive ? 'var(--violet-ink)' : 'currentColor'} />
                <span>{tab.label}</span>
                {typeof tab.count === 'number' && (
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      padding: '2px 7px',
                      borderRadius: '9999px',
                      backgroundColor: isActive ? 'rgba(107,75,255, 0.14)' : 'rgba(148, 163, 184, 0.25)',
                      color: isActive ? 'var(--violet-ink)' : 'var(--text-muted)',
                      transition: 'all 0.18s ease',
                    }}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* =========================================================================
          TAB 1: PROJECT OVERVIEW
      ========================================================================= */}
      {currentTab === 'overview' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
          {/* Summary metrics */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <MetricCard
              label="Experiments"
              value={summary?.total_experiments || 0}
              subtitle="Active pipelines"
              icon={FlaskConical}
              accentColor="#CFC6FF"
            />
            <MetricCard
              label="Total Runs"
              value={summary?.total_runs || 0}
              subtitle="Logged trials"
              icon={Play}
              accentColor="var(--violet-ink)"
            />
            <MetricCard
              label="Completed"
              value={summary?.completed_runs || 0}
              subtitle="Successfully evaluated"
              icon={CheckCircle}
              accentColor="#2F9E6B"
            />
            <MetricCard
              label="Active / Running"
              value={summary?.running_runs || 0}
              subtitle="In execution"
              icon={PlayCircle}
              accentColor="#2d7a86"
            />
            <MetricCard
              label="Top Model"
              isText
              value={bestModelName}
              subtitle={
                highestMetricValue >= 0
                  ? `${highestMetricName}: ${highestMetricValue > 1 ? highestMetricValue : (highestMetricValue * 100).toFixed(1) + '%'}`
                  : 'Awaiting metrics'
              }
              icon={Award}
              accentColor="var(--violet-ink)"
            />
          </div>

          {/* Metric trend chart */}
          <MetricTrendChart
            data={trendData}
            title={`${project?.name || 'Project'} — Model Performance Curve`}
            height={280}
          />

          {/* Recent Experiments & Runs */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }} className="overview-split">
            {/* Experiments Glance */}
            <div className="card-surface" style={{ padding: '20px 24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-main)' }}>
                  Active Experiments
                </h3>
                <button onClick={() => setTab('experiments')} className="btn btn-ghost btn-sm">
                  View All ({experiments.length})
                </button>
              </div>

              {experiments.length === 0 ? (
                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  No experiments created yet.
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {experiments.slice(0, 4).map((exp) => (
                    <div
                      key={exp.id}
                      onClick={() => setTab('experiments')}
                      style={{
                        padding: '12px 14px',
                        borderRadius: '8px',
                        backgroundColor: 'var(--bg-card-elevated)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        cursor: 'pointer',
                        transition: 'background-color 0.15s ease',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card-hover)')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-card-elevated)')}
                    >
                      <div>
                        <div style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-main)' }}>
                          {exp.name}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                          {runsByExp[exp.id]?.length || 0} runs recorded
                        </div>
                      </div>
                      <ChevronRight size={16} color="var(--text-dim)" />
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Unified Runs & Key Metrics Section */}
          <div className="card-surface" style={{ padding: '24px 28px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px', flexWrap: 'wrap', gap: '12px' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.015em' }}>
                  Model Trials & Executions
                </h3>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                  View accuracy, loss, hyperparameters, and live run status all in one table. Check boxes to compare.
                </p>
              </div>
              <div style={{ display: 'flex', gap: '8px' }}>
                <button
                  onClick={guardAction(() => {
                    if (experiments.length === 0) {
                      toast.info('Please create an experiment before queueing a run.');
                      setIsExpModalOpen(true);
                    } else {
                      setRunForm({ experimentId: experiments[0].id, model_name: 'RandomForest' });
                      setIsRunModalOpen(true);
                    }
                  }, 'Please log in to launch runs.')}
                  className="btn btn-primary btn-sm"
                >
                  <Plus size={14} />
                  Queue Run
                </button>
                {selectedRunIds.size >= 2 && (
                  <button onClick={() => setTab('compare')} className="btn btn-secondary btn-sm">
                    <GitCompare size={14} color="var(--violet-ink)" />
                    Compare ({selectedRunIds.size})
                  </button>
                )}
              </div>
            </div>

            {runs.length === 0 ? (
              <div style={{ padding: '36px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.88rem' }}>
                No runs executed yet in this project. Click <strong>Queue Run</strong> to start your first ML trial.
              </div>
            ) : (
              <div className="data-table-wrapper">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th style={{ width: '40px' }} title="Select for comparison">Compare</th>
                      <th>Run ID</th>
                      <th>Model Architecture</th>
                      <th>Experiment</th>
                      <th>Status</th>
                      <th>Primary Metrics</th>
                      <th>Controls</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {runs.slice(0, 8).map((r) => {
                      const isSelected = selectedRunIds.has(r.id);
                      const metricKeys = Object.keys(r.metrics || {});

                      return (
                        <tr
                          key={r.id}
                          onClick={() => openRunDetails(r)}
                          style={{ cursor: 'pointer' }}
                        >
                          <td onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              checked={isSelected}
                              onChange={() => toggleRunSelection(r.id)}
                              style={{ cursor: 'pointer', accentColor: 'var(--violet-ink)' }}
                              title="Compare this run"
                            />
                          </td>
                          <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-main)' }}>
                            #{r.id}
                          </td>
                          <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <Cpu size={15} color="var(--violet-ink)" />
                              <span>{r.model_name}</span>
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-secondary)' }}>{r.experimentName}</td>
                          <td>
                            <StatusBadge status={r.status} size="sm" />
                          </td>
                          <td>
                            {metricKeys.length === 0 ? (
                              <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>No metrics</span>
                            ) : (
                              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                                {metricKeys.slice(0, 3).map((key) => {
                                  const val = Number(r.metrics[key]);
                                  return (
                                    <span
                                      key={key}
                                      style={{
                                        fontSize: '0.72rem',
                                        padding: '2px 7px',
                                        borderRadius: '9999px',
                                        backgroundColor: 'rgba(203, 213, 225, 0.65)',
                                        border: '1px solid rgba(203, 213, 225, 0.6)',
                                        color: 'var(--text-main)',
                                        fontFamily: 'var(--font-mono)',
                                        fontWeight: 600,
                                      }}
                                    >
                                      {key}: {val > 1 ? val : `${(val * 100).toFixed(1)}%`}
                                    </span>
                                  );
                                })}
                              </div>
                            )}
                          </td>
                          <td onClick={(e) => e.stopPropagation()}>
                            <div style={{ display: 'flex', gap: '6px' }}>
                              {r.status === 'PENDING' && (
                                <button
                                  onClick={(e) => handleStartRun(r, e)}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                                  title="Transition to RUNNING"
                                >
                                  <Play size={12} color="var(--violet-ink)" />
                                  Start
                                </button>
                              )}
                              {r.status === 'RUNNING' && (
                                <button
                                  onClick={(e) => handleCompleteRun(r, e)}
                                  className="btn btn-secondary btn-sm"
                                  style={{ padding: '3px 8px', fontSize: '0.72rem', borderColor: 'var(--status-completed-border)' }}
                                  title="Transition to COMPLETED"
                                >
                                  <Check size={12} color="var(--status-completed)" />
                                  Complete
                                </button>
                              )}
                            </div>
                          </td>
                          <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                            <button
                              onClick={() => confirmDelete('run', r.id, `Run #${r.id}`, r.experimentId)}
                              className="btn-icon"
                              style={{ color: 'var(--accent-coral)', padding: '6px' }}
                              title="Delete Run"
                            >
                              <Trash2 size={15} />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
            {runs.length > 8 && (
              <div style={{ textAlign: 'center', marginTop: '14px' }}>
                <button onClick={() => setTab('runs')} className="btn btn-ghost btn-sm">
                  View all {runs.length} runs →
                </button>
              </div>
            )}
          </div>

          {/* Quick Comparison Section (if runs selected) */}
          {selectedRunIds.size >= 2 && comparedRuns.length >= 2 && (
            <div className="card-surface" style={{ padding: '24px 28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                <div>
                  <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.015em' }}>
                    Quick Run Comparison ({comparedRuns.length} selected)
                  </h3>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                    Immediate side-by-side performance check without leaving the page.
                  </p>
                </div>
                <button onClick={() => setTab('compare')} className="btn btn-ghost btn-sm">
                  Open Deep Compare →
                </button>
              </div>
              <ComparisonChart runs={comparedRuns} />
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 2: DATASETS
      ========================================================================= */}
      {currentTab === 'datasets' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Project Datasets
              </h2>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                Registered data artifacts and training corpora associated with this project
              </p>
            </div>
            <button onClick={guardAction(() => setIsDatasetModalOpen(true), 'Please log in to add datasets.')} className="btn btn-primary btn-sm">
              <Plus size={15} />
              Add Dataset
            </button>
          </div>

          {datasets.length === 0 ? (
            <EmptyState
              icon={Database}
              title="No datasets yet"
              description="Add your first dataset to start organizing training data for your experiments."
              actionLabel="Add Dataset"
              onAction={guardAction(() => setIsDatasetModalOpen(true), 'Please log in to add datasets.')}
            />
          ) : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Dataset Name</th>
                    <th>Description</th>
                    <th>File Path</th>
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
                              onClick={() => copyToClipboard(d.file_path)}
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
                          onClick={() => confirmDelete('dataset', d.id, d.name)}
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
        </div>
      )}

      {/* =========================================================================
          TAB 3: EXPERIMENTS
      ========================================================================= */}
      {currentTab === 'experiments' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Experimentation Pipelines
              </h2>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                Structured pipelines grouping related model iterations and hyperparameter sweeps
              </p>
            </div>
            <button onClick={guardAction(() => setIsExpModalOpen(true), 'Please log in to create experiments.')} className="btn btn-primary btn-sm">
              <Plus size={15} />
              New Experiment
            </button>
          </div>

          {experiments.length === 0 ? (
            <EmptyState
              icon={FlaskConical}
              title="No experiments yet"
              description="Create an experiment to start tracking model runs, hyperparameter sweeps, and evaluations."
              actionLabel="New Experiment"
              onAction={guardAction(() => setIsExpModalOpen(true), 'Please log in to create experiments.')}
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '20px' }}>
              {experiments.map((exp) => {
                const expRuns = runs.filter((r) => r.experimentId === exp.id);
                // Find best run in this experiment
                let bestExpRun = null;
                let highestVal = -1;
                expRuns.forEach((r) => {
                  Object.values(r.metrics || {}).forEach((v) => {
                    const num = Number(v);
                    if (num > highestVal) {
                      highestVal = num;
                      bestExpRun = r;
                    }
                  });
                });

                return (
                  <div
                    key={exp.id}
                    className="card-surface"
                    style={{
                      padding: '24px',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'space-between',
                    }}
                  >
                    <div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                          <div
                            style={{
                              width: 36,
                              height: 36,
                              borderRadius: '9999px',
                              backgroundColor: 'rgba(107,75,255, 0.14)',
                              border: '1px solid #CFC6FF',
                              color: 'var(--violet-ink)',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <FlaskConical size={18} />
                          </div>
                          <div>
                            <h3 style={{ fontSize: '1.05rem', fontWeight: 700, color: 'var(--text-main)' }}>
                              {exp.name}
                            </h3>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                              EXP #{exp.id}
                            </span>
                          </div>
                        </div>

                        <button
                          onClick={() => confirmDelete('experiment', exp.id, exp.name)}
                          className="btn-icon"
                          style={{ color: 'var(--accent-berry)', padding: '6px' }}
                          title="Delete Experiment"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)', lineHeight: 1.5, marginBottom: '16px' }}>
                        {exp.description || 'No description provided for this experiment.'}
                      </p>

                      {/* Best run highlight badge */}
                      {bestExpRun ? (
                        <div
                          style={{
                            padding: '8px 12px',
                            borderRadius: '9999px',
                            backgroundColor: 'rgba(107,75,255, 0.14)',
                            border: '1px solid #CFC6FF',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            marginBottom: '16px',
                          }}
                        >
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--violet-ink)', fontWeight: 700 }}>
                            <Award size={14} />
                            <span>Best Run: #{bestExpRun.id} ({bestExpRun.model_name})</span>
                          </div>
                          <span style={{ fontFamily: 'var(--font-mono)', fontSize: '0.75rem', fontWeight: 700, color: 'var(--violet-ink)' }}>
                            {highestVal > 1 ? highestVal : `${(highestVal * 100).toFixed(1)}%`}
                          </span>
                        </div>
                      ) : (
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginBottom: '16px' }}>
                          No evaluated runs yet
                        </div>
                      )}

                      {/* Recent runs preview */}
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '16px' }}>
                        {expRuns.slice(0, 3).map((r) => (
                          <div
                            key={r.id}
                            onClick={() => openRunDetails(r)}
                            style={{
                              padding: '8px 12px',
                              borderRadius: 'var(--radius-xs)',
                              backgroundColor: 'var(--bg-subtle)',
                              border: '1px solid var(--border-subtle)',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center',
                              fontSize: '0.78rem',
                              cursor: 'pointer',
                            }}
                          >
                            <span style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                              Run #{r.id} &bull; {r.model_name}
                            </span>
                            <StatusBadge status={r.status} size="sm" />
                          </div>
                        ))}
                      </div>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '12px', borderTop: '1px solid var(--border-subtle)' }}>
                      <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                        <strong>{expRuns.length}</strong> total runs
                      </span>
                      <button
                        onClick={guardAction(() => {
                          setRunForm({ experimentId: exp.id, model_name: 'RandomForest' });
                          setIsRunModalOpen(true);
                        }, 'Please log in to run models.')}
                        className="btn btn-secondary btn-sm"
                      >
                        <Plus size={13} />
                        Run Model
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 4: RUNS
      ========================================================================= */}
      {currentTab === 'runs' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
                Model Execution Runs
              </h2>
              <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
                Tracked training runs with recorded metrics, hyperparameters, and artifacts
              </p>
            </div>

            <button
              onClick={guardAction(() => {
                if (experiments.length === 0) {
                  toast.info('Create an experiment before queuing a run.');
                  setIsExpModalOpen(true);
                } else {
                  setRunForm({ experimentId: experiments[0].id, model_name: ' ' });
                  setIsRunModalOpen(true);
                }
              }, 'Please log in to queue runs.')}
              className="btn btn-primary btn-sm"
            >
              <Plus size={15} />
              Queue Run
            </button>
          </div>

          {runs.length === 0 ? (
            <EmptyState
              icon={Play}
              title="No runs recorded"
              description="Your experiment runs, models, and telemetry will appear here once executed."
              actionLabel="Launch First Run"
              onAction={guardAction(() => {
                if (experiments.length === 0) {
                  setIsExpModalOpen(true);
                } else {
                  setRunForm({ experimentId: experiments[0].id, model_name: '' });
                  setIsRunModalOpen(true);
                }
              }, 'Please log in to launch runs.')}
            />
          ) : (
            <div className="data-table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th style={{ width: '40px' }}>Compare</th>
                    <th>Run ID</th>
                    <th>Model Architecture</th>
                    <th>Experiment</th>
                    <th>Status</th>
                    <th>Primary Metrics</th>
                    <th>Controls</th>
                    <th style={{ textAlign: 'right' }}>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {runs.map((r) => {
                    const isSelected = selectedRunIds.has(r.id);
                    const metricKeys = Object.keys(r.metrics || {});

                    return (
                      <tr
                        key={r.id}
                        onClick={() => openRunDetails(r)}
                        style={{ cursor: 'pointer' }}
                      >
                        {/* Checkbox for compare */}
                        <td onClick={(e) => e.stopPropagation()}>
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => toggleRunSelection(r.id)}
                            style={{ cursor: 'pointer', accentColor: 'var(--violet-ink)' }}
                          />
                        </td>
                        <td style={{ fontFamily: 'var(--font-mono)', fontWeight: 700, color: 'var(--text-main)' }}>
                          #{r.id}
                        </td>
                        <td style={{ fontWeight: 600, color: 'var(--text-main)' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <Cpu size={15} color="var(--violet-ink)" />
                            <span>{r.model_name}</span>
                          </div>
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>{r.experimentName}</td>
                        <td>
                          <StatusBadge status={r.status} size="sm" />
                        </td>
                        <td>
                          {metricKeys.length === 0 ? (
                            <span style={{ color: 'var(--text-dim)', fontSize: '0.75rem' }}>No metrics</span>
                          ) : (
                            <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                              {metricKeys.slice(0, 2).map((key) => {
                                const val = Number(r.metrics[key]);
                                return (
                                  <span
                                    key={key}
                                    style={{
                                      fontSize: '0.72rem',
                                      padding: '2px 7px',
                                      borderRadius: '9999px',
                                      backgroundColor: 'rgba(203, 213, 225, 0.65)',
                                      border: '1px solid rgba(203, 213, 225, 0.6)',
                                      color: 'var(--text-main)',
                                      fontFamily: 'var(--font-mono)',
                                      fontWeight: 600,
                                    }}
                                  >
                                    {key}: {val > 1 ? val : `${(val * 100).toFixed(1)}%`}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </td>
                        <td onClick={(e) => e.stopPropagation()}>
                          <div style={{ display: 'flex', gap: '6px' }}>
                            {r.status === 'PENDING' && (
                              <button
                                onClick={(e) => handleStartRun(r, e)}
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '3px 8px', fontSize: '0.72rem' }}
                                title="Transition to RUNNING"
                              >
                                <Play size={12} color="var(--violet-ink)" />
                                Start
                              </button>
                            )}
                            {r.status === 'RUNNING' && (
                              <button
                                onClick={(e) => handleCompleteRun(r, e)}
                                className="btn btn-secondary btn-sm"
                                style={{ padding: '3px 8px', fontSize: '0.72rem', borderColor: 'var(--status-completed-border)' }}
                                title="Transition to COMPLETED"
                              >
                                <Check size={12} color="var(--status-completed)" />
                                Complete
                              </button>
                            )}
                          </div>
                        </td>
                        <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                          <button
                            onClick={() => confirmDelete('run', r.id, `Run #${r.id}`, r.experimentId)}
                            className="btn-icon"
                            style={{ color: 'var(--accent-coral)', padding: '6px' }}
                            title="Delete Run"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 5: MODEL VERSIONS
      ========================================================================= */}
      {currentTab === 'model-versions' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Model Registry & Artifacts
            </h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
              Versioned model weights, serializations, and checkpoints linked to completed runs
            </p>
          </div>

          {modelVersions.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="No model versions registered"
              description="When a model run produces weights or checkpoints (e.g. model.pkl), record them into the registry."
              actionLabel="View Runs"
              onAction={() => setTab('runs')}
            />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '18px' }}>
              {modelVersions.map((mv, idx) => (
                <div
                  key={mv.id}
                  className="card-surface"
                  style={{
                    padding: '22px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    position: 'relative',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                      <span
                        style={{
                          fontSize: '0.78rem',
                          fontWeight: 700,
                          padding: '3px 10px',
                          borderRadius: '9999px',
                          backgroundColor: idx === 0 ? 'rgba(107,75,255, 0.14)' : 'var(--bg-subtle)',
                          color: idx === 0 ? 'var(--violet-ink)' : 'var(--text-secondary)',
                          border: idx === 0 ? '1px solid #CFC6FF' : '1px solid var(--border-subtle)',
                        }}
                      >
                        {mv.version}
                        {idx === 0 && ' (Latest)'}
                      </span>

                      <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)', fontFamily: 'var(--font-mono)' }}>
                        RUN #{mv.runId}
                      </span>
                    </div>

                    <h3 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '4px' }}>
                      {mv.model_name}
                    </h3>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: '16px' }}>
                      Pipeline: {mv.experimentName}
                    </div>

                    {/* File Path */}
                    {mv.file_path && (
                      <div
                        style={{
                          padding: '8px 12px',
                          borderRadius: 'var(--radius-xs)',
                          backgroundColor: 'var(--bg-subtle)',
                          border: '1px solid var(--border-subtle)',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          gap: '8px',
                        }}
                      >
                        <code style={{ fontSize: '0.75rem', color: 'var(--text-main)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {mv.file_path}
                        </code>
                        <button
                          onClick={() => copyToClipboard(mv.file_path)}
                          className="btn-icon"
                          style={{ padding: '3px' }}
                          title="Copy file path"
                        >
                          {copiedPath === mv.file_path ? <Check size={12} color="var(--status-completed)" /> : <Copy size={12} />}
                        </button>
                      </div>
                    )}
                  </div>

                  <div
                    style={{
                      marginTop: '20px',
                      paddingTop: '12px',
                      borderTop: '1px solid var(--border-subtle)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      fontSize: '0.72rem',
                      color: 'var(--text-dim)',
                    }}
                  >
                    <span>
                      {mv.created_at ? new Date(mv.created_at).toLocaleDateString() : 'Active'}
                    </span>
                    <button
                      onClick={() => {
                        const target = runs.find((r) => r.id === mv.runId);
                        if (target) openRunDetails(target);
                      }}
                      className="btn btn-ghost btn-sm"
                      style={{ padding: '2px 8px', fontSize: '0.72rem', color: 'var(--violet-ink)', fontWeight: 700 }}
                    >
                      Inspect Run <ArrowUpRight size={12} color="var(--violet-ink)" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          TAB 6: COMPARE
      ========================================================================= */}
      {currentTab === 'compare' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-main)' }}>
              Interactive Run Comparison
            </h2>
            <p style={{ fontSize: '0.825rem', color: 'var(--text-secondary)' }}>
              Compare hyperparameters, metric rankings, and performance deviations across model trials
            </p>
          </div>

          {/* Run selection chip bar */}
          <div className="card-surface" style={{ padding: '16px 20px', borderRadius: 'var(--radius-lg)' }}>
            <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '10px' }}>
              Select Runs to Compare ({selectedRunIds.size} selected):
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {runs.map((r) => {
                const isSelected = selectedRunIds.has(r.id);
                return (
                  <button
                    key={r.id}
                    type="button"
                    onClick={() => toggleRunSelection(r.id)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      padding: '7px 16px',
                      borderRadius: '9999px',
                      border: isSelected ? '1px solid rgba(107,75,255, 0.45)' : '1px solid var(--border-card)',
                      backgroundColor: isSelected ? '#ffffff' : 'rgba(255, 255, 255, 0.65)',
                      color: isSelected ? 'var(--text-main)' : 'var(--text-secondary)',
                      fontSize: '0.8rem',
                      fontWeight: 700,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease',
                      boxShadow: isSelected ? '0 4px 14px rgba(15, 42, 67, 0.08)' : 'none',
                    }}
                  >
                    <span
                      style={{
                        width: 15,
                        height: 15,
                        borderRadius: '9999px',
                        border: isSelected ? '1px solid var(--violet-ink)' : '1px solid var(--border-card)',
                        backgroundColor: isSelected ? 'var(--violet-ink)' : 'transparent',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                        fontSize: '10px',
                        flexShrink: 0,
                      }}
                    >
                      {isSelected && <Check size={10} strokeWidth={3} />}
                    </span>
                    <span style={{ fontFamily: 'var(--font-mono)' }}>Run #{r.id}</span>
                    <span style={{ color: isSelected ? 'var(--violet-ink)' : 'var(--text-muted)', fontSize: '0.75rem', fontWeight: 500 }}>
                      ({r.model_name})
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {comparedRuns.length === 0 ? (
            <EmptyState
              icon={GitCompare}
              title="No runs selected for comparison"
              description="Click the checkboxes above to compare model architectures, hyperparameters, and evaluation metrics side-by-side."
            />
          ) : (
            <>
              {/* Dynamic Comparison Chart */}
              <ComparisonChart runs={comparedRuns} height={320} />

              {/* Performance Leaderboard Ranking */}
              <div className="card-surface" style={{ padding: '20px 24px' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
                  Performance Leaderboard & Metric Comparison
                </h3>
                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Rank</th>
                        <th>Run</th>
                        <th>Model</th>
                        <th>Experiment</th>
                        {/* Unique metric columns */}
                        {Array.from(new Set(comparedRuns.flatMap((r) => Object.keys(r.metrics || {})))).map((m) => (
                          <th key={m} style={{ textTransform: 'capitalize' }}>
                            {m.replace(/_/g, ' ')}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {/* Sort runs by highest primary metric */}
                      {[...comparedRuns]
                        .sort((a, b) => {
                          const valA = Number(Object.values(a.metrics || {})[0]) || 0;
                          const valB = Number(Object.values(b.metrics || {})[0]) || 0;
                          return valB - valA;
                        })
                        .map((r, rank) => {
                          const allMetricKeys = Array.from(
                            new Set(comparedRuns.flatMap((x) => Object.keys(x.metrics || {})))
                          );
                          return (
                            <tr key={r.id}>
                              <td>
                                <span
                                  style={{
                                    fontFamily: 'var(--font-mono)',
                                    fontWeight: 700,
                                    fontSize: '0.8rem',
                                    color: rank === 0 ? '#fbbf24' : 'var(--text-dim)',
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: '4px',
                                  }}
                                >
                                  {rank === 0 && <Award size={14} color="#fbbf24" />}
                                  #{rank + 1}
                                </span>
                              </td>
                              <td style={{ fontWeight: 600 }}>Run #{r.id}</td>
                              <td style={{ color: 'var(--text-main)' }}>{r.model_name}</td>
                              <td style={{ color: 'var(--text-muted)' }}>{r.experimentName}</td>
                              {allMetricKeys.map((mk) => {
                                const val = r.metrics?.[mk];
                                return (
                                  <td key={mk} style={{ fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                                    {val !== undefined ? (
                                      <span style={{ color: 'var(--violet-ink)', fontWeight: 700 }}>
                                        {Number(val) > 1 ? Number(val).toFixed(2) : `${(Number(val) * 100).toFixed(1)}%`}
                                      </span>
                                    ) : (
                                      <span style={{ color: 'var(--text-dim)' }}>—</span>
                                    )}
                                  </td>
                                );
                              })}
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Parameter Comparison Matrix */}
              <div className="card-surface" style={{ padding: '20px 24px' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 700, color: 'var(--text-main)', marginBottom: '14px' }}>
                  Hyperparameter Differential Matrix
                </h3>
                <div className="data-table-wrapper">
                  <table className="data-table">
                    <thead>
                      <tr>
                        <th>Parameter Key</th>
                        {comparedRuns.map((r) => (
                          <th key={r.id}>
                            Run #{r.id} ({r.model_name})
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Array.from(new Set(comparedRuns.flatMap((r) => Object.keys(r.parameters || {})))).length === 0 ? (
                        <tr>
                          <td colSpan={comparedRuns.length + 1} style={{ textAlign: 'center', color: 'var(--text-dim)' }}>
                            No hyperparameters recorded for the selected runs.
                          </td>
                        </tr>
                      ) : (
                        Array.from(
                          new Set(comparedRuns.flatMap((r) => Object.keys(r.parameters || {})))
                        ).map((paramKey) => {
                          // Check if parameter values differ across runs
                          const values = comparedRuns.map((r) => r.parameters?.[paramKey]);
                          const isDiff = new Set(values).size > 1;

                          return (
                            <tr key={paramKey} style={{ backgroundColor: isDiff ? 'rgba(107,75,255, 0.1)' : undefined }}>
                              <td style={{ fontWeight: 600, color: isDiff ? 'var(--violet-ink)' : 'var(--text-secondary)' }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                                  <Sliders size={13} />
                                  <span>{paramKey}</span>
                                </div>
                              </td>
                              {comparedRuns.map((r) => (
                                <td key={r.id} style={{ fontFamily: 'var(--font-mono)' }}>
                                  {r.parameters?.[paramKey] !== undefined ? (
                                    <span style={{ color: isDiff ? 'var(--violet-ink)' : 'var(--text-main)', fontWeight: isDiff ? 700 : 500 }}>
                                      {r.parameters[paramKey]}
                                    </span>
                                  ) : (
                                    <span style={{ color: 'var(--text-dim)' }}>—</span>
                                  )}
                                </td>
                              ))}
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      )}

      {/* =========================================================================
          12. RUN DETAILS MODAL / DRAWER
      ========================================================================= */}
      {activeRunDetails && (
        <Modal
          isOpen={Boolean(activeRunDetails)}
          onClose={() => setActiveRunDetails(null)}
          title={`Run #${activeRunDetails.id} — ${activeRunDetails.model_name}`}
          subtitle={`Experiment: ${activeRunDetails.experimentName}`}
          maxWidth="680px"
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            {/* Header Status & Timing Banner */}
            <div
              style={{
                padding: '16px 20px',
                borderRadius: '10px',
                backgroundColor: 'var(--bg-card-elevated)',
                border: '1px solid var(--border-subtle)',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '6px' }}>
                  <StatusBadge status={activeRunDetails.status} />
                  <span style={{ fontSize: '0.8rem', color: 'var(--text-dim)' }}>
                    ID: {activeRunDetails.id}
                  </span>
                </div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  Started: {activeRunDetails.started_at ? new Date(activeRunDetails.started_at).toLocaleString() : 'Not started yet'}
                </div>
                {activeRunDetails.completed_at && (
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    Completed: {new Date(activeRunDetails.completed_at).toLocaleString()}
                  </div>
                )}
              </div>

              {/* Status transition controls */}
              <div style={{ display: 'flex', gap: '8px' }}>
                {activeRunDetails.status === 'PENDING' && (
                  <button
                    onClick={() => handleStartRun(activeRunDetails)}
                    className="btn btn-primary btn-sm"
                  >
                    <Play size={13} />
                    Start Run
                  </button>
                )}
                {activeRunDetails.status === 'RUNNING' && (
                  <button
                    onClick={() => handleCompleteRun(activeRunDetails)}
                    className="btn btn-primary btn-sm"
                    style={{ backgroundColor: 'var(--status-completed)', borderColor: 'var(--status-completed)' }}
                  >
                    <Check size={13} />
                    Complete Run
                  </button>
                )}
              </div>
            </div>

            {/* Metrics Section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Evaluation Metrics ({runMetrics.length})
                </h4>
                <button
                onClick={guardAction(() => {setMetricForm({ name: '', value: '' });setIsAddMetricModalOpen(true);}, 'Please log in to add metrics.')} className="btn btn-secondary btn-sm">
                  <Plus size={13} />
                  Add Metric
                </button>
              </div>

              {runMetrics.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', borderRadius: '8px', border: '1px dashed var(--border-subtle)', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                  No metrics recorded for this run.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px' }}>
                  {runMetrics.map((m) => (
                    <div
                      key={m.id}
                      style={{
                        padding: '12px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-subtle)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        flexDirection: 'column',
                        justifyContent: 'space-between',
                        position: 'relative',
                      }}
                    >
                      <button
                        onClick={() => confirmDelete('metric', m.id, m.name)}
                        className="btn-icon"
                        style={{ position: 'absolute', top: '4px', right: '4px', padding: '2px', color: 'var(--accent-coral)' }}
                        title="Delete Metric"
                      >
                        <Trash2 size={11} />
                      </button>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', textTransform: 'uppercase', fontWeight: 600 }}>
                        {m.name}
                      </span>
                      <span style={{ fontSize: '1.25rem', fontWeight: 700, fontFamily: 'var(--font-mono)', color: 'var(--text-main)', marginTop: '4px' }}>
                        {m.value > 1 ? m.value : `${(m.value * 100).toFixed(1)}%`}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Parameters Section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Hyperparameters ({runParameters.length})
                </h4>
                <button onClick={guardAction(() => {setParamForm({ name: '', value: '' });setIsAddParamModalOpen(true);}, 'Please log in to add parameters.')} className="btn btn-secondary btn-sm">
                  <Plus size={13} />
                  Add Parameter
                </button>
              </div>

              {runParameters.length === 0 ? (
                <div style={{ padding: '16px', textAlign: 'center', borderRadius: '8px', border: '1px dashed var(--border-subtle)', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                  No hyperparameters recorded.
                </div>
              ) : (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '8px' }}>
                  {runParameters.map((p) => (
                    <div
                      key={p.id}
                      style={{
                        padding: '10px 14px',
                        borderRadius: 'var(--radius-sm)',
                        backgroundColor: 'var(--bg-card-elevated)',
                        border: '1px solid var(--border-subtle)',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{p.name}</div>
                        <div style={{ fontSize: '0.875rem', fontFamily: 'var(--font-mono)', fontWeight: 600, color: 'var(--text-main)' }}>
                          {p.value}
                        </div>
                      </div>
                      <button
                        onClick={() => confirmDelete('parameter', p.id, p.name)}
                        className="btn-icon"
                        style={{ padding: '4px', color: 'var(--accent-coral)' }}
                        title="Delete parameter"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Model Version Section */}
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-main)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Associated Model Artifact
                </h4>
                {!runModelVersion && (
                  <button onClick={guardAction(() => {setModelVersionForm({version: '',model_name: '',file_path: ''});setIsAddModelVersionModalOpen(true);}, 'Please log in to register model versions.')} className="btn btn-secondary btn-sm">
                    <Plus size={13} />
                    Register Version
                  </button>
                )}
              </div>

              {runModelVersion ? (
                <div
                  style={{
                    padding: '14px 18px',
                    borderRadius: 'var(--radius-md)',
                    backgroundColor: 'rgba(107,75,255, 0.14)',
                    border: '1px solid #CFC6FF',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <Tag size={15} color="#CFC6FF" />
                      <span style={{ fontWeight: 700, color: 'var(--text-main)' }}>{runModelVersion.version}</span>
                      <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>({runModelVersion.model_name})</span>
                    </div>
                    {runModelVersion.file_path && (
                      <div style={{ fontSize: '0.75rem', color: 'var(--violet-ink)', fontFamily: 'var(--font-mono)', marginTop: '4px' }}>
                        {runModelVersion.file_path}
                      </div>
                    )}
                  </div>
                  <span style={{ fontSize: '0.72rem', color: 'var(--text-dim)' }}>
                    {runModelVersion.created_at ? new Date(runModelVersion.created_at).toLocaleDateString() : 'Active'}
                  </span>
                </div>
              ) : (
                <div style={{ padding: '16px', textAlign: 'center', borderRadius: '8px', border: '1px dashed var(--border-subtle)', color: 'var(--text-dim)', fontSize: '0.8rem' }}>
                  No model artifact registered for this run yet.
                </div>
              )}
            </div>
          </div>
        </Modal>
      )}

      {/* Dataset Modal */}
      <Modal
        isOpen={isDatasetModalOpen}
        onClose={() => setIsDatasetModalOpen(false)}
        title="Register Project Dataset"
        subtitle="Associate a training or evaluation corpus with this workspace"
      >
        <form onSubmit={handleCreateDataset} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Dataset Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder="e.g. iris_train_v2.csv"
              value={datasetForm.name}
              onChange={(e) => setDatasetForm({ ...datasetForm, name: e.target.value })}
              autoFocus
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Description
            </label>
            <textarea
              className="input-base"
              rows={2}
              placeholder="Preprocessed features, split ratio, source origin..."
              value={datasetForm.description}
              onChange={(e) => setDatasetForm({ ...datasetForm, description: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              File Storage Path
            </label>
            <input
              type="text"
              className="input-base"
              placeholder="e.g. s3://bucket/datasets/iris.parquet or data/train.csv"
              value={datasetForm.file_path}
              onChange={(e) => setDatasetForm({ ...datasetForm, file_path: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsDatasetModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !datasetForm.name.trim()}>
              {isSubmitting ? 'Registering...' : 'Register Dataset'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Experiment Modal */}
      <Modal
        isOpen={isExpModalOpen}
        onClose={() => setIsExpModalOpen(false)}
        title="Create New Experiment"
        subtitle="Set up an experiment pipeline inside this project"
      >
        <form onSubmit={handleCreateExperiment} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Experiment Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder="e.g. Hyperparameter Sweep: Tree Depth"
              value={expForm.name}
              onChange={(e) => setExpForm({ ...expForm, name: e.target.value })}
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
              placeholder="Hypotheses tested, model variations, target metric goals..."
              value={expForm.description}
              onChange={(e) => setExpForm({ ...expForm, description: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsExpModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !expForm.name.trim()}>
              {isSubmitting ? 'Creating...' : 'Create Experiment'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Run Modal */}
      <Modal
        isOpen={isRunModalOpen}
        onClose={() => setIsRunModalOpen(false)}
        title="Queue Model Run"
        subtitle="Initialize a new trial in an experiment pipeline"
      >
        <form onSubmit={handleCreateRun} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Target Experiment *
            </label>
            <select
              className="input-base"
              value={runForm.experimentId}
              onChange={(e) => setRunForm({ ...runForm, experimentId: e.target.value })}
            >
              {experiments.map((e) => (
                <option key={e.id} value={e.id} style={{ background: 'var(--card)', color: 'var(--text-main)' }}>
                  {e.name} (EXP #{e.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Model Architecture / Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder=""
              value={runForm.model_name}
              onChange={(e) => setRunForm({ ...runForm, model_name: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsRunModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !runForm.model_name.trim()}>
              {isSubmitting ? 'Queueing...' : 'Launch Run'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Metric Modal */}
      <Modal
        isOpen={isAddMetricModalOpen}
        onClose={() => setIsAddMetricModalOpen(false)}
        title="Record Evaluation Metric"
        subtitle={`Log numerical score to Run #${activeRunDetails?.id}`}
      >
        <form onSubmit={handleAddMetric} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Metric Key Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder=""
              value={metricForm.name}
              onChange={(e) => setMetricForm({ ...metricForm, name: e.target.value })}
              autoFocus
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Metric Float Value *
            </label>
            <input
              type="number"
              step="any"
              required
              className="input-base"
              placeholder=""
              value={metricForm.value}
              onChange={(e) => setMetricForm({ ...metricForm, value: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsAddMetricModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !metricForm.name.trim()}>
              Record Metric
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Parameter Modal */}
      <Modal
        isOpen={isAddParamModalOpen}
        onClose={() => setIsAddParamModalOpen(false)}
        title="Record Hyperparameter"
        subtitle={`Log configuration key-value to Run #${activeRunDetails?.id}`}
      >
        <form onSubmit={handleAddParameter} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Parameter Name *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder=""
              value={paramForm.name}
              onChange={(e) => setParamForm({ ...paramForm, name: e.target.value })}
              autoFocus
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Parameter Value *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder=""
              value={paramForm.value}
              onChange={(e) => setParamForm({ ...paramForm, value: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsAddParamModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !paramForm.name.trim()}>
              Record Parameter
            </button>
          </div>
        </form>
      </Modal>

      {/* Add Model Version Modal */}
      <Modal
        isOpen={isAddModelVersionModalOpen}
        onClose={() => setIsAddModelVersionModalOpen(false)}
        title="Register Model Version"
        subtitle={`Link artifact checkpoint to Run #${activeRunDetails?.id}`}
      >
        <form onSubmit={handleAddVersion} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Version Tag *
            </label>
            <input
              type="text"
              required
              className="input-base"
              placeholder=""
              value={modelVersionForm.version}
              onChange={(e) => setModelVersionForm({ ...modelVersionForm, version: e.target.value })}
              autoFocus
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Model Name
            </label>
            <input
              type="text"
              className="input-base"
              placeholder=""
              value={modelVersionForm.model_name}
              onChange={(e) => setModelVersionForm({ ...modelVersionForm, model_name: e.target.value })}
            />
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)', marginBottom: '6px' }}>
              Artifact File Path
            </label>
            <input
              type="text"
              className="input-base"
              placeholder=""
              value={modelVersionForm.file_path}
              onChange={(e) => setModelVersionForm({ ...modelVersionForm, file_path: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '12px' }}>
            <button type="button" onClick={() => setIsAddModelVersionModalOpen(false)} className="btn btn-secondary">
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSubmitting || !modelVersionForm.version.trim()}>
              Register Version
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete Confirmation */}
      <ConfirmModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={executeDelete}
        title={`Delete ${deleteTarget?.type || 'Item'}`}
        message={`Are you sure you want to permanently delete "${deleteTarget?.name}"?`}
        confirmText="Confirm Delete"
        isLoading={isSubmitting}
      />

      <style>{`
        @media (max-width: 800px) {
          .overview-split {
            grid-template-columns: 1fr !important;
          }
        }
      `}</style>
    </div>
  );
};
