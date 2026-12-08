import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate, useOutletContext } from 'react-router-dom';
import { Layers, Copy, Check, ArrowUpRight, Box } from 'lucide-react';
import { projectsApi } from '../api/projects';
import { useToast } from '../context/ToastContext';
import { EmptyState } from '../components/common/EmptyState';

export const ModelVersionsPage = () => {
  const navigate = useNavigate();
  const toast = useToast();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState('');
  const [modelVersions, setModelVersions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState(null);

  const loadData = useCallback(async () => {
    try {
      setLoading(true);
      const projList = await projectsApi.getProjects();
      setProjects(projList);
      const activeId = selectedProjectId || (projList[0]?.id ? String(projList[0].id) : '');
      if (activeId) {
        setSelectedProjectId(activeId);
        const ws = await projectsApi.getProjectWorkspace(activeId);
        const items = [];
        (ws.runs || []).forEach((r) => {
          (r.model_versions || []).forEach((mv) => {
            items.push({
              ...mv,
              runId: r.id,
              experimentId: r.experiment_id,
              experimentName: r.experiment_name,
            });
          });
        });
        items.sort((a, b) => b.id - a.id);
        setModelVersions(items);
      } else {
        setModelVersions([]);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to load model artifacts');
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, toast]);

  useEffect(() => {
    loadData();
  }, [loadData, refreshIndex]);

  const copyPath = (mv) => {
    if (!mv.file_path) return;
    navigator.clipboard.writeText(mv.file_path);
    setCopiedId(mv.id);
    toast.success('Artifact path copied');
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', flexWrap: 'wrap', gap: 16 }}>
        <div>
          <span className="cosmic-pill">
            <Box size={12} color="var(--cyan)" />
            <span>MODEL ARTIFACT REGISTRY</span>
          </span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.65rem, 2.8vw, 2.15rem)', color: 'var(--off-white)', marginTop: 10 }}>
            Model Versions &amp; Checkpoints
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginTop: 4 }}>
            Registered checkpoints, serialized weights, and artifact lineage across your experiment runs.
          </p>
        </div>

        {projects.length > 0 && (
          <select
            aria-label="Select project"
            className="input-base"
            style={{ width: 'auto', minWidth: 190, height: 38 }}
            value={selectedProjectId}
            onChange={(e) => setSelectedProjectId(e.target.value)}
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        )}
      </div>

      {loading ? (
        <div className="skeleton" style={{ height: 200, borderRadius: 20 }} />
      ) : modelVersions.length === 0 ? (
        <EmptyState
          icon={Layers}
          title="No model artifacts registered"
          description="Register model versions via Run Details or call run.log_model_version() in the Python SDK."
          actionLabel="Open Project Universe"
          onAction={() => navigate(selectedProjectId ? `/projects/${selectedProjectId}` : '/projects')}
        />
      ) : (
        <div className="data-table-wrapper">
          <table className="data-table">
            <thead>
              <tr>
                <th>Version</th>
                <th>Model</th>
                <th>Experiment / Run</th>
                <th>Artifact Path</th>
                <th>Created</th>
                <th style={{ textAlign: 'right' }}>Inspect</th>
              </tr>
            </thead>
            <tbody>
              {modelVersions.map((mv) => (
                <tr key={mv.id}>
                  <td className="font-mono" style={{ color: 'var(--lime)', fontWeight: 700 }}>{mv.version}</td>
                  <td style={{ fontWeight: 600 }}>{mv.model_name}</td>
                  <td style={{ color: 'var(--text-secondary)' }}>
                    {mv.experimentName} · <span className="font-mono">Run #{mv.runId}</span>
                  </td>
                  <td>
                    {mv.file_path ? (
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                        <code className="font-mono" style={{ fontSize: '0.78rem', color: 'var(--cyan)' }}>
                          {mv.file_path}
                        </code>
                        <button
                          type="button"
                          onClick={() => copyPath(mv)}
                          className="btn-icon"
                          style={{ width: 24, height: 24 }}
                          title="Copy path"
                        >
                          {copiedId === mv.id ? <Check size={11} color="var(--lime)" /> : <Copy size={11} />}
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: 'var(--text-dim)' }}>—</span>
                    )}
                  </td>
                  <td style={{ color: 'var(--text-muted)', fontSize: '0.78rem' }}>
                    {mv.created_at ? new Date(mv.created_at).toLocaleString() : '—'}
                  </td>
                  <td style={{ textAlign: 'right' }}>
                    <Link
                      to={`/projects/${selectedProjectId}/experiments/${mv.experimentId}/runs/${mv.runId}`}
                      style={{ color: 'var(--cyan)', fontSize: '0.76rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 3 }}
                    >
                      <span>Run</span>
                      <ArrowUpRight size={12} />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
