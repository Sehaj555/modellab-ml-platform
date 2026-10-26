import React from 'react';

export const EmptyState = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div style={{ border: '1px dashed var(--line)', borderRadius: 'var(--radius-md)', padding: '56px 24px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
    {Icon && <Icon size={26} color="var(--violet)" strokeWidth={1.6} />}
    <h3 style={{ fontSize: '1.1rem', fontWeight: 600, letterSpacing: '-0.02em', marginTop: 6 }}>{title}</h3>
    {description && <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', maxWidth: 420 }}>{description}</p>}
    {actionLabel && onAction && (
      <button type="button" className="btn btn-primary" style={{ marginTop: 14 }} onClick={onAction}>{actionLabel}</button>
    )}
  </div>
);
