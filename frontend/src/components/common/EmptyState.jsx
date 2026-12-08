import React from 'react';

export const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div
    className="cosmic-panel"
    style={{
      borderStyle: 'dashed',
      borderColor: 'rgba(167, 139, 250, 0.22)',
      padding: '56px 28px',
      textAlign: 'center',
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      gap: 10,
    }}
  >
    {Icon && (
      <div
        style={{
          width: 54,
          height: 54,
          borderRadius: '16px',
          background: 'rgba(167, 139, 250, 0.1)',
          border: '1px solid rgba(167, 139, 250, 0.24)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 4,
          boxShadow: '0 0 28px -8px rgba(167, 139, 250, 0.45)',
        }}
      >
        <Icon size={24} color="var(--violet)" strokeWidth={1.7} />
      </div>
    )}
    <h3 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'var(--off-white)' }}>{title}</h3>
    {description && (
      <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: 440, lineHeight: 1.6 }}>
        {description}
      </p>
    )}
    {actionLabel && onAction && (
      <button type="button" className="btn btn-primary" style={{ marginTop: 14 }} onClick={onAction}>
        {actionLabel}
      </button>
    )}
  </div>
);
