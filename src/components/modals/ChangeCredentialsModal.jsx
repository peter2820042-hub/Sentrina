import React, { useState, useEffect } from 'react';
import './ChangeCredentialsModal.css';

function ChangeCredentialsModal({
  show,
  account,
  onClose,
  onSave,
  loading = false,
  role = 'homeowner'
}) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (show && account) {
      setUsername(account.username || '');
      setPassword('');
      setShowPassword(false);
      setError('');
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [show, account]);

  if (!show || !account) return null;

  const handleGeneratePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#$%';
    let pwd = '';
    for (let i = 0; i < 10; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    setPassword(pwd);
    setShowPassword(true);
    setError('');
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    const cleanUsername = username.trim();
    const cleanPassword = password.trim();

    if (!cleanUsername) {
      setError('Username cannot be empty.');
      return;
    }

    if (cleanUsername.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }

    if (cleanPassword && cleanPassword.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    const payload = {
      id: account.id,
      role: account.role || role,
      username: cleanUsername
    };

    if (cleanPassword) {
      payload.password = cleanPassword;
    }

    onSave(payload);
  };

  const displayName = account.fullName || account.full_name || account.username || 'Account';
  const displayRole = (account.role || role).toUpperCase();

  return (
    <div className="cc-modal-overlay" onClick={onClose}>
      <div className="cc-modal" onClick={(e) => e.stopPropagation()}>
        <div className="cc-modal-header">
          <div className="cc-header-title-wrap">
            <h3 className="cc-modal-title">Change Account Credentials</h3>
            <span className="cc-target-subtitle">{displayName} ({displayRole})</span>
          </div>
          <button type="button" className="cc-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <form className="cc-modal-form" onSubmit={handleSubmit}>
          <div className="cc-form-body">
            {error && (
              <div className="cc-error-banner">
                <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2" fill="none">
                  <circle cx="12" cy="12" r="10"></circle>
                  <line x1="12" y1="8" x2="12" y2="12"></line>
                  <line x1="12" y1="16" x2="12.01" y2="16"></line>
                </svg>
                <span>{error}</span>
              </div>
            )}

            <div className="cc-form-group">
              <label htmlFor="cc-username">
                Username <span className="required">*</span>
              </label>
              <div className="cc-input-wrapper">
                <input
                  id="cc-username"
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="Enter new username"
                  autoComplete="off"
                  required
                />
              </div>
            </div>

            <div className="cc-form-group">
              <div className="cc-label-row">
                <label htmlFor="cc-password">New Password</label>
                <button
                  type="button"
                  className="cc-gen-btn"
                  onClick={handleGeneratePassword}
                  title="Generate a secure random password"
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2">
                    <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
                  </svg>
                  Generate Password
                </button>
              </div>
              <div className="cc-password-input-wrapper">
                <input
                  id="cc-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Leave blank to keep unchanged"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="cc-toggle-pwd"
                  onClick={() => setShowPassword(prev => !prev)}
                  tabIndex="-1"
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24" />
                      <line x1="1" y1="1" x2="23" y2="23" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="cc-modal-actions">
            <button type="button" className="cc-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="cc-submit-btn" disabled={loading}>
              {loading ? (
                <span className="cc-spinner-container">
                  <span className="cc-spinner"></span>
                  Updating...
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
// ChangePasswordModal
// =============================================================

export default ChangeCredentialsModal;
export { ChangeCredentialsModal };
