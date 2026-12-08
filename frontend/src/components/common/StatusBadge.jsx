import React from 'react';

export const StatusBadge = ({ status = 'PENDING', size = 'md' }) => {
  const key = String(status || 'pending').toLowerCase();
  const cls = ['completed', 'running', 'processing', 'pending', 'failed'].includes(key)
    ? key
    : 'pending';

  return (
    <span
      className={`status-badge ${cls}`}
      style={size === 'sm' ? { fontSize: '0.68rem', padding: '2px 8px' } : undefined}
    >
      {(cls === 'running' || cls === 'processing') && (
        <span
          style={{
            width: 6,
            height: 6,
            borderRadius: '50%',
            background: 'currentColor',
            marginRight: 6,
            animation: 'pulseDot 1.4s ease-in-out infinite',
          }}
        />
      )}
      {key}
    </span>
  );
};
