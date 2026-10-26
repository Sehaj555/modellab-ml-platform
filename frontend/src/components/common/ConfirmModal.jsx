import React from 'react';
import { Modal } from './Modal';

export const ConfirmModal = ({
  isOpen, onClose, onConfirm, title = 'Are you sure?', message,
  confirmText = 'Confirm', cancelText = 'Cancel', isLoading = false,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="440px">
    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.55 }}>{message}</p>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 24 }}>
      <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isLoading}>{cancelText}</button>
      <button type="button" className="btn" onClick={onConfirm} disabled={isLoading}
        style={{ background: 'var(--rust)', color: '#fff', borderColor: 'var(--rust)' }}>
        {isLoading ? 'Working…' : confirmText}
      </button>
    </div>
  </Modal>
);
