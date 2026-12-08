import React, { useEffect } from 'react';
import { X } from 'lucide-react';

export const Modal = ({ isOpen, onClose, title, subtitle, children, maxWidth = '520px' }) => {
  useEffect(() => {
    if (!isOpen) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div
        className="modal-container"
        role="dialog"
        aria-modal="true"
        aria-label={title || 'Dialog'}
        style={{ maxWidth }}
      >
        {(title || onClose) && (
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'flex-start',
              gap: 16,
              padding: '22px 26px 16px',
              borderBottom: '1px solid rgba(245, 247, 255, 0.07)',
            }}
          >
            <div>
              {title && (
                <h3
                  style={{
                    fontSize: '1.15rem',
                    fontWeight: 700,
                    letterSpacing: '-0.02em',
                    color: 'var(--off-white)',
                  }}
                >
                  {title}
                </h3>
              )}
              {subtitle && (
                <p style={{ fontSize: '0.83rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                  {subtitle}
                </p>
              )}
            </div>
            {onClose && (
              <button
                type="button"
                className="btn-icon"
                onClick={onClose}
                aria-label="Close modal"
                style={{ borderRadius: '9999px' }}
              >
                <X size={15} />
              </button>
            )}
          </div>
        )}
        <div style={{ padding: '22px 26px 26px', maxHeight: '78vh', overflowY: 'auto' }}>
          {children}
        </div>
      </div>
    </div>
  );
};
