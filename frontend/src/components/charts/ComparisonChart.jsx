import React, { useState } from 'react';

const RUN_COLORS = ['#4F46E5', '#2563EB', '#7C3AED', '#0284C7', '#059669', '#6366F1', '#3B82F6'];

const Box = ({ height, children }) => (
  <div style={{ padding: '40px 24px', height, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)' }}>
    {children}
  </div>
);

export const ComparisonChart = ({ runs = [], height = 320 }) => {
  const [hoveredRunId, setHoveredRunId] = useState(null);
  const [tip, setTip] = useState(null);

  if (!runs || runs.length === 0) {
    return (
      <Box height={height}>
        <span style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: 4 }}>No runs selected</span>
        <span>Select at least one run above to compare metrics.</span>
      </Box>
    );
  }

  const metricKeys = Array.from(new Set(runs.flatMap((r) => Object.keys(r.metrics || {}))));
  if (metricKeys.length === 0) {
    return <Box height={height}>The selected runs have no recorded metrics to compare.</Box>;
  }

  const pad = { top: 32, right: 28, bottom: 44, left: 52 };
  const width = 800;
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  let maxVal = 1;
  metricKeys.forEach((k) => runs.forEach((r) => {
    const v = Number(r.metrics?.[k]) || 0;
    if (v > maxVal) maxVal = v;
  }));
  const yMax = maxVal <= 1 ? 1.05 : maxVal * 1.12;

  const groupW = cw / metricKeys.length;
  const barW = Math.min(36, Math.max(16, (groupW * 0.72) / runs.length));
  const showLabels = barW >= 42;

  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)', padding: '22px 26px', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 14, marginBottom: 20 }}>
        <div>
          <h4 style={{ fontSize: '1rem', fontWeight: 600, letterSpacing: '-0.02em' }}>Metrics by run</h4>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
            {runs.length} runs across {metricKeys.length} metrics
          </span>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 12px' }}>
          {runs.map((r, i) => {
            const id = r.id || r.run_id;
            const on = hoveredRunId === id;
            return (
              <div key={id || i} onMouseEnter={() => setHoveredRunId(id)} onMouseLeave={() => setHoveredRunId(null)}
                style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.76rem', padding: '3px 7px', borderRadius: 3, cursor: 'pointer', background: on ? 'var(--bg-subtle)' : 'transparent' }}>
                <span style={{ width: 9, height: 9, borderRadius: 2, background: RUN_COLORS[i % RUN_COLORS.length] }} />
                <span style={{ fontWeight: 600 }}>#{id}</span>
                <span style={{ color: 'var(--text-muted)' }}>({r.model_name || 'Model'})</span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%', height }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%', overflow: 'visible' }}
          onMouseLeave={() => { setHoveredRunId(null); setTip(null); }}>
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = pad.top + ch - ratio * ch;
            return (
              <g key={i}>
                <line x1={pad.left} y1={y} x2={width - pad.right} y2={y} stroke="#CBC7BB" strokeDasharray="3 3" />
                <text x={pad.left - 10} y={y + 3.5} textAnchor="end" fontSize="10" fill="var(--text-muted)">
                  {yMax <= 1.05 ? `${Math.round(ratio * 100)}%` : (ratio * yMax).toFixed(1)}
                </text>
              </g>
            );
          })}

          {metricKeys.map((key, gi) => {
            const cx = pad.left + gi * groupW + groupW / 2;
            const startX = cx - (runs.length * barW) / 2;
            return (
              <g key={key}>
                <text x={cx} y={pad.top + ch + 24} textAnchor="middle" fontSize="11" fontWeight="600" fill="var(--text-main)">
                  {key.replace(/_/g, ' ')}
                </text>
                {runs.map((r, ri) => {
                  const id = r.id || r.run_id;
                  const val = Number(r.metrics?.[key]) || 0;
                  const bh = Math.max(3, (val / yMax) * ch);
                  const bx = startX + ri * barW;
                  const by = pad.top + ch - bh;
                  const color = RUN_COLORS[ri % RUN_COLORS.length];
                  const hovered = hoveredRunId === id;
                  const dim = hoveredRunId !== null && !hovered;
                  const text = val <= 1 ? `${(val * 100).toFixed(1)}%` : val.toFixed(3);
                  return (
                    <g key={id || ri} opacity={dim ? 0.35 : 1} style={{ cursor: 'pointer' }}
                      onMouseEnter={() => { setHoveredRunId(id); setTip({ x: bx + barW / 2, y: by, id, model: r.model_name, key, text, color }); }}>
                      <rect x={bx - 2} y={pad.top} width={barW + 4} height={ch} fill="transparent" />
                      <rect x={bx + 2} y={by} width={barW - 4} height={bh} rx="2" fill={color}
                        stroke={hovered ? 'var(--text-main)' : 'none'} strokeWidth={hovered ? 1.5 : 0} />
                      {showLabels && bh > 18 && (
                        <text x={bx + barW / 2} y={by - 6} textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--text-muted)">{text}</text>
                      )}
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>

        {tip && (
          <div style={{ position: 'absolute', top: `${Math.max(6, (tip.y / height) * 100 - 18)}%`, left: `${(tip.x / width) * 100}%`, transform: 'translate(-50%, -100%)', pointerEvents: 'none', background: 'var(--card)', border: `1px solid ${tip.color}`, borderRadius: 4, padding: '7px 12px', boxShadow: 'var(--modal-shadow)', zIndex: 20, minWidth: 130, fontSize: '0.76rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
              <span style={{ width: 8, height: 8, borderRadius: 2, background: tip.color }} />
              <span style={{ fontWeight: 700 }}>Run #{tip.id}</span>
              <span style={{ color: 'var(--text-muted)', fontSize: '0.7rem' }}>({tip.model})</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10 }}>
              <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>{tip.key.replace(/_/g, ' ')}:</span>
              <span style={{ fontWeight: 700 }}>{tip.text}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
