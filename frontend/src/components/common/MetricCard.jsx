import React from 'react';
import { CountUpNumber } from './CountUpNumber';

export const MetricCard = ({ label, value, subtitle, icon: Icon, accentColor = 'var(--violet)' }) => (
  <div
    className="cosmic-panel"
    style={{
      padding: '20px 22px',
      display: 'flex',
      gap: 16,
      alignItems: 'center',
    }}
  >
    {Icon && (
      <div
        style={{
          width: 42,
          height: 42,
          borderRadius: '12px',
          background: 'rgba(26, 29, 43, 0.9)',
          border: `1px solid ${accentColor}`,
          boxShadow: `0 0 20px -10px ${accentColor}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexShrink: 0,
        }}
      >
        <Icon size={18} color={accentColor} />
      </div>
    )}
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: '0.78rem', fontWeight: 500, color: 'var(--text-muted)' }}>{label}</div>
      <div
        className="font-display"
        style={{
          fontSize: '1.75rem',
          fontWeight: 700,
          letterSpacing: '-0.03em',
          lineHeight: 1.15,
          color: 'var(--off-white)',
          marginTop: 2,
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}
      >
        {typeof value === 'number' ? <CountUpNumber value={value} /> : value}
      </div>
      {subtitle && (
        <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 3 }}>
          {subtitle}
        </div>
      )}
    </div>
  </div>
);
