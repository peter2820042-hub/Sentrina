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
          <h3 className="as-modal-title">Create New Staff</h3>
        </div>

        <form className="as-modal-form" onSubmit={onSubmit}>
          <div className="as-form-body">
            <div className="as-info-banner">
              <div className="as-info-banner-text">
                <strong>Staff Account Notice:</strong> Create a new staff account with auto-generated credentials. The staff member can log in immediately using the provided username and password.
              </div>
            </div>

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
                  Adding...
                </span>
              ) : (
                'Create'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateStaffModal;
