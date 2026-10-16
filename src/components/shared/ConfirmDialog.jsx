import React, { useEffect } from 'react';

function ConfirmDialog({ show, title, message, confirmText, cancelText, onConfirm, onCancel, loading, confirmVariant = 'danger' }) {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    if (show) document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [show, loading, onCancel]);

  if (!show) return null;

  const confirmBg = confirmVariant === 'success' ? '#10b981' : confirmVariant === 'primary' ? '#0284c7' : '#dc2626';

  return (
    <div style={{
      position: 'fixed', inset: 0, background: 'rgba(15,23,42,0.5)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100
    }} onClick={onCancel}>
      <div style={{
        background: '#fff', padding: 24, borderRadius: 12, width: '90%', maxWidth: 420,
        boxShadow: '0 10px 40px rgba(0,0,0,0.2)'
      }} onClick={e => e.stopPropagation()}>
        <h3 style={{ margin: '0 0 8px', fontSize: '1.1rem', fontWeight: 600, color: '#000' }}>{title}</h3>
        <p style={{ margin: '0 0 20px', color: '#64748b', fontSize: '0.95rem' }}>{message}</p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
          <button onClick={onCancel} disabled={loading} style={{
            padding: '10px 16px', border: '1px solid #cbd5e1', background: '#fff',
            borderRadius: 8, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 14
          }}>{cancelText}</button>
          <button onClick={onConfirm} disabled={loading} style={{
            padding: '10px 16px', border: 'none', background: confirmBg, color: '#fff',
            borderRadius: 8, cursor: loading ? 'not-allowed' : 'pointer', fontSize: 14, fontWeight: 500
          }}>{loading ? 'Processing...' : (confirmText || 'Confirm')}</button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
