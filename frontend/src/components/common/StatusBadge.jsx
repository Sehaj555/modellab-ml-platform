import React from 'react';

export const StatusBadge = ({ status = 'PENDING', size = 'md' }) => {
  const key = String(status).toLowerCase();
  const cls = ['completed', 'running', 'pending', 'failed'].includes(key) ? key : 'pending';
  return (
    <span className={`status-badge ${cls}`} style={size === 'sm' ? { fontSize: '0.68rem', padding: '1px 8px' } : undefined}>
      {cls === 'running' && (
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'currentColor', marginRight: 6, animation: 'pulseDot 1.4s ease-in-out infinite' }} />
      )}
      {key}
    </span>
  );
};
