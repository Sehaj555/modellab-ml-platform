import React, { useState, useId } from 'react';
import { formatMetricValue } from '../workspace/RunInspectorPanel';

const SERIES_COLORS = ['#B7FF4A', '#A78BFA', '#6EE7E0', '#FFB4A2', '#C4B5FD'];

/**
 * Refined Dark-Cosmic Multi-Series Trend Chart.
 * Accepts either:
 *  - `series`: [{ name, points: [{ runId, modelName, value, datasetLabel, status }] }]
 *  - OR legacy flat `data`: [{ runId, modelName, metricName, value, status }]
 */
export const MetricTrendChart = ({
  data = [],
  series = null,
  metricName = 'accuracy',
  title = 'Metric Across Runs',
  height = 250,
  onSelectRun,
}) => {
  const [hoverInfo, setHoverInfo] = useState(null);
  const chartId = useId().replace(/:/g, '');

  const normalizedSeries =
    series && series.length > 0
      ? series.filter((s) => s.points && s.points.length > 0)
      : data && data.length > 0
      ? [{ name: metricName, points: data }]
      : [];

  if (normalizedSeries.length === 0) {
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
          Log metrics on your runs to track performance trajectories across experiments.
        </span>
      </div>
    );
  }

  const allPoints = normalizedSeries.flatMap((s) => s.points);
  const maxLen = Math.max(...normalizedSeries.map((s) => s.points.length), 1);

  const values = allPoints.map((p) => Number(p.value));
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const span = rawMax - rawMin === 0 ? Math.max(0.05, Math.abs(rawMax) * 0.1) : rawMax - rawMin;
  const yMin = Math.max(0, rawMin - span * 0.18);
  const yMax = rawMax + span * 0.18;

  const pad = { top: 20, right: 20, bottom: 32, left: 48 };
  const width = 560;
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  const getX = (idx, len) =>
    len <= 1 ? pad.left + cw / 2 : pad.left + (idx / (len - 1)) * cw;
  const getY = (val) =>
    yMax === yMin ? pad.top + ch / 2 : pad.top + ch - ((val - yMin) / (yMax - yMin)) * ch;

  const ticks = [0, 0.333, 0.667, 1].map((r) => yMin + r * (yMax - yMin));
  const isRate =
    rawMax <= 1.05 &&
    (metricName.toLowerCase().includes('acc') ||
      metricName.toLowerCase().includes('f1') ||
      metricName.toLowerCase().includes('auc') ||
      metricName.toLowerCase().includes('precision') ||
      metricName.toLowerCase().includes('recall'));

  const fmtTick = (v) => (isRate ? `${(v * 100).toFixed(0)}%` : v.toFixed(2));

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
            Chronological runs · {allPoints.length} data points
          </span>
        </div>

        {/* Series Legend */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 12px' }}>
          {normalizedSeries.map((s, idx) => (
            <span
              key={s.name}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                fontSize: '0.72rem',
                color: 'var(--text-secondary)',
              }}
            >
              <span
                style={{
                  width: 8,
                  height: 8,
                  borderRadius: '50%',
                  background: SERIES_COLORS[idx % SERIES_COLORS.length],
                  boxShadow: `0 0 8px ${SERIES_COLORS[idx % SERIES_COLORS.length]}`,
                }}
              />
              <span>{s.name}</span>
            </span>
          ))}
        </div>
      </div>

      <div style={{ position: 'relative', width: '100%', height }}>
        <svg
          viewBox={`0 0 ${width} ${height}`}
          style={{ width: '100%', height: '100%', overflow: 'visible' }}
          onMouseLeave={() => setHoverInfo(null)}
        >
          <defs>
            {normalizedSeries.map((_, idx) => {
              const color = SERIES_COLORS[idx % SERIES_COLORS.length];
              return (
                <linearGradient key={idx} id={`area-${chartId}-${idx}`} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={color} stopOpacity="0.22" />
                  <stop offset="100%" stopColor={color} stopOpacity="0" />
                </linearGradient>
              );
            })}
          </defs>

          {/* Horizontal Gridlines */}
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
                {fmtTick(t)}
              </text>
            </g>
          ))}

          {/* Series Paths & Points */}
          {normalizedSeries.map((s, sIdx) => {
            const color = SERIES_COLORS[sIdx % SERIES_COLORS.length];
            const pts = s.points;
            let path = `M ${getX(0, maxLen)} ${getY(Number(pts[0].value))}`;
            for (let i = 0; i < pts.length - 1; i++) {
              const x0 = getX(i, maxLen);
              const y0 = getY(Number(pts[i].value));
              const x1 = getX(i + 1, maxLen);
              const y1 = getY(Number(pts[i + 1].value));
              const cx = (x0 + x1) / 2;
              path += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
            }

            const areaPath =
              normalizedSeries.length === 1 && pts.length > 1
                ? `${path} L ${getX(pts.length - 1, maxLen)} ${pad.top + ch} L ${getX(0, maxLen)} ${pad.top + ch} Z`
                : null;

            return (
              <g key={s.name}>
                {areaPath && <path d={areaPath} fill={`url(#area-${chartId}-${sIdx})`} />}
                {pts.length > 1 && (
                  <path
                    d={path}
                    fill="none"
                    stroke={color}
                    strokeWidth="2.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {pts.map((pt, pIdx) => {
                  const x = getX(pIdx, maxLen);
                  const y = getY(Number(pt.value));
                  const isHovered =
                    hoverInfo?.seriesName === s.name && hoverInfo?.runId === pt.runId;
                  return (
                    <g
                      key={pt.runId}
                      style={{ cursor: onSelectRun ? 'pointer' : 'default' }}
                      onMouseEnter={() =>
                        setHoverInfo({
                          ...pt,
                          seriesName: s.name,
                          color,
                          xPct: Math.max(14, Math.min(86, (x / width) * 100)),
                        })
                      }
                      onClick={() => onSelectRun?.(pt.run)}
                    >
                      <circle cx={x} cy={y} r="13" fill="transparent" />
                      <circle
                        cx={x}
                        cy={y}
                        r={isHovered ? 6 : 3.8}
                        fill={isHovered ? color : '#11131E'}
                        stroke={color}
                        strokeWidth="2.2"
                      />
                    </g>
                  );
                })}
              </g>
            );
          })}

          {/* Bottom Axis Label */}
          <text
            x={pad.left + cw / 2}
            y={height - 4}
            textAnchor="middle"
            fontSize="10"
            fill="#707896"
          >
            Run Sequence
          </text>
        </svg>

        {hoverInfo && (
          <div
            className="cosmic-glass"
            style={{
              position: 'absolute',
              top: 6,
              left: `${hoverInfo.xPct}%`,
              transform: 'translateX(-50%)',
              pointerEvents: 'none',
              padding: '9px 13px',
              borderColor: `${hoverInfo.color}66`,
              boxShadow: '0 14px 32px rgba(0, 0, 0, 0.72)',
              zIndex: 20,
              minWidth: 165,
              fontSize: '0.75rem',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
              <span className="font-mono" style={{ fontWeight: 700, color: 'var(--off-white)' }}>
                Run #{hoverInfo.runId}
              </span>
              <span style={{ color: hoverInfo.color, fontWeight: 600, fontSize: '0.7rem' }}>
                {hoverInfo.seriesName}
              </span>
            </div>
            <div style={{ color: 'var(--text-secondary)', marginTop: 2 }}>{hoverInfo.modelName}</div>
            {hoverInfo.datasetLabel && (
              <div className="font-mono" style={{ color: 'var(--cyan)', fontSize: '0.68rem', marginTop: 2 }}>
                {hoverInfo.datasetLabel}
              </div>
            )}
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                marginTop: 6,
                paddingTop: 6,
                borderTop: '1px solid var(--glass-border)',
              }}
            >
              <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>
                {metricName.replace(/_/g, ' ')}
              </span>
              <span className="font-mono" style={{ fontWeight: 700, color: hoverInfo.color }}>
                {formatMetricValue(metricName, hoverInfo.value)}
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
