import React, { useEffect, useMemo } from 'react';
import './CreateStaffModal.css';

function CreateStaffModal({ 
  show, 
  formData, 
  onInputChange, 
  onSubmit, 
  onClose, 
  loading = false, 
  onUsernameGenerated, 
  onPasswordGenerated 
}) {
  const generatedPassword = useMemo(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let pwd = '';
    for (let i = 0; i < 8; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    return pwd;
  }, [show]);

  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
      if (onPasswordGenerated && generatedPassword) {
        onPasswordGenerated(generatedPassword);
      }
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [show, generatedPassword, onPasswordGenerated]);

  if (!show) return null;

  return (
    <div className="as-modal-overlay" onClick={onClose}>
      <div className="as-modal" onClick={(e) => e.stopPropagation()}>
        <div className="as-modal-header">
          <div className="as-header-title-wrap">
            <h3 className="as-modal-title">Create New Staff</h3>
            <span className="as-target-subtitle">Register a new authorized staff personnel</span>
          </div>
          <button type="button" className="as-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <form className="as-modal-form" onSubmit={onSubmit}>
          <div className="as-form-body">
            <div className="as-form-row">
              <div className="as-form-group">
                <label htmlFor="username">Username <span className="as-badge">Auto-generated</span></label>
                <input
                  id="username"
                  type="text"
                  name="username"
                  value={formData.username || ''}
                  readOnly
                  tabIndex={-1}
                  className="as-input-readonly"
                />
                <span className="as-field-hint">Auto-assigned sequential staff ID</span>
              </div>
              <div className="as-form-group">
                <label htmlFor="generated_password">Password <span className="as-badge">Auto-generated</span></label>
                <input
                  id="generated_password"
                  type="text"
                  value={generatedPassword}
                  readOnly
                  tabIndex={-1}
                  className="as-input-readonly"
                />
                <span className="as-field-hint">Initial default access password</span>
              </div>
            </div>

            <div className="as-form-row">
              <div className="as-form-group">
                <label htmlFor="email">Email <span className="required">*</span></label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={onInputChange}
                  placeholder="juan@example.com"
                  required
                />
                <span className="as-field-hint">Official staff contact and notification email</span>
              </div>
              <div className="as-form-group">
                <label htmlFor="phone">Phone <span className="required">*</span></label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={onInputChange}
                  placeholder="0912 345 6789"
                  required
                />
                <span className="as-field-hint">Mobile contact number for operations</span>
              </div>
            </div>
          </div>

          <div className="as-modal-actions">
            <button type="button" className="as-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="as-submit-btn" disabled={loading}>
              {loading ? (
                <span className="as-spinner-container">
                  <span className="as-spinner"></span>
                  Creating...
                </span>
              ) : (
                'Create Staff Member'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateStaffModal;
