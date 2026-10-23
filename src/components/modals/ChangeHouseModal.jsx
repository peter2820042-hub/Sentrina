import React, { useState, useEffect } from 'react';
import './ChangeHouseModal.css';

function ChangeHouseModal({ show, houseInfo = null, onClose, onSave, saving = false, user = null, isRequired = false }) {
  const [formData, setFormData] = useState({
    totalMembers: 1,
    seniorCount: 0,
    pwdCount: 0,
    emergency_contact: '',
    emergency_relationship: '',
    emergency_phone: '',
    emergency_address: '',
    property_ownership_type: ''
  });

  useEffect(() => {
    if (houseInfo) {
      const members = houseInfo.householdMembers || [];
      const total = houseInfo.totalMembers !== undefined ? houseInfo.totalMembers : (members.length > 0 ? members.length : 1);
      const seniors = houseInfo.seniorCount !== undefined 
        ? houseInfo.seniorCount 
        : members.filter(m => (m.age && parseInt(m.age) >= 60) || m.relation === 'Senior').length;
      const pwds = houseInfo.pwdCount !== undefined 
        ? houseInfo.pwdCount 
        : members.filter(m => Boolean(m.is_pwd === true || m.is_pwd === 'yes' || m.is_pwd === 'true' || m.is_pwd === 1)).length;

      setFormData({
        totalMembers: total,
        seniorCount: seniors,
        pwdCount: pwds,
        emergency_contact: houseInfo.emergency_contact || '',
        emergency_relationship: houseInfo.emergency_relationship || '',
        emergency_phone: houseInfo.emergency_phone || '',
        emergency_address: houseInfo.emergency_address || '',
        property_ownership_type: houseInfo.property_ownership_type || ''
      });
    }
  }, [houseInfo]);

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
              <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none">
                <line x1="18" y1="6" x2="6" y2="18" />
                <line x1="6" y1="6" x2="18" y2="18" />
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
                </div>
                <div className="ahm-form-group">
                  <label>Lot Number</label>
                  <input
                    type="text"
                    value={user?.lotNumber || user?.lot_number || ''}
                    disabled
                    className="ahm-input-disabled"
                  />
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
                </div>
              </div>
            </div>

            {/* Household Members (Numerical Census for User Privacy) */}
            <div className="ahm-form-section">
              <div className="ahm-section-header">
                <span className="ahm-section-badge">3</span>
                <div>
                  <h4>Household Headcount & Demographics</h4>
                  <p>Number of occupants living in this property (Strictly numbers only for privacy)</p>
                </div>
              </div>

              <div className="census-inputs-grid">
                <div className="census-input-card">
                  <label className="census-card-label" htmlFor="totalMembers">Total Occupants *</label>
                  <span className="census-card-desc">Total number of persons living in the house (including owner)</span>
                  <input
                    id="totalMembers"
                    type="number"
                    min="1"
                    max="50"
                    className="census-number-input"
                    value={formData.totalMembers}
                    onChange={(e) => {
                      const val = Math.max(1, parseInt(e.target.value) || 1);
                      setFormData(prev => ({
                        ...prev,
                        totalMembers: val,
                        seniorCount: Math.min(prev.seniorCount, val),
                        pwdCount: Math.min(prev.pwdCount, val)
                      }));
                    }}
                    required
                  />
                </div>

                <div className="census-input-card">
                  <label className="census-card-label" htmlFor="seniorCount">Senior Citizens (60+)</label>
                  <span className="census-card-desc">Occupants aged 60 and above eligible for priority assistance</span>
                  <input
                    id="seniorCount"
                    type="number"
                    min="0"
                    max={formData.totalMembers || 50}
                    className="census-number-input"
                    value={formData.seniorCount}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setFormData(prev => ({ ...prev, seniorCount: Math.min(val, prev.totalMembers) }));
                    }}
                  />
                </div>

                <div className="census-input-card">
                  <label className="census-card-label" htmlFor="pwdCount">PWD Occupants</label>
                  <span className="census-card-desc">Persons with Disabilities needing specialized emergency evacuation</span>
                  <input
                    id="pwdCount"
                    type="number"
                    min="0"
                    max={formData.totalMembers || 50}
                    className="census-number-input"
                    value={formData.pwdCount}
                    onChange={(e) => {
                      const val = Math.max(0, parseInt(e.target.value) || 0);
                      setFormData(prev => ({ ...prev, pwdCount: Math.min(val, prev.totalMembers) }));
                    }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="ahm-modal-actions" style={{ justifyContent: isRequired ? 'flex-end' : 'center' }}>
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
                isRequired ? 'Save and Proceed' : 'Save Changes'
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

export default ChangeHouseModal;
export { ChangeHouseModal };
