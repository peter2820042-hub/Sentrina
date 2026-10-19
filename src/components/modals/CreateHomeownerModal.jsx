import React, { useEffect, useMemo } from 'react';
import './CreateHomeownerModal.css';

function CreateHomeownerModal({ 
  show, 
  formData, 
  onInputChange, 
  onSubmit, 
  onClose, 
  loading = false, 
  onUsernameGenerated, 
  onPasswordGenerated 
}) {
  const generatedUsername = useMemo(() => {
    const first = (formData.first_name || '').trim().replace(/\s+/g, '');
    const last = (formData.last_name || '').trim().replace(/\s+/g, '');
    if (!first && !last) return '';
    return `${first}${last}`;
  }, [formData.first_name, formData.last_name]);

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
      if (onUsernameGenerated && generatedUsername) {
        onUsernameGenerated(generatedUsername);
      }
      if (onPasswordGenerated && generatedPassword) {
        onPasswordGenerated(generatedPassword);
      }
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [show, generatedUsername, generatedPassword, onUsernameGenerated, onPasswordGenerated]);

  if (!show) return null;

  return (
    <div className="ah-modal-overlay" onClick={onClose}>
      <div className="ah-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="ah-modal-header">
          <div className="ah-header-title-wrap">
            <h3 className="ah-modal-title">Create New Homeowner</h3>
            <span className="ah-target-subtitle">Register a new subdivision resident account</span>
          </div>
          <button type="button" className="ah-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Form Content */}
        <form className="ah-modal-form" onSubmit={onSubmit}>
          <div className="ah-form-body">
            {/* Personal Details */}
            <div className="ah-form-row">
              <div className="ah-form-group">
                <label htmlFor="first_name">First Name <span className="required">*</span></label>
                <input
                  id="first_name"
                  type="text"
                  name="first_name"
                  value={formData.first_name || ''}
                  onChange={onInputChange}
                  placeholder="e.g. Juan"
                  required
                />
                <span className="ah-field-hint">Primary given legal name</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="last_name">Last Name <span className="required">*</span></label>
                <input
                  id="last_name"
                  type="text"
                  name="last_name"
                  value={formData.last_name || ''}
                  onChange={onInputChange}
                  placeholder="e.g. Dela Cruz"
                  required
                />
                <span className="ah-field-hint">Family or legal surname</span>
              </div>
            </div>

            {/* Generated System Credentials */}
            <div className="ah-form-row ah-readonly-section">
              <div className="ah-form-group">
                <label htmlFor="generated_username">Username <span className="ah-badge">Auto-generated</span></label>
                <input
                  id="generated_username"
                  type="text"
                  value={generatedUsername}
                  readOnly
                  tabIndex={-1}
                  className="ah-input-readonly"
                  placeholder="Fill in first and last name"
                />
                <span className="ah-field-hint">System generated login identifier</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="generated_password">Password <span className="ah-badge">Auto-generated</span></label>
                <input
                  id="generated_password"
                  type="text"
                  value={generatedPassword}
                  readOnly
                  tabIndex={-1}
                  className="ah-input-readonly"
                />
                <span className="ah-field-hint">Default temporary access password</span>
              </div>
            </div>

            {/* Contact Details */}
            <div className="ah-form-row">
              <div className="ah-form-group">
                <label htmlFor="email">Email Address <span className="required">*</span></label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={onInputChange}
                  placeholder="juan@example.com"
                  required
                />
                <span className="ah-field-hint">Used for official HOA billing and updates</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="phone">Phone Number <span className="required">*</span></label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={onInputChange}
                  placeholder="0912 345 6789"
                  required
                />
                <span className="ah-field-hint">Active contact number for security notices</span>
              </div>
            </div>

            {/* Property Location */}
            <div className="ah-form-row">
              <div className="ah-form-group">
                <label htmlFor="block">Block Number <span className="required">*</span></label>
                <input
                  id="block"
                  type="number"
                  name="block"
                  value={formData.block || ''}
                  onChange={onInputChange}
                  placeholder="e.g. 1"
                  min="1"
                  required
                />
                <span className="ah-field-hint">Subdivision block location</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="lot_number">Lot <span className="required">*</span></label>
                <input
                  id="lot_number"
                  type="number"
                  name="lot_number"
                  value={formData.lot_number || ''}
                  onChange={onInputChange}
                  placeholder="e.g. 101"
                  min="1"
                  required
                />
                <span className="ah-field-hint">Homeowner assigned lot number</span>
              </div>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="ah-modal-actions">
            <button type="button" className="ah-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="ah-submit-btn" disabled={loading}>
              {loading ? (
                <span className="ah-spinner-container">
                  <span className="ah-spinner"></span>
                  Creating...
                </span>
              ) : (
                'Create Homeowner'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateHomeownerModal;