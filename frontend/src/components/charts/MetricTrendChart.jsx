import React, { useState, useId } from 'react';

export const MetricTrendChart = ({ data = [], title = 'Model performance', height = 290 }) => {
  const [hover, setHover] = useState(null);
  const chartId = useId().replace(/:/g, '');

  if (!data || data.length === 0) {
    return (
      <div style={{ padding: 32, height, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)', fontSize: '0.85rem', textAlign: 'center', background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)' }}>
        <span style={{ fontWeight: 600, color: 'var(--text-main)', marginBottom: 4 }}>No trend data yet</span>
        <span>Complete a few runs to see how your models improve.</span>
      </div>
    );
  }

  const pad = { top: 28, right: 32, bottom: 40, left: 52 };
  const width = 760;
  const cw = width - pad.left - pad.right;
  const ch = height - pad.top - pad.bottom;

  const values = data.map((d) => d.value);
  const rawMin = Math.min(...values);
  const rawMax = Math.max(...values);
  const range = rawMax - rawMin === 0 ? 0.05 : rawMax - rawMin;
  const yMin = Math.max(0, rawMin - range * 0.2);
  const yMax = rawMax + range * 0.2;
  const isPercent = rawMax <= 1.05;

  const getX = (i) => (data.length <= 1 ? pad.left + cw / 2 : pad.left + (i / (data.length - 1)) * cw);
  const getY = (v) => (yMax === yMin ? pad.top + ch / 2 : pad.top + ch - ((v - yMin) / (yMax - yMin)) * ch);

  let path = `M ${getX(0)} ${getY(data[0].value)}`;
  for (let i = 0; i < data.length - 1; i++) {
    const x0 = getX(i), y0 = getY(data[i].value), x1 = getX(i + 1), y1 = getY(data[i + 1].value);
    const cx = (x0 + x1) / 2;
    path += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  const area = `${path} L ${getX(data.length - 1)} ${pad.top + ch} L ${getX(0)} ${pad.top + ch} Z`;

  const ticks = [yMin, yMin + (yMax - yMin) * 0.333, yMin + (yMax - yMin) * 0.667, yMax];
  const fmt = (v) => {
    if (isPercent) return (yMax - yMin) < 0.1 ? `${(v * 100).toFixed(1)}%` : `${Math.round(v * 100)}%`;
    return (yMax - yMin) < 2 ? v.toFixed(2) : v.toFixed(1);
  };

  const item = hover !== null ? data[hover] : null;
  const tipLeft = (i) => Math.max(0.12, Math.min(0.88, getX(i) / width)) * 100;

  return (
    <div style={{ background: 'var(--card)', border: '1px solid var(--line)', borderRadius: 'var(--radius-md)', padding: '22px 26px', position: 'relative' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
        <div>
          <h4 style={{ fontSize: '1.05rem', fontWeight: 600, letterSpacing: '-0.02em' }}>{title}</h4>
          <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>Results across recorded runs, oldest to newest</span>
        </div>
        <span style={{ fontSize: '0.76rem', fontWeight: 600, textTransform: 'capitalize', border: '1px solid var(--line)', padding: '3px 10px', borderRadius: 999 }}>
          {data[0]?.metricName || 'Accuracy'}
        </span>
      </div>

      <div style={{ position: 'relative', width: '100%', height }}>
        <svg viewBox={`0 0 ${width} ${height}`} style={{ width: '100%', height: '100%', overflow: 'visible' }} onMouseLeave={() => setHover(null)}>
          <defs>
            <linearGradient id={`grad-${chartId}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6B4BFF" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#6B4BFF" stopOpacity="0" />
            </linearGradient>
          </defs>

          {ticks.map((t, i) => (
            <g key={i}>
              <line x1={pad.left} y1={getY(t)} x2={width - pad.right} y2={getY(t)} stroke="#CBC7BB" strokeDasharray="3 3" />
              <text x={pad.left - 10} y={getY(t) + 3.5} textAnchor="end" fontSize="10" fill="var(--text-muted)">{fmt(t)}</text>
            </g>
          ))}

          <path d={area} fill={`url(#grad-${chartId})`} />
          <path d={path} fill="none" stroke="#6B4BFF" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />

          {hover !== null && (
            <line x1={getX(hover)} y1={pad.top} x2={getX(hover)} y2={pad.top + ch} stroke="#7B8086" strokeDasharray="2 2" />
          )}

          {data.map((d, i) => {
            const x = getX(i), y = getY(d.value), on = hover === i;
            return (
              <g key={i} onMouseEnter={() => setHover(i)} style={{ cursor: 'pointer' }}>
                <circle cx={x} cy={y} r="16" fill="transparent" />
                <circle cx={x} cy={y} r={on ? 6 : 4} fill={on ? '#4F46E5' : 'var(--card)'} stroke={on ? "#4F46E5" : "#6B4BFF"} strokeWidth="2" />
                <text x={x} y={pad.top + ch + 20} textAnchor="middle" fontSize="10.5" fontWeight={on ? 700 : 500} fill={on ? 'var(--text-main)' : 'var(--text-muted)'}>
                  #{d.runId}
                </text>
              </g>
            );
          })}
        </svg>

        {item && (
          <div style={{ position: 'absolute', top: 10, left: `${tipLeft(hover)}%`, transform: 'translateX(-50%)', pointerEvents: 'none', background: 'var(--card)', border: '1px solid var(--ink)', borderRadius: 4, padding: '8px 12px', boxShadow: 'var(--modal-shadow)', zIndex: 20, minWidth: 160, fontSize: '0.76rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 3 }}>
              <span style={{ fontWeight: 700 }}>Run #{item.runId}</span>
              <span style={{ fontSize: '0.66rem', fontWeight: 600, color: item.status === 'RUNNING' ? 'var(--status-running)' : 'var(--status-completed)' }}>
                {(item.status || 'COMPLETED').toLowerCase()}
              </span>
            </div>
            <div style={{ color: 'var(--text-secondary)', marginBottom: 5 }}>{item.modelName || 'Model'}</div>
            <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: 4, borderTop: '1px solid var(--line)' }}>
              <span style={{ color: 'var(--text-muted)', textTransform: 'capitalize' }}>{item.metricName}:</span>
              <span style={{ fontWeight: 700 }}>{item.value <= 1 ? `${(item.value * 100).toFixed(1)}%` : item.value.toFixed(3)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
