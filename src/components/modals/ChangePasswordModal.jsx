import React, { useState, useEffect, useCallback } from 'react';
import './ChangePasswordModal.css';

const EyeOpenIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeClosedIcon = () => (
  <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
    <line x1="1" y1="1" x2="23" y2="23" />
  </svg>
);

const PasswordField = ({ id, label, value, onChange, visible, setVisible, description }) => (
  <div className="ap-form-group">
    <label htmlFor={id}>
      {label}
      <span className="required">*</span>
    </label>
    <div className="ap-password-input-wrapper">
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        value={value}
        onChange={onChange}
        placeholder={`Enter ${label.toLowerCase()}`}
        required
      />
      <button
        type="button"
        className="ap-password-toggle-icon"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? <EyeClosedIcon /> : <EyeOpenIcon />}
      </button>
    </div>
  </div>
);

function ChangePasswordModal({
  show,
  onClose,
  onPasswordSubmit,
  passwordSaving = false
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);

  useEffect(() => {
    if (show) {
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setShowCurrent(false);
      setShowNew(false);
      setShowConfirm(false);
    }
  }, [show]);

  const hasMismatch = newPassword && confirmPassword && newPassword !== confirmPassword;

  const handleSubmit = (e) => {
    e.preventDefault();
    if (hasMismatch) return;
    onPasswordSubmit({ currentPassword, newPassword, confirmPassword });
  };

  const handleEscape = useCallback(() => {
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!show) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') handleEscape();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [show, handleEscape]);

  if (!show) return null;

  return (
    <div className="ap-modal-overlay" onClick={onClose} role="presentation">
      <div
        className="ap-modal ap-password-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ap-password-modal-title"
      >
        <div className="ap-modal-header">
          <div className="ap-header-title-wrap">
            <h3 className="ap-modal-title" id="ap-password-modal-title">Change Password</h3>
            <span className="ap-header-subtitle">Enter your current password and create a new secure password</span>
          </div>
          <button
            type="button"
            className="ap-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form className="ap-modal-form" onSubmit={handleSubmit}>
          <div className="ap-form-body ap-password-form-body">
            <PasswordField
              id="currentPassword"
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              visible={showCurrent}
              setVisible={setShowCurrent}
              description="Enter your existing account password to authenticate"
            />

            <PasswordField
              id="newPassword"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              visible={showNew}
              setVisible={setShowNew}
              description="Must be at least 6 characters long"
            />

            <PasswordField
              id="confirmPassword"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              visible={showConfirm}
              setVisible={setShowConfirm}
              description="Re-type your new password to ensure it matches"
            />

            {hasMismatch && (
              <div className="ap-field-error">Passwords do not match</div>
            )}
          </div>

          <div className="ap-modal-actions" style={{ justifyContent: "center" }}>
            <button type="button" className="ap-cancel-btn" onClick={onClose} disabled={passwordSaving}>
              Cancel
            </button>
            <button
              type="submit"
              className="ap-submit-btn"
              disabled={passwordSaving || hasMismatch}
            >
              {passwordSaving ? (
                <span className="ap-spinner-container">
                  <span className="ap-spinner"></span>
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
// ChangeProfileModal
// =============================================================

export default ChangePasswordModal;
export { ChangePasswordModal };
