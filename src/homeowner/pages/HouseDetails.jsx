import React, { useState, useEffect } from 'react';
import ChangeHouseModal from '../../components/modals/ChangeHouseModal';
import { useToast } from '../../contexts/ToastContext';
import './House.css';

function HouseDetails({ user }) {
  const { showToast } = useToast();
  const [houseInfo, setHouseInfo] = useState({
    emergency_contact: '',
    emergency_relationship: '',
    emergency_phone: '',
    emergency_address: '',
    householdMembers: [],
    vehicles: [],
    phase: '',
    property_ownership_type: ''
  });
  const [loading, setLoading] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [saving, setSaving] = useState(false);

  const fetchHouseInfo = async () => {
    if (!user || !user.id) {
      setLoading(false);
      return;
    }
    try {
      const response = await fetch(`/api/profile/house/${user.id}?t=${Date.now()}`, {
        headers: { 'Cache-Control': 'no-cache' }
      });
      if (response.ok) {
        const data = await response.json();
        if (data.houseInfo) {
          setHouseInfo({
            emergency_contact: data.houseInfo.emergency_contact || '',
            emergency_relationship: data.houseInfo.emergency_relationship || '',
            emergency_phone: data.houseInfo.emergency_phone || '',
            emergency_address: data.houseInfo.emergency_address || '',
            householdMembers: data.houseInfo.householdMembers || [],
            vehicles: data.houseInfo.vehicles || [],
            phase: data.houseInfo.phase || '',
            property_ownership_type: data.houseInfo.property_ownership_type || ''
          });
        }
      }
    } catch (error) {
      console.error('Error fetching house info:', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHouseInfo();
  }, [user]);

  const handleSave = async (formData) => {
    setSaving(true);
    try {
      const payload = {
        ...formData,
        propertyOwnershipType: formData.property_ownership_type,
        emergencyContact: formData.emergency_contact,
        emergencyRelationship: formData.emergency_relationship,
        emergencyPhone: formData.emergency_phone,
        emergency_address: formData.emergency_address,
        vehicles: (formData.vehicles || []).map(v => ({
          ...v,
          makeModelColor: v.make_model_color
        }))
      };

      const response = await fetch(`/api/profile/house/${user.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const result = await response.json();
        if (result.houseInfo) {
          setHouseInfo({
            emergency_contact: result.houseInfo.emergency_contact || '',
            emergency_relationship: result.houseInfo.emergency_relationship || '',
            emergency_phone: result.houseInfo.emergency_phone || '',
            emergency_address: result.houseInfo.emergency_address || '',
            householdMembers: result.houseInfo.householdMembers || [],
            vehicles: result.houseInfo.vehicles || [],
            phase: result.houseInfo.phase || '',
            property_ownership_type: result.houseInfo.property_ownership_type || ''
          });
        }
        setIsEditing(false);
        showToast('success', 'House details updated successfully!');
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to update house information:', errorData);
        alert((errorData.error || 'Failed to update') + ' ' + (errorData.details ? JSON.stringify(errorData.details) : ''));
      }
    } catch (error) {
      console.error('Error saving house info:', error);
      alert('Error saving house information. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setIsEditing(false);
  };

  if (loading) {
    return (
      <div className="house-page">
        <div className="house-section-loading">Loading house details...</div>
      </div>
    );
  }

  return (
    <div className="house-page">
      <div className="house-section-container">
        <div className="house-section-header">
          <h2>House Information</h2>
          <button className="edit-house-btn" onClick={() => setIsEditing(true)}>Edit Details</button>
        </div>

        <div className="ahm-form-section readonly-section">
          <h4>Property Information</h4>
          <div className="ahm-form-row">
            <div className="ahm-form-group">
              <label>Block</label>
              <div className="readonly-value">{user?.block || '-'}</div>
            </div>
            <div className="ahm-form-group">
              <label>Lot</label>
              <div className="readonly-value">{user?.lotNumber || user?.lot_number || '-'}</div>
            </div>
          </div>
          <div className="ahm-form-row">
            <div className="ahm-form-group">
              <label>Phase</label>
              <div className="readonly-value">{houseInfo.phase || user?.phase || '-'}</div>
            </div>
            <div className="ahm-form-group">
              <label>Ownership Type</label>
              <div className="readonly-value">{houseInfo.property_ownership_type || '-'}</div>
            </div>
          </div>
        </div>

        <div className="ahm-form-section readonly-section">
          <h4>Emergency Contact</h4>
          <div className="ahm-form-row">
            <div className="ahm-form-group">
              <label>Contact Name</label>
              <div className="readonly-value">{houseInfo.emergency_contact || '-'}</div>
            </div>
            <div className="ahm-form-group">
              <label>Relationship</label>
              <div className="readonly-value">{houseInfo.emergency_relationship || '-'}</div>
            </div>
          </div>
          <div className="ahm-form-row">
            <div className="ahm-form-group">
              <label>Phone</label>
              <div className="readonly-value">{houseInfo.emergency_phone || '-'}</div>
            </div>
            <div className="ahm-form-group">
              <label>Alternative Address</label>
              <div className="readonly-value">{houseInfo.emergency_address || '-'}</div>
            </div>
          </div>
        </div>

        <div className="ahm-form-section readonly-section">
          <h4>Household Members</h4>
          {houseInfo.householdMembers && houseInfo.householdMembers.length > 0 ? (
            houseInfo.householdMembers.map((member, index) => (
              <div key={member.id || index} className="ahm-item-row readonly-item">
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: '500' }}>{member.name} ({member.relation})</span>
                  <span style={{ fontSize: '0.65rem', color: '#64748b' }}>
                    {member.age ? `${member.age} yrs` : 'No age'} {member.contact ? ` • ${member.contact}` : ''}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="readonly-empty">No household members added.</div>
          )}
        </div>

        <div className="ahm-form-section readonly-section">
          <h4>Vehicles</h4>
          {houseInfo.vehicles && houseInfo.vehicles.length > 0 ? (
            houseInfo.vehicles.map((vehicle, index) => (
              <div key={vehicle.id || index} className="ahm-item-row readonly-item">
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <span style={{ fontWeight: '500' }}>{vehicle.plate || vehicle.plate_number || 'No Plate'} - {vehicle.type}</span>
                  <span style={{ fontSize: '0.65rem', color: '#64748b' }}>
                    {vehicle.make_model_color} {vehicle.cs_number ? ` • CS: ${vehicle.cs_number}` : ''}
                  </span>
                </div>
              </div>
            ))
          ) : (
            <div className="readonly-empty">No vehicles added.</div>
          )}
        </div>
      </div>

      <ChangeHouseModal
        show={isEditing}
        houseInfo={houseInfo}
        onClose={handleCancel}
        onSave={handleSave}
        saving={saving}
        user={user}
      />
    </div>
  );
}

export default HouseDetails;