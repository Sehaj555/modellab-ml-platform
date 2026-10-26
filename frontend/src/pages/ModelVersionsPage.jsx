import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';
import { projectsApi } from '../api/projects';
import { experimentsApi } from '../api/experiments';
import { runsApi } from '../api/runs';
import { modelVersionsApi } from '../api/modelVersions';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/common/EmptyState';
import { SkeletonCardList } from '../components/common/LoadingSkeleton';
import { Layers, Copy, Check, ArrowUpRight, FolderGit2, Box, Cpu } from 'lucide-react';
import { useDemoGuard } from '../hooks/useDemoGuard';

export const ModelVersionsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { guardAction } = useDemoGuard();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [modelVersions, setModelVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedPath, setCopiedPath] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const projList = await projectsApi.getProjects();
      setProjects(projList);

      const activeProjId = selectedProjectId || (projList.length > 0 ? projList[0].id : null);
      if (activeProjId) {
        setSelectedProjectId(activeProjId);
        const exps = await experimentsApi.getExperiments(activeProjId);
        const versionsList = [];

        await Promise.all(
          exps.map(async (exp) => {
            try {
              const runs = await runsApi.getRuns(exp.id);
              await Promise.all(
                runs.map(async (r) => {
                  try {
                    const mvs = await modelVersionsApi.getModelVersions(r.id);
                    mvs.forEach((mv) => {
                      versionsList.push({
                        ...mv,
                        runId: r.id,
                        experimentName: exp.name,
                      });
                    });
                  } catch {}
                })
              );
            } catch {}
          })
        );
        versionsList.sort((a, b) => b.id - a.id);
        setModelVersions(versionsList);
      } else {
        setModelVersions([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load model versions');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshIndex]);

  const copyPath = (path) => {
    navigator.clipboard.writeText(path);
    setCopiedPath(path);
    toast.success('Path copied');
    setTimeout(() => setCopiedPath(null), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1E1B4B', letterSpacing: '-0.02em' }}>
            Model Artifact Registry
          </h1>
          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
            Tracked weights, checkpoints, and model serializations across experiment trials
          </p>
        </div>

        {projects.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>Project:</span>
            <select
              className="input-base"
              style={{ width: 'auto', padding: '6px 12px' }}
              value={selectedProjectId}
              onChange={(e) => setSelectedProjectId(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id} style={{ background: 'var(--card)', color: 'var(--text-main)' }}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Summary KPI Strip */}
      {projects.length > 0 && (
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', border: '1px solid var(--border-card)', padding: '8px 16px', borderRadius: 10, fontSize: '0.82rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
            <Box size={16} color="#4F46E5" />
            <span>Total Artifacts: <strong>{modelVersions.length}</strong> checkpoints</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', border: '1px solid var(--border-card)', padding: '8px 16px', borderRadius: 10, fontSize: '0.82rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
            <Cpu size={16} color="#7C3AED" />
            <span>Architectures: <strong>{new Set(modelVersions.map(m => m.model_name)).size}</strong> unique</span>
          </div>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 8, background: '#FFFFFF', border: '1px solid var(--border-card)', padding: '8px 16px', borderRadius: 10, fontSize: '0.82rem', color: '#1E1B4B', boxShadow: 'var(--card-shadow)' }}>
            <FolderGit2 size={16} color="#2563EB" />
            <span>Project: <strong>{projects.find((p) => p.id === selectedProjectId)?.name || 'None'}</strong></span>
          </div>
        </div>
      )}

      {loading ? (
        <SkeletonCardList count={4} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={FolderGit2}
          title="No projects found"
          description="Create a project to start registering model versions."
          actionLabel="Create Project"
          onAction={guardAction(() => navigate('/projects?create=true'), 'Please log in to create a project.')}
        />
      ) : modelVersions.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No model versions registered in this project"
          description="Record model checkpoints and artifacts from completed runs in the workspace."
          actionLabel="Go to Workspace"
          onAction={() => navigate(`/projects/${selectedProjectId}`)}
        />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
          {modelVersions.map((mv, idx) => (
            <div
              key={mv.id}
              className="card-surface card-hover"
              style={{
                padding: '24px',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'space-between',
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: '#FFFFFF',
                borderRadius: 'var(--radius-lg)',
                border: '1px solid var(--border-card)',
                boxShadow: 'var(--card-shadow)',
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
              {/* Top Accent Stripe */}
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
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <span
                    style={{
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      padding: '3px 10px',
                      borderRadius: '9999px',
                      backgroundColor: idx === 0 ? 'rgba(79, 70, 229, 0.12)' : '#F1F5F9',
                      color: idx === 0 ? '#4338CA' : '#475569',
                      border: idx === 0 ? '1px solid rgba(79, 70, 229, 0.25)' : '1px solid #E2E8F0',
                    }}
                  >
                    {mv.version}
                    {idx === 0 && ' (Latest)'}
                  </span>

                  <span style={{ fontSize: '0.75rem', color: '#64748B', fontFamily: 'var(--font-mono)', fontWeight: 600 }}>
                    RUN #{mv.runId}
                  </span>
                </div>

                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, color: '#1E1B4B', marginBottom: '6px', letterSpacing: '-0.015em' }}>
                  {mv.model_name}
                </h3>
                <div style={{ fontSize: '0.8rem', color: '#64748B', marginBottom: '16px' }}>
                  Pipeline: <span style={{ color: '#1E1B4B', fontWeight: 600 }}>{mv.experimentName}</span>
                </div>

                {mv.file_path && (
                  <div
                    style={{
                      padding: '10px 14px',
                      borderRadius: '8px',
                      backgroundColor: '#F8FAFC',
                      border: '1px solid #E2E8F0',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                    }}
                  >
                    <code style={{ fontSize: '0.75rem', color: '#1E1B4B', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontWeight: 600 }}>
                      {mv.file_path}
                    </code>
                    <button
                      onClick={() => copyPath(mv.file_path)}
                      className="btn-icon"
                      style={{ padding: '4px', color: '#4F46E5' }}
                      title="Copy file path"
                    >
                      {copiedPath === mv.file_path ? <Check size={14} color="#10B981" /> : <Copy size={14} />}
                    </button>
                  </div>
                )}
              </div>

              <div
                style={{
                  marginTop: '20px',
                  paddingTop: '14px',
                  borderTop: '1px solid #F1F5F9',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '0.75rem',
                  color: '#64748B',
                }}
              >
                <span>{mv.created_at ? new Date(mv.created_at).toLocaleDateString() : 'Active'}</span>
                <button
                  onClick={() => navigate(`/projects/${selectedProjectId}?tab=runs&runId=${mv.runId}`)}
                  className="btn btn-ghost btn-sm"
                  style={{ padding: '4px 10px', fontSize: '0.75rem', color: '#4F46E5', fontWeight: 700, gap: '4px' }}
                >
                  Inspect Run <ArrowUpRight size={13} color="#4F46E5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
