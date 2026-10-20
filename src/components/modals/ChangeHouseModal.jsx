import React, { useState, useEffect } from 'react';
import './ChangeHouseModal.css';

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

export default ChangeHouseModal;
