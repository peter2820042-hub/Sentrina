import React, { useEffect } from 'react';

function ConfirmDialog({ show, title, message, confirmText, cancelText, onConfirm, onCancel, loading, confirmVariant = 'danger', children }) {
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === 'Escape' && !loading) onCancel();
    };
    if (show) document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [show, loading, onCancel]);

  if (!show) return null;

  const confirmBg = confirmVariant === 'success' ? '#3b82f6' : confirmVariant === 'primary' ? '#3b82f6' : '#dc2626';

  return (
    <div
      style={{
        position: 'fixed',
        inset: 0,
        background: 'rgba(15, 23, 42, 0.65)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 1100,
        padding: '16px'
      }}
      onClick={onCancel}
    >
      <div
        style={{
          background: '#ffffff',
          borderRadius: '16px',
          width: '100%',
          maxWidth: '440px',
          overflow: 'hidden',
          boxShadow: '0 20px 40px -8px rgba(11, 34, 57, 0.22), 0 10px 20px -6px rgba(11, 34, 57, 0.1)',
          border: '1px solid #e2e8f0',
          fontFamily: "'Plus Jakarta Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif"
        }}
        onClick={(e) => e.stopPropagation()}
      >
        {/* Content Section - Pure Minimalist Typography (No Icon) */}
        <div style={{ padding: '24px 26px 18px', background: '#ffffff', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <h3 style={{ margin: 0, fontSize: '1.15rem', fontWeight: 700, color: '#0B2239', letterSpacing: '-0.02em', lineHeight: 1.3 }}>
            {title}
          </h3>

          <p style={{ margin: 0, color: '#475569', fontSize: '14px', lineHeight: 1.55 }}>
            {message}
          </p>
          {children}
        </div>

        {/* Footer Actions */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: '10px',
            padding: '16px 26px 22px',
            background: '#ffffff'
          }}
        >
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            style={{
              padding: '9px 18px',
              border: '1.5px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              borderRadius: '8px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '13.5px',
              fontWeight: 600,
              fontFamily: 'inherit',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              if (!loading) {
                e.currentTarget.style.backgroundColor = '#f8fafc';
                e.currentTarget.style.borderColor = '#94a3b8';
              }
            }}
            onMouseLeave={(e) => {
              if (!loading) {
                e.currentTarget.style.backgroundColor = '#ffffff';
                e.currentTarget.style.borderColor = '#cbd5e1';
              }
            }}
          >
            {cancelText || 'Cancel'}
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={loading}
            style={{
              padding: '9px 22px',
              border: 'none',
              background: confirmBg,
              color: '#ffffff',
              borderRadius: '8px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '13.5px',
              fontWeight: 600,
              fontFamily: 'inherit',
              boxShadow: '0 2px 6px rgba(11, 34, 57, 0.15)',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => {
              if (!loading) e.currentTarget.style.filter = 'brightness(1.15)';
            }}
            onMouseLeave={(e) => {
              if (!loading) e.currentTarget.style.filter = 'none';
            }}
          >
            {loading ? 'Processing...' : (confirmText || 'Confirm')}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmDialog;
