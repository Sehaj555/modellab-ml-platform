import React from 'react';
import {
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Play,
  Plus,
  Trash2,
  Database,
} from 'lucide-react';
import { StatusBadge } from '../common/StatusBadge';
import { formatMetricValue } from './RunInspectorPanel';

/**
 * Keyboard-accessible alternative navigation to the 3D Orbital Universe.
 * Preserves the exact Project -> Experiments -> Runs hierarchy backed by real records.
 */
export const AccessibleOrbitTree = ({
  project,
  experiments = [],
  primaryMetricName,
  selectedExperimentId,
  selectedRunId,
  onSelectExperiment,
  onSelectRun,
  onNewRunForExperiment,
  onDeleteExperiment,
}) => {
  return (
    <div
      role="region"
      aria-label="Accessible project experiment hierarchy"
      style={{
        height: '100%',
        overflowY: 'auto',
        padding: '22px 24px',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          paddingBottom: '12px',
          borderBottom: '1px solid var(--glass-border)',
        }}
      >
        <div>
          <div style={{ fontSize: '0.72rem', textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--violet)' }}>
            Project Hierarchy
          </div>
          <div className="font-display" style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--off-white)' }}>
            {project?.name}
          </div>
        </div>
        <span className="font-mono" style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
          {experiments.length} experiments
        </span>
      </div>

      {experiments.length === 0 ? (
        <div style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
          No experiments in this project yet. Create an experiment to start logging runs.
        </div>
      ) : (
        <ul role="tree" style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {experiments.map((exp) => {
            const isExpanded = selectedExperimentId === exp.id || experiments.length <= 3;
            const expRuns = exp.runs || [];

            return (
              <li
                key={exp.id}
                role="treeitem"
                aria-expanded={isExpanded}
                style={{
                  borderRadius: '14px',
                  border:
                    selectedExperimentId === exp.id
                      ? '1px solid rgba(167, 139, 250, 0.42)'
                      : '1px solid var(--glass-border)',
                  background: 'rgba(17, 19, 30, 0.72)',
                  overflow: 'hidden',
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '13px 16px',
                    gap: '12px',
                  }}
                >
                  <button
                    type="button"
                    onClick={() => onSelectExperiment(selectedExperimentId === exp.id ? null : exp.id)}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      background: 'none',
                      border: 'none',
                      color: 'var(--off-white)',
                      cursor: 'pointer',
                      textAlign: 'left',
                    }}
                  >
                    {isExpanded ? (
                      <ChevronDown size={15} color="var(--violet)" />
                    ) : (
                      <ChevronRight size={15} color="var(--text-muted)" />
                    )}
                    <FlaskConical size={15} color="var(--violet)" />
                    <span className="font-display" style={{ fontWeight: 600, fontSize: '0.95rem' }}>
                      {exp.name}
                    </span>
                    <span className="font-mono" style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                      ({expRuns.length} {expRuns.length === 1 ? 'run' : 'runs'})
                    </span>
                  </button>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <button
                      type="button"
                      onClick={() => onNewRunForExperiment(exp.id)}
                      className="btn btn-secondary btn-sm"
                      style={{ padding: '4px 10px', fontSize: '0.73rem' }}
                    >
                      <Plus size={12} />
                      <span>Run</span>
                    </button>
                    {onDeleteExperiment && (
                      <button
                        type="button"
                        onClick={() => onDeleteExperiment(exp)}
                        className="btn-icon"
                        style={{ width: 28, height: 28, color: 'var(--coral)' }}
                        aria-label={`Delete experiment ${exp.name}`}
                      >
                        <Trash2 size={13} />
                      </button>
                    )}
                  </div>
                </div>

                {isExpanded && (
                  <div
                    role="group"
                    style={{
                      padding: '0 16px 14px 40px',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '6px',
                    }}
                  >
                    {expRuns.length === 0 ? (
                      <div style={{ fontSize: '0.78rem', color: 'var(--text-dim)', padding: '6px 0' }}>
                        No runs yet in this experiment.
                      </div>
                    ) : (
                      expRuns.map((run) => {
                        const isSelected = selectedRunId === run.id;
                        const metricKey = primaryMetricName || Object.keys(run.metrics || {})[0];
                        const metricVal = metricKey ? run.metrics?.[metricKey] : null;

                        return (
                          <button
                            key={run.id}
                            type="button"
                            onClick={() => onSelectRun(run)}
                            style={{
                              width: '100%',
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: '12px',
                              padding: '10px 14px',
                              borderRadius: '10px',
                              cursor: 'pointer',
                              border: isSelected
                                ? '1px solid rgba(183, 255, 74, 0.45)'
                                : '1px solid rgba(245, 247, 255, 0.06)',
                              background: isSelected
                                ? 'rgba(183, 255, 74, 0.08)'
                                : 'rgba(10, 11, 18, 0.55)',
                              color: 'var(--off-white)',
                              textAlign: 'left',
                            }}
                          >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
                              <Play size={12} color={isSelected ? 'var(--lime)' : 'var(--cyan)'} />
                              <span className="font-mono" style={{ fontSize: '0.8rem', fontWeight: 600 }}>
                                Run #{run.id}
                              </span>
                              <span
                                style={{
                                  fontSize: '0.82rem',
                                  color: 'var(--text-secondary)',
                                  overflow: 'hidden',
                                  textOverflow: 'ellipsis',
                                  whiteSpace: 'nowrap',
                                }}
                              >
                                {run.model_name}
                              </span>
                              {run.dataset_version && (
                                <span
                                  className="font-mono"
                                  style={{
                                    display: 'inline-flex',
                                    alignItems: 'center',
                                    gap: 4,
                                    fontSize: '0.7rem',
                                    color: 'var(--cyan)',
                                    background: 'var(--cyan-dim)',
                                    padding: '2px 7px',
                                    borderRadius: '999px',
                                  }}
                                >
                                  <Database size={10} />v{run.dataset_version.version_number}
                                </span>
                              )}
                            </div>

                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexShrink: 0 }}>
                              {metricVal != null && (
                                <span className="font-mono" style={{ fontSize: '0.8rem', color: 'var(--lime)', fontWeight: 600 }}>
                                  {formatMetricValue(metricKey, metricVal)}
                                </span>
                              )}
                              <StatusBadge status={run.status} size="sm" />
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};
