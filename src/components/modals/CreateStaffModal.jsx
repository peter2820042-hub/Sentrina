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
    <div className="cbm-modal-overlay" onClick={onClose}>
      <div className="cbm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cbm-modal-header">
          <div className="cbm-header-title-wrap">
            <h3 className="cbm-modal-title">Create New Staff</h3>

          </div>
          <button type="button" className="cbm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <form className="cbm-modal-form" onSubmit={onSubmit}>
          <div className="cbm-form-body">
            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="staff_first_name">First Name <span className="required">*</span></label>
                <input
                  id="staff_first_name"
                  type="text"
                  name="first_name"
                  value={formData.first_name || ''}
                  onChange={onInputChange}
                  placeholder="e.g. Juan"
                  required
                />
              </div>
              <div className="cbm-form-group">
                <label htmlFor="staff_last_name">Last Name <span className="required">*</span></label>
                <input
                  id="staff_last_name"
                  type="text"
                  name="last_name"
                  value={formData.last_name || ''}
                  onChange={onInputChange}
                  placeholder="e.g. Dela Cruz"
                  required
                />
              </div>
            </div>

            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="username">Username <span className="ah-badge">Auto-generated</span></label>
                <input
                  id="username"
                  type="text"
                  name="username"
                  value={formData.username || ''}
                  readOnly
                  tabIndex={-1}
                  className="cbm-input ez-readonly"
                />
              </div>
              <div className="cbm-form-group">
                <label htmlFor="generated_password">Password <span className="ah-badge">Auto-generated</span></label>
                <input
                  id="generated_password"
                  type="text"
                  value={generatedPassword}
                  readOnly
                  tabIndex={-1}
                  className="cbm-input ez-readonly"
                />
              </div>
            </div>

            <div className="cbm-form-row">
              <div className="cbm-form-group">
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
              <div className="cbm-form-group">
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

          <div className="cbm-modal-actions">
            <button type="button" className="cbm-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="cbm-submit-btn" disabled={loading}>
              {loading ? (
                <span className="cbm-spinner-container">
                  <span className="cbm-spinner"></span>
                  Creating...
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
export { CreateStaffModal };
