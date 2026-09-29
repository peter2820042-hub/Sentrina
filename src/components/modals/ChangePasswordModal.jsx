import React, { useState, useEffect, useCallback } from 'react';
import './ChangeProfileModal.css';
import './ChangePasswordModal.css';

const PasswordField = ({ id, label, value, onChange, visible, setVisible }) => (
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
        className="ap-password-toggle"
        onClick={() => setVisible(!visible)}
        aria-label={visible ? 'Hide password' : 'Show password'}
      >
        {visible ? 'Hide' : 'Show'}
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
        className="ap-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ap-password-modal-title"
      >
        <div className="ap-modal-header">
          <h3 className="ap-modal-title" id="ap-password-modal-title">Change Password</h3>
        </div>

        <form className="ap-modal-form" onSubmit={handleSubmit}>
          <div className="ap-form-body">
            <PasswordField
              id="currentPassword"
              label="Current Password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              visible={showCurrent}
              setVisible={setShowCurrent}
            />

            <PasswordField
              id="newPassword"
              label="New Password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              visible={showNew}
              setVisible={setShowNew}
            />



            <PasswordField
              id="confirmPassword"
              label="Confirm New Password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              visible={showConfirm}
              setVisible={setShowConfirm}
            />

            {hasMismatch && (
              <div className="ap-field-error">Passwords do not match</div>
            )}
          </div>

          <div className="ap-modal-actions">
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
                'Save'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ChangePasswordModal;