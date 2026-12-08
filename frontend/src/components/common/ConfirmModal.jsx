import React from 'react';
import { Modal } from './Modal';

export const ConfirmModal = ({
  isOpen,
  onClose,
  onConfirm,
  title = 'Are you sure?',
  message,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isLoading = false,
}) => (
  <Modal isOpen={isOpen} onClose={onClose} title={title} maxWidth="440px">
    <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
      {message}
    </p>
    <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 26 }}>
      <button type="button" className="btn btn-secondary" onClick={onClose} disabled={isLoading}>
        {cancelText}
      </button>
      <button type="button" className="btn btn-danger" onClick={onConfirm} disabled={isLoading}>
        {isLoading ? 'Working…' : confirmText}
      </button>
    </div>
  </Modal>
);
