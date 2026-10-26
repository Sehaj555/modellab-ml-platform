import React from 'react';
import { CountUpNumber } from './CountUpNumber';

export const MetricCard = ({ label, value, subtitle, icon: Icon, accentColor = 'var(--violet)' }) => (
  <div className="card-surface" style={{ padding: '18px 20px', display: 'flex', gap: 14, alignItems: 'center' }}>
    {Icon && (
      <div style={{ width: 38, height: 38, borderRadius: '50%', border: `1px solid ${accentColor}`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={17} color={accentColor} />
      </div>
    )}
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{label}</div>
      <div style={{ fontSize: '1.7rem', fontWeight: 600, letterSpacing: '-0.03em', lineHeight: 1.15 }}>
        {typeof value === 'number' ? <CountUpNumber value={value} /> : value}
      </div>
      {subtitle && <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>{subtitle}</div>}
    </div>
  </div>
);
