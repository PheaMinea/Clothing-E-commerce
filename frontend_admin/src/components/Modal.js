import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { XMarkIcon } from '@heroicons/react/24/outline';

const Modal = ({ title, onClose, children, dirty = false, busy = false, size = 'medium' }) => {
  const dialogRef = useRef(null);
  const closeRef = useRef(onClose);
  const dirtyRef = useRef(dirty);
  const busyRef = useRef(busy);
  closeRef.current = onClose;
  dirtyRef.current = dirty;
  busyRef.current = busy;

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialogRef.current?.querySelector('input, select, textarea, button')?.focus();
    const handleKeyDown = (event) => {
      if (event.key !== 'Escape' || busyRef.current) return;
      if (dirtyRef.current && !window.confirm('Discard your unsaved changes?')) return;
      closeRef.current();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const requestClose = () => {
    if (busy || (dirty && !window.confirm('Discard your unsaved changes?'))) return;
    onClose();
  };

  return createPortal(
    <div className="admin-modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) requestClose(); }}>
      <section ref={dialogRef} className={`admin-modal admin-modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <header className="admin-modal-header"><div><h2>{title}</h2></div><button type="button" className="admin-modal-close" onClick={requestClose} disabled={busy} aria-label="Close dialog"><XMarkIcon /></button></header>
        <div className="admin-modal-content">{children}</div>
      </section>
    </div>,
    document.body,
  );
};

export default Modal;
