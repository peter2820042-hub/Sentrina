import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './UnifiedChangeModal.css';
import { useToast } from '../../contexts/ToastContext';

// =============================================================
// ChangeHouseModal
// =============================================================
function ChangeHouseModal({ show, houseInfo = null, onClose, onSave, saving = false, user = null, isRequired = false }) {
  const [formData, setFormData] = useState({
    householdMembers: [],
    emergency_contact: '',
    emergency_relationship: '',
    emergency_phone: '',
    emergency_address: '',
    property_ownership_type: ''
  });

  useEffect(() => {
    if (houseInfo) {
      setFormData({
        householdMembers: houseInfo.householdMembers || [],
        emergency_contact: houseInfo.emergency_contact || '',
        emergency_relationship: houseInfo.emergency_relationship || '',
        emergency_phone: houseInfo.emergency_phone || '',
        emergency_address: houseInfo.emergency_address || '',
        property_ownership_type: houseInfo.property_ownership_type || ''
      });
    }
  }, [houseInfo]);

  const removeMember = (indexToRemove) => {
    setFormData(prev => ({
      ...prev,
      householdMembers: prev.householdMembers.filter((_, i) => i !== indexToRemove)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  if (!show) return null;

  return (
    <div className="ahm-modal-overlay" onClick={isRequired ? undefined : onClose}>
      <div className="ahm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ahm-modal-header">
          <div className="ahm-header-info">
            <h3 className="ahm-modal-title">
              {isRequired ? 'Complete House Information (Required)' : 'Change House Information'}
            </h3>
            <p className="ahm-modal-subtitle">
              {isRequired 
                ? 'Please complete your property and emergency contact information before proceeding.'
                : 'Update property details, emergency contact, and household members'}
            </p>
          </div>
          {!isRequired && (
            <button type="button" className="ahm-close-btn" onClick={onClose} aria-label="Close modal">
              <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          )}
        </div>

        <form className="ahm-modal-form" onSubmit={handleSubmit}>
          <div className="ahm-form-body">
            {/* Property Information */}
            <div className="ahm-form-section">
              <div className="ahm-section-header">
                <span className="ahm-section-badge">1</span>
                <div>
                  <h4>Property Information</h4>
                  <p>Basic property details and legal ownership structure</p>
                </div>
              </div>
              <div className="ahm-form-row">
                <div className="ahm-form-group">
                  <label>Block Number</label>
                  <input
                    type="text"
                    value={user?.block || ''}
                    disabled
                    className="ahm-input-disabled"
                  />
                  <span className="ahm-field-hint">Assigned property block</span>
                </div>
                <div className="ahm-form-group">
                  <label>Lot Number</label>
                  <input
                    type="text"
                    value={user?.lotNumber || user?.lot_number || ''}
                    disabled
                    className="ahm-input-disabled"
                  />
                  <span className="ahm-field-hint">Assigned property lot</span>
                </div>
              </div>
              <div className="ahm-form-row">
                <div className="ahm-form-group" style={{ gridColumn: 'span 2' }}>
                  <label htmlFor="property_ownership_type">Property Ownership Type</label>
                  <select
                    id="property_ownership_type"
                    value={formData.property_ownership_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, property_ownership_type: e.target.value }))}
                  >
                    <option value="">Select Ownership Type</option>
                    <option value="Homeowner">Homeowner (Title Holder / Primary)</option>
                    <option value="Tenant">Tenant / Renting</option>
                    <option value="Family Member">Authorized Family Resident</option>
                    <option value="Caretaker">Designated Caretaker</option>
                  </select>
                  <span className="ahm-field-hint">Legal residential status for this property</span>
                </div>
              </div>
            </div>

            {/* Emergency Contact */}
            <div className="ahm-form-section">
              <div className="ahm-section-header">
                <span className="ahm-section-badge">2</span>
                <div>
                  <h4>Emergency Contact Information</h4>
                  <p>Primary contact person to notify in case of community emergencies or security alerts</p>
                </div>
              </div>
              <div className="ahm-form-row">
                <div className="ahm-form-group">
                  <label htmlFor="emergency_contact">Contact Full Name <span className="ahm-req">*</span></label>
                  <input
                    id="emergency_contact"
                    type="text"
                    placeholder="e.g. Maria Santos"
                    value={formData.emergency_contact}
                    onChange={(e) => setFormData(prev => ({ ...prev, emergency_contact: e.target.value }))}
                    required
                  />
                  <span className="ahm-field-hint">Full legal name of the emergency contact</span>
                </div>
                <div className="ahm-form-group">
                  <label htmlFor="emergency_relationship">Relationship <span className="ahm-req">*</span></label>
                  <select
                    id="emergency_relationship"
                    value={formData.emergency_relationship}
                    onChange={(e) => setFormData(prev => ({ ...prev, emergency_relationship: e.target.value }))}
                    required
                  >
                    <option value="">Select Relationship</option>
                    <option value="Parent">Parent</option>
                    <option value="Sibling">Sibling</option>
                    <option value="Child">Child</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Relative">Relative</option>
                    <option value="Other">Other</option>
                  </select>
                  <span className="ahm-field-hint">Family or personal relation to contact</span>
                </div>
              </div>
              <div className="ahm-form-row">
                <div className="ahm-form-group">
                  <label htmlFor="emergency_phone">Phone Number <span className="ahm-req">*</span></label>
                  <input
                    id="emergency_phone"
                    type="tel"
                    placeholder="e.g. 0912 345 6789"
                    value={formData.emergency_phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, emergency_phone: e.target.value }))}
                    required
                  />
                  <span className="ahm-field-hint">Direct reachable phone/mobile number</span>
                </div>
                <div className="ahm-form-group">
                  <label htmlFor="emergency_address">Alternative Address <span className="ahm-req">*</span></label>
                  <input
                    id="emergency_address"
                    type="text"
                    placeholder="e.g. Provincial address or secondary contact place"
                    value={formData.emergency_address}
                    onChange={(e) => setFormData(prev => ({ ...prev, emergency_address: e.target.value }))}
                    required
                  />
                  <span className="ahm-field-hint">Backup residence or provincial location</span>
                </div>
              </div>
            </div>

            {/* Household Members */}
            {!isRequired && (
              <div className="ahm-form-section">
                <div className="ahm-section-header-row">
                  <div className="ahm-section-header">
                    <span className="ahm-section-badge">3</span>
                    <div>
                      <h4>Household Members</h4>
                      <p>Individuals currently living in this household ({formData.householdMembers.length})</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    className="ahm-add-btn"
                    onClick={() => setFormData(prev => ({
                      ...prev,
                      householdMembers: [...prev.householdMembers, { id: Date.now(), name: '', relation: '', contact: '', age: '', is_pwd: false }]
                    }))}
                  >
                    <svg width="15" height="15" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 4v16m8-8H4" />
                    </svg>
                    Add Member
                  </button>
                </div>

                {formData.householdMembers.length === 0 ? (
                  <div className="ahm-empty-list">
                    <p>No household members added yet.</p>
                  </div>
                ) : (
                  <div className="ahm-items-container">
                    {formData.householdMembers.map((member, index) => (
                      <div key={member.id || index} className="ahm-item-card">
                        <div className="ahm-item-card-header">
                          <span className="ahm-item-card-title">Member #{index + 1}</span>
                          <button
                            type="button"
                            className="ahm-remove-btn"
                            onClick={() => removeMember(index)}
                            title="Remove member"
                          >
                            <svg width="14" height="14" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                            </svg>
                            Remove
                          </button>
                        </div>
                        <div className="ahm-member-grid">
                          <div className="ahm-form-group">
                            <label>Full Name</label>
                            <input
                              type="text"
                              placeholder="Full Name"
                              value={member.name || ''}
                              onChange={(e) => {
                                const newMembers = [...formData.householdMembers];
                                newMembers[index].name = e.target.value.replace(/[0-9]/g, '');
                                setFormData({ ...formData, householdMembers: newMembers });
                              }}
                            />
                          </div>
                          <div className="ahm-form-group">
                            <label>Relation</label>
                            <select
                              value={member.relation || ''}
                              onChange={(e) => {
                                const newMembers = [...formData.householdMembers];
                                newMembers[index].relation = e.target.value;
                                setFormData({ ...formData, householdMembers: newMembers });
                              }}
                            >
                              <option value="">Select Relation</option>
                              <option value="Homeowner">Homeowner</option>
                              <option value="Spouse">Spouse</option>
                              <option value="Son">Son</option>
                              <option value="Daughter">Daughter</option>
                              <option value="Father">Father</option>
                              <option value="Mother">Mother</option>
                              <option value="Brother">Brother</option>
                              <option value="Sister">Sister</option>
                              <option value="Relative">Relative</option>
                              <option value="Helper">Helper</option>
                              <option value="Driver">Driver</option>
                              <option value="Renter">Renter</option>
                              <option value="Other">Other</option>
                            </select>
                          </div>
                          <div className="ahm-form-group">
                            <label>Contact Number</label>
                            <input
                              type="text"
                              placeholder="Phone number"
                              value={member.contact || ''}
                              onChange={(e) => {
                                const newMembers = [...formData.householdMembers];
                                newMembers[index].contact = e.target.value;
                                setFormData({ ...formData, householdMembers: newMembers });
                              }}
                            />
                          </div>
                          <div className="ahm-form-group">
                            <label>Age</label>
                            <input
                              type="number"
                              placeholder="Age"
                              min="0"
                              max="120"
                              value={member.age || ''}
                              onChange={(e) => {
                                const newMembers = [...formData.householdMembers];
                                newMembers[index].age = e.target.value;
                                setFormData({ ...formData, householdMembers: newMembers });
                              }}
                            />
                          </div>
                          <div className="ahm-form-group" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', paddingBottom: '8px' }}>
                            <label style={{ display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer', fontSize: '13px', fontWeight: '600', color: '#475569', userSelect: 'none' }}>
                              <input
                                type="checkbox"
                                style={{ width: '16px', height: '16px', accentColor: '#2563eb', cursor: 'pointer' }}
                                checked={Boolean(member.is_pwd === true || member.is_pwd === 'yes' || member.is_pwd === 'true' || member.is_pwd === 1)}
                                onChange={(e) => {
                                  const newMembers = [...formData.householdMembers];
                                  newMembers[index].is_pwd = e.target.checked;
                                  setFormData({ ...formData, householdMembers: newMembers });
                                }}
                              />
                              PWD
                            </label>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="ahm-modal-actions">
            {!isRequired && (
              <button type="button" className="ahm-cancel-btn" onClick={onClose} disabled={saving}>
                Cancel
              </button>
            )}
            <button type="submit" className="ahm-submit-btn" disabled={saving}>
              {saving ? (
                <span className="ahm-spinner-container">
                  <span className="ahm-spinner"></span>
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

// =============================================================
// ChangeCredentialsModal
// =============================================================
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
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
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
              <span className="cc-field-hint">Must be at least 3 characters and unique.</span>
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
              <span className="cc-field-hint">Leave blank if you do not want to change the password.</span>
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
                'Save'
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
const EyeOpenIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);

const EyeClosedIcon = () => (
  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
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
    {description && <span className="ap-field-hint">{description}</span>}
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
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none">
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

// =============================================================
// ChangeProfileModal
// =============================================================
function ChangeProfileModal({
  show,
  formData = {},
  onClose,
  onSubmit,
  onFieldChange,
  saving = false,
  fields = [],
  modalTitle = 'Change Profile',
  errors = {}
}) {
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (show) {
      setIsDirty(false);
    }
  }, [show]);

  const handleChange = useCallback((e) => {
    setIsDirty(true);
    onFieldChange(e);
  }, [onFieldChange]);

  const handleOverlayClick = useCallback(() => {
    if (isDirty) {
      const confirmed = window.confirm('You have unsaved changes. Are you sure you want to close?');
      if (!confirmed) return;
    }
    onClose();
  }, [isDirty, onClose]);

  const handleEscape = useCallback(() => {
    handleOverlayClick();
  }, [handleOverlayClick]);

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

  const renderField = (field) => {
    const commonProps = {
      id: field.name,
      name: field.name,
      value: formData[field.name] || '',
      onChange: handleChange,
      placeholder: field.placeholder,
      required: field.required,
    };

    if (field.type === 'select' && field.options) {
      return (
        <select {...commonProps}>
          <option value="">{field.placeholder || 'Select...'}</option>
          {field.options.map((opt) => (
            <option key={opt.value || opt} value={opt.value || opt}>
              {opt.label || opt}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === 'textarea') {
      return <textarea {...commonProps} rows={field.rows || 3} />;
    }

    return <input type={field.type || 'text'} {...commonProps} />;
  };

  return (
    <div className="ap-modal-overlay" onClick={handleOverlayClick} role="presentation">
      <div
        className="ap-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ap-modal-title"
      >
        <div className="ap-modal-header">
          <div className="ap-header-title-wrap">
            <h3 className="ap-modal-title" id="ap-modal-title">{modalTitle}</h3>
            <span className="ap-header-subtitle">Update your personal and contact details</span>
          </div>
          <button
            type="button"
            className="ap-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form className="ap-modal-form" onSubmit={onSubmit}>
          <div className="ap-form-body">
            {fields.map((field) => (
              <div className="ap-form-group" key={field.name}>
                <label htmlFor={field.name}>
                  {field.label}
                  {field.required && <span className="required">*</span>}
                </label>
                {renderField(field)}
                {field.description && (
                  <span className="ap-field-hint">{field.description}</span>
                )}
                {errors[field.name] && (
                  <span className="ap-field-error">{errors[field.name]}</span>
                )}
              </div>
            ))}
          </div>

          <div className="ap-modal-actions">
            <button type="button" className="ap-cancel-btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="ap-submit-btn" disabled={saving}>
              {saving ? (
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

// =============================================================
// ChangeStaffModal
// =============================================================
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
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none">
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
                'Save'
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
function ChangeViolationsModal({
  show,
  formData,
  onInputChange,
  onBlockChange,
  onLotChange,
  onSubmit,
  onClose,
  loading = false,
  uniqueBlocks = [],
  filteredResidents = [],
  violationTypes = [],
  editingViolation,
  autoPenalty = null,
  submitText = 'Update'
}) {
  if (!show) return null;

  const isCreateMode = !editingViolation && autoPenalty !== null;

  const penaltyField = isCreateMode ? (
    <div className="av-penalty-display">
      <span className="av-penalty-value">{autoPenalty}</span>
      <span className="av-penalty-hint">Auto-assigned based on violation count</span>
    </div>
  ) : (
    <input
      id="penalty"
      name="penalty"
      type="number"
      min="0"
      step="0.01"
      value={formData.penalty || ''}
      onChange={onInputChange}
      placeholder="Enter penalty amount"
      className="av-input"
    />
  );

  return (
    <div className="av-modal-overlay" onClick={onClose}>
      <div className="av-modal" onClick={(e) => e.stopPropagation()}>

        <div className="av-modal-header">
          <h3 className="av-modal-title">
            {editingViolation ? 'Change Violation' : 'Create New Violation'}
          </h3>
        </div>

        <form className="av-modal-form" onSubmit={onSubmit}>
          <div className="av-form-body">

            {isCreateMode ? (
              <div className="av-form-row">
                <div className="av-form-group">
                  <label htmlFor="block">Block <span className="required">*</span></label>
                  <select
                    id="block"
                    name="block"
                    value={formData.block || ''}
                    onChange={onBlockChange}
                    required
                  >
                    <option value="">Select Block</option>
                    {uniqueBlocks.map((block) => (
                      <option key={block} value={block}>{block}</option>
                    ))}
                  </select>
                </div>

                <div className="av-form-group">
                  <label htmlFor="lotNumber">Lot <span className="required">*</span></label>
                  <select
                    id="lotNumber"
                    name="lotNumber"
                    value={formData.lotNumber || ''}
                    onChange={onLotChange || onInputChange}
                    required
                  >
                    <option value="">Select Lot</option>
                    {filteredResidents.map((resident) => (
                      <option key={resident.id || resident.lotNumber} value={resident.lotNumber}>
                        {resident.lotNumber}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            ) : (
              <div className="av-form-group">
                <label htmlFor="status">Status <span className="required">*</span></label>
                <select
                  id="status"
                  name="status"
                  value={formData.status || ''}
                  onChange={onInputChange}
                  required
                >
                  <option value="pending_warning">Pending Warning</option>
                  <option value="penalty_applied">Penalty Applied</option>
                  <option value="acknowledged">Acknowledged</option>
                  <option value="resolved">Resolved</option>
                  <option value="overdue">Overdue</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            )}

            <div className="av-form-row">
              <div className="av-form-group">
                <label htmlFor="violationType">Violation Type <span className="required">*</span></label>
                <select
                  id="violationType"
                  name="violationType"
                  value={formData.violationType || ''}
                  onChange={onInputChange}
                  required
                >
                  <option value="" disabled>Select type</option>
                  {violationTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="av-form-group">
                <label htmlFor="penalty">Penalty / Fine Amount</label>
                {penaltyField}
              </div>
            </div>

            <div className="av-form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description || ''}
                onChange={onInputChange}
                rows="3"
                placeholder="Enter details or notes regarding the violation..."
              />
            </div>

          </div>

          <div className="av-modal-actions">
            <button type="button" className="av-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="av-submit-btn" disabled={loading}>
              {loading ? (
                <span className="av-spinner-container">
                  <span className="av-spinner"></span>
                  Saving...
                </span>
              ) : (
                submitText
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================
// ChangePaymentModal
// =============================================================
function ChangePaymentModal({
  show,
  payment,
  onClose,
  onSave,
  loading = false
}) {
  if (!show || !payment) return null;

  const [formData, setFormData] = React.useState({
    status: payment.status || '',
    paymentMethod: payment.paymentMethod || '',
    paymentDate: payment.paymentDate || payment.date || '',
    amount: payment.amount || ''
  });

  React.useEffect(() => {
    setFormData({
      status: payment.status || '',
      paymentMethod: payment.paymentMethod || '',
      paymentDate: payment.paymentDate || payment.date || '',
      amount: payment.amount || ''
    });
  }, [payment]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...payment, ...formData });
  };

  return (
    <div className="apm-modal-overlay" onClick={onClose}>
      <div className="apm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="apm-modal-header">
          <h3 className="apm-modal-title">Change Payment</h3>
        </div>

        <form className="apm-modal-form" onSubmit={handleSubmit}>
          <div className="apm-form-body">
            <div className="apm-form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="apm-form-group">
              <label htmlFor="paymentMethod">Payment Method</label>
              <input
                id="paymentMethod"
                type="text"
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
              />
            </div>

            <div className="apm-form-group">
              <label htmlFor="paymentDate">Payment Date</label>
              <input
                id="paymentDate"
                type="date"
                name="paymentDate"
                value={formData.paymentDate}
                onChange={handleChange}
              />
            </div>

            <div className="apm-form-group">
              <label htmlFor="amount">Amount (₱)</label>
              <input
                id="amount"
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                step="0.01"
              />
            </div>
          </div>

          <div className="apm-modal-actions">
            <button type="button" className="apm-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="apm-submit-btn" disabled={loading}>
              {loading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// Export components individually
export {
  ChangeHouseModal,
  ChangeCredentialsModal,
  ChangePasswordModal,
  ChangeProfileModal,
  ChangeStaffModal,
  ChangeViolationsModal,
  ChangePaymentModal
};

// Default unified component
export default function UnifiedChangeModal({ type = 'house', ...props }) {
  switch (type) {
    case 'house':
      return <ChangeHouseModal {...props} />;
    case 'credentials':
      return <ChangeCredentialsModal {...props} />;
    case 'password':
      return <ChangePasswordModal {...props} />;
    case 'profile':
      return <ChangeProfileModal {...props} />;
    case 'staff':
      return <ChangeStaffModal {...props} />;
    case 'violations':
      return <ChangeViolationsModal {...props} />;
    case 'payment':
      return <ChangePaymentModal {...props} />;
    default:
      return null;
  }
}
