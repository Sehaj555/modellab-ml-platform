import React, { useState } from 'react';
import { formatMetricValue } from '../workspace/RunInspectorPanel';

const BAR_COLORS = ['#A78BFA', '#B7FF4A', '#6EE7E0', '#FFB4A2', '#C4B5FD'];

export const ComparisonChart = ({
  runs = [],
  groups = null, // Optional pre-aggregated experiment groups: [{ id, label, metrics: { acc: 0.92 } }]
  title = 'Experiment Comparison',
  height = 250,
}) => {
  const [hoveredId, setHoveredId] = useState(null);
  const [tip, setTip] = useState(null);

  const items =
    groups && groups.length > 0
      ? groups
      : (runs || []).map((r) => ({
          id: r.id || r.run_id,
          label: `#${r.id || r.run_id} ${r.model_name || ''}`.trim(),
          metrics: r.metrics || {},
        }));

  const metricKeys = Array.from(
    new Set(
      items.flatMap((it) =>
        Object.keys(it.metrics || {}).filter((k) => !k.toLowerCase().includes('loss'))
      )
    )
  ).slice(0, 5);

  const fallbackKeys =
    metricKeys.length > 0
      ? metricKeys
      : Array.from(new Set(items.flatMap((it) => Object.keys(it.metrics || {})))).slice(0, 5);

  if (items.length === 0 || fallbackKeys.length === 0) {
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
          {title}
        </div>
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)', maxWidth: 280 }}>
          Record comparable metrics across experiments or runs to inspect side-by-side performance.
        </span>
      </div>
    );
  }

  const pad = { top: 22, right: 18, bottom: 38, left: 46 };
  const width = 560;
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  let maxVal = 0;
  fallbackKeys.forEach((k) =>
    items.forEach((it) => {
      const v = Number(it.metrics?.[k]) || 0;
      if (v > maxVal) maxVal = v;
    })
  );
  const yMax = maxVal <= 1 ? 1.05 : maxVal * 1.15;

  const groupW = cw / fallbackKeys.length;
  const barW = Math.min(28, Math.max(10, (groupW * 0.72) / items.length));

  return (
    <div
      className="cosmic-panel"
      style={{ padding: '20px 22px', position: 'relative', display: 'flex', flexDirection: 'column', gap: '14px' }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12, flexWrap: 'wrap' }}>
        <div>
          <h4 className="font-display" style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--off-white)' }}>
            {title}
          </h4>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {items.length} {groups ? 'experiments' : 'runs'} · {fallbackKeys.length} metrics
          </span>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px 10px' }}>
          {items.map((it, idx) => {
            const color = BAR_COLORS[idx % BAR_COLORS.length];
            const active = hoveredId === it.id;
            return (
              <div
                key={it.id}
                onMouseEnter={() => setHoveredId(it.id)}
                onMouseLeave={() => setHoveredId(null)}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 5,
                  fontSize: '0.72rem',
                  color: active ? 'var(--off-white)' : 'var(--text-secondary)',
                  cursor: 'pointer',
                }}
              >
                <span style={{ width: 8, height: 8, borderRadius: 2, background: color }} />
                <span>{it.label}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%', height }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
          onMouseLeave={() => {
            setHoveredId(null);
            setTip(null);
          }}
        >
          {[0, 0.25, 0.5, 0.75, 1].map((ratio, i) => {
            const y = pad.top + ch - ratio * ch;
            return (
              <g key={i}>
                <line
                  x1={pad.left}
                  y1={y}
                  x2={width - pad.right}
                  y2={y}
                  stroke="rgba(245, 247, 255, 0.08)"
                  strokeDasharray="3 4"
                />
                <text
                  x={pad.left - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fontSize="10"
                  fontFamily="var(--font-mono)"
                  fill="#707896"
                >
                  {yMax <= 1.05 ? `${Math.round(ratio * 100)}%` : (ratio * yMax).toFixed(1)}
                </text>
              </g>
            );
          })}

          {fallbackKeys.map((key, gi) => {
            const cx = pad.left + gi * groupW + groupW / 2;
            const startX = cx - (items.length * barW) / 2;
            return (
              <g key={key}>
                <text
                  x={cx}
                  y={pad.top + ch + 22}
                  textAnchor="middle"
                  fontSize="10.5"
                  fontWeight="600"
                  fill="#A6AEC9"
                  style={{ textTransform: 'capitalize' }}
                >
                  {key.replace(/_/g, ' ')}
                </text>

                {items.map((it, ri) => {
                  const raw = it.metrics?.[key];
                  if (raw == null) return null;
                  const val = Number(raw);
                  const bh = Math.max(3, (val / yMax) * ch);
                  const bx = startX + ri * barW;
                  const by = pad.top + ch - bh;
                  const color = BAR_COLORS[ri % BAR_COLORS.length];
                  const isHovered = hoveredId === it.id;
                  const dim = hoveredId !== null && !isHovered;

                  return (
                    <g
                      key={it.id}
                      opacity={dim ? 0.3 : 1}
                      style={{ cursor: 'pointer', transition: 'opacity 140ms ease' }}
                      onMouseEnter={() => {
                        setHoveredId(it.id);
                        setTip({
                          xPct: Math.max(15, Math.min(85, ((bx + barW / 2) / width) * 100)),
                          label: it.label,
                          metric: key,
                          value: formatMetricValue(key, val),
                          color,
                        });
                      }}
                    >
                      <rect x={bx + 1.5} y={by} width={Math.max(4, barW - 3)} height={bh} rx="4" fill={color} />
                    </g>
                  );
                })}
              </g>
            );
          })}
        </svg>

        {tip && (
          <div
            className="cosmic-glass"
            style={{
              position: 'absolute',
              top: 4,
              left: `${tip.xPct}%`,
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
              padding: '8px 12px',
              borderColor: `${tip.color}66`,
              fontSize: '0.74rem',
              zIndex: 20,
              whiteSpace: 'nowrap',
            }}
          >
            <div style={{ fontWeight: 600, color: 'var(--off-white)' }}>{tip.label}</div>
            <div style={{ color: 'var(--text-muted)', marginTop: 2, textTransform: 'capitalize' }}>
              {tip.metric.replace(/_/g, ' ')}:{' '}
              <strong className="font-mono" style={{ color: tip.color }}>
                {tip.value}
              </strong>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
