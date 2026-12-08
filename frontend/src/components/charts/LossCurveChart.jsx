import React, { useState } from 'react';

const LOSS_COLORS = ['#6EE7E0', '#A78BFA', '#B7FF4A', '#FFB4A2'];

/**
 * Plots real logged loss metrics (loss, train_loss, val_loss) across runs per experiment.
 * Never fabricates synthetic curves when no loss metrics exist in the database.
 */
export const LossCurveChart = ({ runs = [], height = 250 }) => {
  const [hover, setHover] = useState(null);

  const lossKeys = Array.from(
    new Set(
      runs.flatMap((r) =>
        Object.keys(r.metrics || {}).filter((k) => k.toLowerCase().includes('loss'))
      )
    )
  );

  const chronologicalRuns = [...runs].sort((a, b) => a.id - b.id);
  const series = lossKeys
    .map((key) => ({
      key,
      points: chronologicalRuns
        .filter((r) => r.metrics?.[key] != null)
        .map((r) => ({
          runId: r.id,
          modelName: r.model_name,
          experimentName: r.experiment_name,
          value: Number(r.metrics[key]),
        })),
    }))
    .filter((s) => s.points.length > 0);

  if (series.length === 0) {
    return (
      <div
        className="cosmic-panel"
        style={{
          padding: '32px 24px',
          minHeight: height + 70,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          textAlign: 'center',
          gap: 6,
        }}
      >
        <div className="font-display" style={{ fontSize: '0.96rem', fontWeight: 600, color: 'var(--off-white)' }}>
          Training &amp; Validation Loss
        </div>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: 290 }}>
          No <code className="font-mono" style={{ color: 'var(--cyan)' }}>loss</code> or{' '}
          <code className="font-mono" style={{ color: 'var(--cyan)' }}>val_loss</code> metrics logged
          yet. Record loss metrics on runs to inspect convergence here.
        </span>
      </div>
    );
  }

  const allVals = series.flatMap((s) => s.points.map((p) => p.value));
  const minVal = Math.max(0, Math.min(...allVals) * 0.85);
  const maxVal = Math.max(...allVals) * 1.12 || 1;
  const maxLen = Math.max(...series.map((s) => s.points.length), 1);

  const pad = { top: 20, right: 20, bottom: 32, left: 46 };
  const width = 560;
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  const getX = (i) => (maxLen <= 1 ? pad.left + cw / 2 : pad.left + (i / (maxLen - 1)) * cw);
  const getY = (v) =>
    maxVal === minVal ? pad.top + ch / 2 : pad.top + ch - ((v - minVal) / (maxVal - minVal)) * ch;

  const ticks = [0, 0.333, 0.667, 1].map((r) => minVal + r * (maxVal - minVal));

  return (
    <div
      className="cosmic-panel"
      style={{ padding: '20px 22px', position: 'relative', display: 'flex', flexDirection: 'column', gap: '14px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h4 className="font-display" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--off-white)' }}>
            Loss Trajectory
          </h4>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            Lower is better · recorded database values
          </span>
        </div>

        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
          {series.map((s, idx) => (
            <span
              key={s.key}
              className="font-mono"
              style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: '0.72rem', color: 'var(--text-secondary)' }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: LOSS_COLORS[idx % LOSS_COLORS.length] }} />
              {s.key}
            </span>
          ))}
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%', height }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
          onMouseLeave={() => setHover(null)}
        >
          {ticks.map((t, i) => (
            <g key={i}>
              <line
                x1={pad.left}
                y1={getY(t)}
                x2={width - pad.right}
                y2={getY(t)}
                stroke="rgba(245, 247, 255, 0.08)"
                strokeDasharray="3 4"
              />
              <text
                x={pad.left - 8}
                y={getY(t) + 3.5}
                textAnchor="end"
                fontSize="10"
                fontFamily="var(--font-mono)"
                fill="#707896"
              >
                {t.toFixed(2)}
              </text>
            </g>
          ))}

          {series.map((s, sIdx) => {
            const color = LOSS_COLORS[sIdx % LOSS_COLORS.length];
            const pts = s.points;
            let d = `M ${getX(0)} ${getY(pts[0].value)}`;
            for (let i = 0; i < pts.length - 1; i++) {
              const x0 = getX(i);
              const y0 = getY(pts[i].value);
              const x1 = getX(i + 1);
              const y1 = getY(pts[i + 1].value);
              const cx = (x0 + x1) / 2;
              d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
            }

            return (
              <g key={s.key}>
                {pts.length > 1 && (
                  <path d={d} fill="none" stroke={color} strokeWidth="2.3" strokeLinecap="round" />
                )}
                {pts.map((pt, pIdx) => {
                  const x = getX(pIdx);
                  const y = getY(pt.value);
                  const on = hover?.runId === pt.runId && hover?.key === s.key;
                  return (
                    <g
                      key={pt.runId}
                      onMouseEnter={() =>
                        setHover({
                          ...pt,
                          key: s.key,
                          color,
                          xPct: Math.max(15, Math.min(85, (x / width) * 100)),
                        })
                      }
                    >
                      <circle cx={x} cy={y} r="13" fill="transparent" />
                      <circle
                        cx={x}
                        cy={y}
                        r={on ? 5.5 : 3.6}
                        fill={on ? color : '#11131E'}
                        stroke={color}
                        strokeWidth="2"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}

          <text x={pad.left + cw / 2} y={height - 4} textAnchor="middle" fontSize="10" fill="#707896">
            Run Sequence
          </text>
        </svg>

        {hover && (
          <div
            className="cosmic-glass"
            style={{
              position: 'absolute',
              top: 6,
              left: `${hover.xPct}%`,
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
              padding: '8px 12px',
              borderColor: `${hover.color}66`,
              fontSize: '0.74rem',
              zIndex: 20,
              whiteSpace: 'nowrap',
            }}
          >
            <div className="font-mono" style={{ fontWeight: 700, color: 'var(--off-white)' }}>
              Run #{hover.runId} · {hover.modelName}
            </div>
            <div style={{ color: 'var(--text-muted)', marginTop: 2 }}>
              {hover.key}:{' '}
              <strong className="font-mono" style={{ color: hover.color }}>
                {hover.value.toFixed(4)}
              </strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
