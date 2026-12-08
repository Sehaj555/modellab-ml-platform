import React, { useEffect, useState, useCallback } from 'react';
import { Link, useSearchParams, useOutletContext } from 'react-router-dom';
import {
  Sparkles,
  RefreshCw,
  AlertTriangle,
  CheckCircle2,
  Database,
  Sliders,
  ArrowUpRight,
  Compass,
  Info,
  Orbit,
  History,
  Trash2,
} from 'lucide-react';
import { projectsApi } from '../api/projects';
import { intelligenceApi } from '../api/intelligence';
import { useToast } from '../context/ToastContext';
import { useMilo } from '../context/MiloContext';
import { EmptyState } from '../components/common/EmptyState';
import { formatMetricValue } from '../components/workspace/RunInspectorPanel';

export const IntelligencePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useToast();
  const { setMiloContext, openMilo } = useMilo();
  const { refreshIndex } = useOutletContext() || {};

  const [projects, setProjects] = useState([]);
  const [selectedProjectId, setSelectedProjectId] = useState(
    () => searchParams.get('projectId') || ''
  );
  const [runAId, setRunAId] = useState('');
  const [runBId, setRunBId] = useState('');
  const [reportData, setReportData] = useState(null);
  const [historyItems, setHistoryItems] = useState([]);
  const [loadingProjects, setLoadingProjects] = useState(true);
  const [investigating, setInvestigating] = useState(false);

  const loadHistory = useCallback(async (projId) => {
    if (!projId) return;
    try {
      const h = await intelligenceApi.getHistory(projId, 10);
      setHistoryItems(h.history || []);
    } catch {
      setHistoryItems([]);
    }
  }, []);

  const runInvestigation = useCallback(
    async (projId, opts = {}) => {
      if (!projId) return;
      try {
        setInvestigating(true);
        const res = await intelligenceApi.investigateProject(projId, {
          run_a_id: opts.runA || null,
          run_b_id: opts.runB || null,
          use_llm: true,
          save_report: opts.saveReport ?? false,
        });
        setReportData(res);
        await loadHistory(projId);
      } catch (err) {
        toast.error(err.message || 'Investigation failed.');
      } finally {
        setInvestigating(false);
      }
    },
    [toast, loadHistory]
  );

  useEffect(() => {
    let mounted = true;
    setLoadingProjects(true);
    projectsApi
      .getProjects()
      .then((list) => {
        if (!mounted) return;
        setProjects(list);
        const target =
          selectedProjectId && list.some((p) => String(p.id) === String(selectedProjectId))
            ? String(selectedProjectId)
            : list[0]
            ? String(list[0].id)
            : '';
        setSelectedProjectId(target);
        if (target) {
          const proj = list.find((p) => String(p.id) === target);
          setMiloContext({
            contextType: 'project',
            contextId: Number(target),
            label: proj?.name || `Project #${target}`,
          });
          runInvestigation(target);
        }
      })
      .catch((err) => toast.error(err.message || 'Could not load projects'))
      .finally(() => mounted && setLoadingProjects(false));
    return () => {
      mounted = false;
    };
  }, [refreshIndex]);

  const handleProjectChange = (pid) => {
    setSelectedProjectId(pid);
    setRunAId('');
    setRunBId('');
    setSearchParams({ projectId: pid }, { replace: true });
    const proj = projects.find((p) => String(p.id) === String(pid));
    setMiloContext({
      contextType: 'project',
      contextId: Number(pid),
      label: proj?.name || `Project #${pid}`,
    });
    runInvestigation(pid);
  };

  const handleTargetedInvestigate = (e) => {
    e.preventDefault();
    if (runAId && runBId && runAId === runBId) {
      toast.error('Select two different runs to compare.');
      return;
    }
    runInvestigation(selectedProjectId, { runA: runAId, runB: runBId, saveReport: true });
  };

  const reports = reportData?.reports || [];
  const runsIndex = reportData?.runs_index || [];

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
      {/* Header */}
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: '18px',
        }}
      >
        <div>
          <span className="cosmic-pill">EXPERIMENT INTELLIGENCE ENGINE</span>
          <h1 className="font-display" style={{ fontSize: 'clamp(1.75rem, 3vw, 2.3rem)', marginTop: 12 }}>
            Why did results change?
          </h1>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: 6, maxWidth: 640 }}>
            Structured investigation reports correlating dataset version shifts, missing values,
            hyperparameter diffs, and model performance—strictly grounded in recorded evidence.
          </p>
        </div>

        {projects.length > 0 && (
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <select
              aria-label="Select project to investigate"
              className="input-base"
              style={{ width: 'auto', minWidth: 210, borderRadius: '9999px', padding: '9px 16px' }}
              value={selectedProjectId}
              onChange={(e) => handleProjectChange(e.target.value)}
            >
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </header>

      {loadingProjects ? (
        <div className="skeleton" style={{ height: 220, borderRadius: 20 }} />
      ) : projects.length === 0 ? (
        <EmptyState
          icon={Orbit}
          title="No projects to investigate yet"
          description="Create a project and log runs with metrics, parameters, or dataset versions to activate Experiment Intelligence."
        />
      ) : (
        <>
          {/* Investigation Controls Bar */}
          <form
            onSubmit={handleTargetedInvestigate}
            className="cosmic-panel"
            style={{
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              flexWrap: 'wrap',
              gap: '14px',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-secondary)' }}>
                Scope:
              </span>
              <select
                aria-label="Baseline run"
                className="input-base font-mono"
                style={{ width: 'auto', minWidth: 185, padding: '7px 12px', fontSize: '0.8rem' }}
                value={runAId}
                onChange={(e) => setRunAId(e.target.value)}
              >
                <option value="">Auto-scan full project</option>
                {runsIndex.map((r) => (
                  <option key={r.id} value={r.id}>
                    Run #{r.id} · {r.model_name}
                  </option>
                ))}
              </select>

              {runAId && (
                <>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>vs</span>
                  <select
                    aria-label="Comparison run"
                    className="input-base font-mono"
                    style={{ width: 'auto', minWidth: 185, padding: '7px 12px', fontSize: '0.8rem' }}
                    value={runBId}
                    onChange={(e) => setRunBId(e.target.value)}
                  >
                    <option value="">Select second run…</option>
                    {runsIndex
                      .filter((r) => String(r.id) !== String(runAId))
                      .map((r) => (
                        <option key={r.id} value={r.id}>
                          Run #{r.id} · {r.model_name}
                        </option>
                      ))}
                  </select>
                </>
              )}
            </div>

            <button
              type="submit"
              className="btn btn-primary btn-sm"
              disabled={investigating || (Boolean(runAId) && !runBId)}
            >
              {investigating ? (
                <>
                  <RefreshCw size={14} style={{ animation: 'spin 0.8s linear infinite' }} />
                  <span>Investigating…</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>Run Investigation</span>
                </>
              )}
            </button>
          </form>

          {/* Quiet Evidence Counters */}
          {reportData && (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
              <div className="cosmic-panel" style={{ padding: '18px 20px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Investigation Findings</div>
                <div className="font-display font-mono" style={{ fontSize: '1.75rem', color: 'var(--off-white)', marginTop: 4 }}>
                  {reportData.summary?.reports_count ?? 0}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  across {reportData.total_runs_analyzed} recorded runs
                </div>
              </div>

              <div className="cosmic-panel" style={{ padding: '18px 20px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Dataset Shifts Coinciding</div>
                <div className="font-display font-mono" style={{ fontSize: '1.75rem', color: 'var(--cyan)', marginTop: 4 }}>
                  {reportData.summary?.dataset_shifts_detected ?? 0}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  verified via CSV profiling
                </div>
              </div>

              <div className="cosmic-panel" style={{ padding: '18px 20px' }}>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Parameter Diffs Coinciding</div>
                <div className="font-display font-mono" style={{ fontSize: '1.75rem', color: 'var(--lavender)', marginTop: 4 }}>
                  {reportData.summary?.parameter_changes_detected ?? 0}
                </div>
                <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)', marginTop: 2 }}>
                  hyperparameter &amp; preprocessing edits
                </div>
              </div>
            </div>
          )}

          {/* Structured Investigation Reports */}
          {investigating ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div className="skeleton" style={{ height: 260, borderRadius: 20 }} />
              <div className="skeleton" style={{ height: 220, borderRadius: 20 }} />
            </div>
          ) : reports.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title="Not enough comparable runs yet"
              description="Log at least two runs with metrics in this project (and link dataset versions or parameters) to generate structured investigation reports."
              actionLabel="Open Project Universe"
              onAction={() => {
                if (selectedProjectId) window.location.href = `/projects/${selectedProjectId}`;
              }}
            />
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
              {reports.map((rep) => {
                const isWarning = rep.severity === 'warning';
                const isPositive = rep.severity === 'positive';
                const accent = isWarning ? 'var(--peach)' : isPositive ? 'var(--lime)' : 'var(--violet)';

                return (
                  <article
                    key={rep.id}
                    className="cosmic-panel"
                    style={{
                      padding: '28px',
                      borderColor: isWarning
                        ? 'rgba(255, 180, 162, 0.32)'
                        : isPositive
                        ? 'rgba(183, 255, 74, 0.28)'
                        : 'var(--glass-border)',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '22px',
                    }}
                  >
                    {/* Report Title + Milo Trigger */}
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14 }}>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                          {isWarning ? (
                            <AlertTriangle size={15} color="var(--peach)" />
                          ) : (
                            <Sparkles size={15} color={accent} />
                          )}
                          <span className="font-mono" style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: accent }}>
                            {rep.category}
                          </span>
                        </div>
                        <h2 className="font-display" style={{ fontSize: '1.3rem', color: 'var(--off-white)' }}>
                          {rep.title}
                        </h2>
                      </div>

                      <button
                        type="button"
                        className="btn btn-violet btn-sm"
                        onClick={() =>
                          openMilo({
                            mode: 'investigate',
                            context: {
                              contextType: 'project',
                              contextId: Number(selectedProjectId),
                              label: reportData.project_name,
                            },
                            prompt: `Walk me through "${rep.title}": ${rep.what_changed}. What should I test first?`,
                          })
                        }
                      >
                        <Sparkles size={13} />
                        <span>Discuss with Milo</span>
                      </button>
                    </div>

                    {/* 1. What Changed & 2. Affected Runs */}
                    <div
                      style={{
                        padding: '16px 18px',
                        borderRadius: '14px',
                        background: 'rgba(10, 11, 18, 0.62)',
                        border: '1px solid var(--glass-border)',
                        display: 'flex',
                        flexDirection: 'column',
                        gap: 12,
                      }}
                    >
                      <div>
                        <div style={{ fontSize: '0.72rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)' }}>
                          What Changed
                        </div>
                        <div style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--off-white)', marginTop: 4 }}>
                          {rep.what_changed}
                        </div>
                      </div>

                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
                        {(rep.affected_runs || []).map((r) => (
                          <Link
                            key={r.id}
                            to={`/projects/${selectedProjectId}?runId=${r.id}`}
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 8,
                              padding: '7px 12px',
                              borderRadius: '10px',
                              background: 'rgba(26, 29, 43, 0.85)',
                              border: '1px solid var(--glass-border)',
                              textDecoration: 'none',
                              fontSize: '0.78rem',
                              color: 'var(--off-white)',
                            }}
                          >
                            <span className="font-mono" style={{ color: 'var(--lime)', fontWeight: 700 }}>
                              Run #{r.id}
                            </span>
                            <span style={{ color: 'var(--text-secondary)' }}>{r.model_name}</span>
                            {r.metric_value != null && (
                              <span className="font-mono" style={{ color: 'var(--cyan)', fontWeight: 600 }}>
                                {formatMetricValue(rep.metric_name, r.metric_value)}
                              </span>
                            )}
                            {r.dataset_label && (
                              <span className="font-mono" style={{ fontSize: '0.7rem', color: 'var(--lavender)' }}>
                                ({r.dataset_label})
                              </span>
                            )}
                            <ArrowUpRight size={12} color="var(--text-muted)" />
                          </Link>
                        ))}
                      </div>
                    </div>

                    {/* 3. Supporting Evidence + 4. Possible Explanations + 5. Next Steps */}
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
                        gap: '22px',
                      }}
                    >
                      {/* Supporting Evidence */}
                      <div>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.86rem', color: 'var(--cyan)', marginBottom: 10 }}>
                          <Database size={14} />
                          <span>Supporting Evidence</span>
                        </h3>
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {(rep.evidence || []).map((ev, i) => (
                            <li key={i} style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.58, paddingLeft: 12, borderLeft: '2px solid rgba(110, 231, 224, 0.35)' }}>
                              {ev}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Possible Explanations */}
                      <div>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.86rem', color: 'var(--lavender)', marginBottom: 10 }}>
                          <Sliders size={14} />
                          <span>What Could Explain It</span>
                        </h3>
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {(rep.possible_explanations || []).map((exp, i) => (
                            <li key={i} style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.58, paddingLeft: 12, borderLeft: '2px solid rgba(167, 139, 250, 0.35)' }}>
                              {exp}
                            </li>
                          ))}
                        </ul>
                      </div>

                      {/* Recommended Next Steps */}
                      <div>
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.86rem', color: 'var(--lime)', marginBottom: 10 }}>
                          <Compass size={14} />
                          <span>What to Investigate Next</span>
                        </h3>
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 8 }}>
                          {(rep.next_steps || []).map((step, i) => (
                            <li key={i} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, fontSize: '0.83rem', color: 'var(--text-secondary)', lineHeight: 1.58 }}>
                              <CheckCircle2 size={14} color="var(--lime)" style={{ flexShrink: 0, marginTop: 3 }} />
                              <span>{step}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    {/* Question 6: What Remains Unknown */}
                    {Array.isArray(rep.what_remains_unknown) && rep.what_remains_unknown.length > 0 && (
                      <div
                        style={{
                          padding: '14px 16px',
                          borderRadius: '14px',
                          background: 'rgba(10, 11, 18, 0.56)',
                          border: '1px solid rgba(167, 139, 250, 0.2)',
                        }}
                      >
                        <h3 style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: '0.84rem', color: 'var(--peach)', marginBottom: 8 }}>
                          <Info size={14} />
                          <span>What Remains Unknown</span>
                        </h3>
                        <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6, margin: 0, padding: 0 }}>
                          {rep.what_remains_unknown.map((unk, i) => (
                            <li key={i} style={{ fontSize: '0.8rem', color: 'var(--text-muted)', lineHeight: 1.55, paddingLeft: 12, borderLeft: '2px solid rgba(255, 180, 162, 0.35)' }}>
                              {unk}
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {/* Non-Causation Epistemic Guardrail Note */}
                    <div
                      style={{
                        paddingTop: 12,
                        borderTop: '1px solid var(--glass-border)',
                        display: 'flex',
                        alignItems: 'center',
                        gap: 8,
                        fontSize: '0.75rem',
                        color: 'var(--text-muted)',
                      }}
                    >
                      <Info size={13} color="var(--violet)" style={{ flexShrink: 0 }} />
                      <span>{rep.epistemic_note}</span>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {/* Persisted Investigation History */}
          {historyItems.length > 0 && (
            <section className="cosmic-panel" style={{ padding: '22px 24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
                <History size={16} color="var(--violet)" />
                <h2 className="font-display" style={{ fontSize: '1.04rem', color: 'var(--off-white)' }}>
                  Saved Investigation History ({historyItems.length})
                </h2>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {historyItems.map((item) => (
                  <div
                    key={item.saved_id}
                    style={{
                      padding: '12px 14px',
                      borderRadius: '12px',
                      background: 'rgba(10, 11, 18, 0.56)',
                      border: '1px solid var(--glass-border)',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 12,
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ minWidth: 0 }}>
                      <div style={{ fontSize: '0.86rem', fontWeight: 600, color: 'var(--off-white)' }}>
                        {item.title}
                      </div>
                      <div className="font-mono" style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: 2 }}>
                        {item.category} · {item.created_at ? new Date(item.created_at).toLocaleString() : ''}
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        onClick={() => {
                          if (item.report) {
                            setReportData((prev) => ({
                              ...(prev || {}),
                              reports: [item.report],
                            }));
                            window.scrollTo({ top: 0, behavior: 'smooth' });
                          }
                        }}
                      >
                        View
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        style={{ color: 'var(--coral)', width: 30, height: 30 }}
                        aria-label="Delete saved report"
                        onClick={async () => {
                          await intelligenceApi.deleteReport(item.saved_id);
                          setHistoryItems((prev) => prev.filter((x) => x.saved_id !== item.saved_id));
                        }}
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
};
