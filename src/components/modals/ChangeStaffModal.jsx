import React, {  } from 'react';
import './ChangeStaffModal.css';

function ChangeStaffModal({
  show,
  formData,
  onInputChange,
  onSubmit,
  onClose,
  loading = false,
  onUsernameGenerated,
  onPasswordGenerated,
  modalTitle = 'Change Staff'
}) {
  if (!show) return null;

  return (
    <div className="as-modal-overlay" onClick={onClose}>
      <div className="as-modal" onClick={(e) => e.stopPropagation()}>
        <div className="as-modal-header">
          <div className="as-header-title-wrap">
            <h3 className="as-modal-title">{modalTitle}</h3>
            <span className="as-target-subtitle">Update staff contact and account details</span>
          </div>
          <button type="button" className="as-close-btn" onClick={onClose} aria-label="Close modal">
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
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
              </div>
              <div className="as-form-group">
                <label htmlFor="generated_password">Password <span className="as-badge">Auto-generated</span></label>
                <input
                  id="generated_password"
                  type="text"
                  value={formData.generated_password || ''}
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
                  Saving...
                </span>
              ) : (
              'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================
// ChangeViolationsModal
// =============================================================

export default ChangeStaffModal;
export { ChangeStaffModal };
