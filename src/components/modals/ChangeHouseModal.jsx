import React, { useState, useEffect } from 'react';
import './ChangeHouseModal.css';

function ChangeHouseModal({ show, houseInfo = null, onClose, onSave, saving = false, user = null }) {
  const [formData, setFormData] = useState({
    householdMembers: [],
    vehicles: [],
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
        vehicles: houseInfo.vehicles || [],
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

  const removeVehicle = (indexToRemove) => {
    setFormData(prev => ({
      ...prev,
      vehicles: prev.vehicles.filter((_, i) => i !== indexToRemove)
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  if (!show) return null;

  return (
    <div className="ahm-modal-overlay" onClick={onClose}>
      <div className="ahm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ahm-modal-header">
          <h3 className="ahm-modal-title">Change House Information</h3>
        </div>

        <form className="ahm-modal-form" onSubmit={handleSubmit}>
          <div className="ahm-form-body">
            <div className="ahm-form-section">
              <h4>Property Information</h4>
              <div className="ahm-form-row">
                <div className="ahm-form-group">
                  <label>Block</label>
                  <input type="text" value={user?.block || ''} readOnly style={{ backgroundColor: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }} />
                </div>
                <div className="ahm-form-group">
                  <label>Lot</label>
                  <input type="text" value={user?.lotNumber || user?.lot_number || ''} readOnly style={{ backgroundColor: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }} />
                </div>
              </div>
              <div className="ahm-form-row">
                <div className="ahm-form-group">
                  <label>Phase</label>
                  <input type="text" value={houseInfo?.phase || user?.phase || ''} readOnly style={{ backgroundColor: '#f8fafc', color: '#64748b', cursor: 'not-allowed' }} />
                </div>
                <div className="ahm-form-group">
                  <label htmlFor="property_ownership_type">Ownership Type</label>
                  <select
                    id="property_ownership_type"
                    value={formData.property_ownership_type}
                    onChange={(e) => setFormData(prev => ({ ...prev, property_ownership_type: e.target.value }))}
                  >
                    <option value="">Select Ownership Type</option>
                    <option value="Owned">Owned</option>
                    <option value="Rented">Rented</option>
                    <option value="Renting">Renting</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="ahm-form-section">
              <h4>Emergency Contact</h4>
              <div className="ahm-form-row">
                <div className="ahm-form-group">
                  <label htmlFor="emergency_contact">Contact Name <span style={{ color: 'red' }}>*</span></label>
                  <input
                    id="emergency_contact"
                    type="text"
                    value={formData.emergency_contact}
                    onChange={(e) => {
                      const val = e.target.value.replace(/[0-9]/g, '');
                      setFormData(prev => ({ ...prev, emergency_contact: val }));
                    }}
                    required
                  />
                </div>
                <div className="ahm-form-group">
                  <label htmlFor="emergency_relationship">Relationship <span style={{ color: 'red' }}>*</span></label>
                  <select
                    id="emergency_relationship"
                    value={formData.emergency_relationship}
                    onChange={(e) => setFormData(prev => ({ ...prev, emergency_relationship: e.target.value }))}
                    required
                  >
                    <option value="">Select Relationship</option>
                    <option value="Homeowner">Homeowner</option>
                    <option value="Spouse">Spouse</option>
                    <option value="Relative">Relative</option>
                    <option value="Other">Other</option>
                  </select>
                </div>
              </div>
              <div className="ahm-form-row">
                <div className="ahm-form-group">
                  <label htmlFor="emergency_phone">Phone <span style={{ color: 'red' }}>*</span></label>
                  <input
                    id="emergency_phone"
                    type="tel"
                    value={formData.emergency_phone}
                    onChange={(e) => setFormData(prev => ({ ...prev, emergency_phone: e.target.value }))}
                    required
                  />
                </div>
                <div className="ahm-form-group">
                  <label htmlFor="emergency_address">Alternative Address <span style={{ color: 'red' }}>*</span></label>
                  <input
                    id="emergency_address"
                    type="text"
                    value={formData.emergency_address}
                    onChange={(e) => setFormData(prev => ({ ...prev, emergency_address: e.target.value }))}
                    required
                  />
                </div>
              </div>
            </div>

            <div className="ahm-form-section">
              <h4>Household Members</h4>
              {formData.householdMembers.map((member, index) => (
                <div key={member.id || index} className="ahm-add-form" style={{ display: 'grid', gridTemplateColumns: '2fr 1.5fr 1.5fr 80px auto', gap: '8px', alignItems: 'center', marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px dashed #e2e8f0' }}>
                  <input
                    type="text"
                    placeholder="Name"
                    value={member.name || ''}
                    onChange={(e) => {
                      const newMembers = [...formData.householdMembers];
                      newMembers[index].name = e.target.value.replace(/[0-9]/g, '');
                      setFormData({ ...formData, householdMembers: newMembers });
                    }}
                  />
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
                  <input
                    type="text"
                    placeholder="Contact"
                    value={member.contact || ''}
                    onChange={(e) => {
                      const newMembers = [...formData.householdMembers];
                      newMembers[index].contact = e.target.value;
                      setFormData({ ...formData, householdMembers: newMembers });
                    }}
                  />
                  <input
                    type="number"
                    placeholder="Age"
                    value={member.age || ''}
                    onChange={(e) => {
                      const newMembers = [...formData.householdMembers];
                      newMembers[index].age = e.target.value;
                      setFormData({ ...formData, householdMembers: newMembers });
                    }}
                  />
                  <button type="button" onClick={() => removeMember(index)} style={{ background: '#fee2e2', color: '#ef4444', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500', fontSize: '0.75rem' }}>Remove</button>
                </div>
              ))}
              <button type="button" className="edit-house-btn" style={{ width: '100%', marginTop: '8px' }} onClick={() => setFormData(prev => ({ ...prev, householdMembers: [...prev.householdMembers, { id: Date.now(), name: '', relation: '', contact: '', age: '', is_pwd: false }] }))}>
                + Add Member
              </button>
            </div>

            <div className="ahm-form-section">
              <h4>Vehicles</h4>
              {formData.vehicles.map((vehicle, index) => (
                <div key={vehicle.id || index} className="ahm-add-form" style={{ display: 'grid', gridTemplateColumns: '1.2fr 1.2fr 1fr 1.5fr auto', gap: '8px', alignItems: 'center', marginBottom: '12px', paddingBottom: '12px', borderBottom: '1px dashed #e2e8f0' }}>
                  <input
                    type="text"
                    placeholder="Plate Number"
                    value={vehicle.plate || vehicle.plate_number || ''}
                    onChange={(e) => {
                      const newVehicles = [...formData.vehicles];
                      newVehicles[index].plate = e.target.value;
                      newVehicles[index].plate_number = e.target.value;
                      setFormData({ ...formData, vehicles: newVehicles });
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Conduction Sticker (CS No.)"
                    value={vehicle.cs_number || ''}
                    onChange={(e) => {
                      const newVehicles = [...formData.vehicles];
                      newVehicles[index].cs_number = e.target.value;
                      setFormData({ ...formData, vehicles: newVehicles });
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Type (e.g., Sedan, SUV, Motorcycle)"
                    value={vehicle.type || ''}
                    onChange={(e) => {
                      const newVehicles = [...formData.vehicles];
                      newVehicles[index].type = e.target.value;
                      setFormData({ ...formData, vehicles: newVehicles });
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Make/Model/Color"
                    value={vehicle.make_model_color || ''}
                    onChange={(e) => {
                      const newVehicles = [...formData.vehicles];
                      newVehicles[index].make_model_color = e.target.value;
                      setFormData({ ...formData, vehicles: newVehicles });
                    }}
                  />
                  <button type="button" onClick={() => removeVehicle(index)} style={{ background: '#fee2e2', color: '#ef4444', border: 'none', padding: '6px 10px', borderRadius: '6px', cursor: 'pointer', fontWeight: '500', fontSize: '0.75rem' }}>Remove</button>
                </div>
              ))}
              <button type="button" className="edit-house-btn" style={{ width: '100%', marginTop: '8px' }} onClick={() => setFormData(prev => ({ ...prev, vehicles: [...prev.vehicles, { id: Date.now(), type: '', plate: '', make_model_color: '', color: '', cs_number: '' }] }))}>
                + Add Vehicle
              </button>
            </div>
          </div>

          <div className="ahm-modal-actions">
            <button type="button" className="ahm-cancel-btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="ahm-submit-btn" disabled={saving}>
              {saving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ChangeHouseModal;
