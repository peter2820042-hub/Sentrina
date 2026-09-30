import React, { useState, useEffect } from 'react';
import PageHeader from '../../layouts/PageHeader';
import Button from '../../components/buttons/Button';
import ChangeHouseModal from '../../components/modals/ChangeHouseModal';
import { useToast } from '../../contexts/ToastContext';
import './House.css';


const HomeIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
    <polyline points="9 22 9 12 15 12 15 22" />
  </svg>
);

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
      <PageHeader 
        icon={<HomeIcon />}
        title="House Information"
        subtitle="Manage your property details, household members, and registered vehicles"
        infoNotice={{ label: 'Household Notice', text: 'Keep your vehicle and household member lists updated for seamless gate entry.' }}
        actions={
          <Button variant="primary" icon="edit" onClick={() => setIsEditing(true)}>Edit Details</Button>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px', marginTop: '24px' }}>
        <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#0f172a', marginBottom: '16px' }}>Property Information</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Block</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px' }}>{user?.block || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Lot</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px' }}>{user?.lotNumber || user?.lot_number || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Phase</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px' }}>{houseInfo.phase || user?.phase || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Ownership Type</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px' }}>{houseInfo.property_ownership_type || '-'}</span>
            </div>
          </div>
        </div>

        <div style={{ background: '#ffffff', padding: '24px', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
          <h3 style={{ fontSize: '16px', fontWeight: '600', color: '#0f172a', marginBottom: '16px' }}>Emergency Contact</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Contact Name</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px' }}>{houseInfo.emergency_contact || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Relationship</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px' }}>{houseInfo.emergency_relationship || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', borderBottom: '1px solid #f1f5f9', paddingBottom: '8px' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Phone</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px' }}>{houseInfo.emergency_phone || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b', fontSize: '13px' }}>Alternative Address</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '14px', textAlign: 'right', maxWidth: '200px' }}>{houseInfo.emergency_address || '-'}</span>
            </div>
          </div>
        </div>
      </div>

      <section className="vt-table-section" style={{ marginTop: '24px' }}>
        <div className="vt-section-header">
          <h3 className="vt-section-title">Household Members</h3>
        </div>
        <div className="vt-table-container">
          <table className="vt-table">
            <thead>
              <tr>
                <th className="vt-th">Name</th>
                <th className="vt-th">Relationship</th>
                <th className="vt-th">Age</th>
                <th className="vt-th">Contact Number</th>
              </tr>
            </thead>
            <tbody>
              {houseInfo.householdMembers && houseInfo.householdMembers.length > 0 ? (
                houseInfo.householdMembers.map((member, index) => (
                  <tr key={member.id || index} className="vt-tr">
                    <td className="vt-td" style={{ fontWeight: '600', color: '#1e293b' }}>{member.name}</td>
                    <td className="vt-td">{member.relation}</td>
                    <td className="vt-td">{member.age ? `${member.age} yrs` : '-'}</td>
                    <td className="vt-td">{member.contact || '-'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="vt-empty-row">
                    <div className="vt-empty-state-in-table">
                      <div className="vt-empty-check-icon">✓</div>
                      <div className="vt-empty-text">
                        <p className="vt-empty-title">No household members added</p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="vt-table-section" style={{ marginTop: '24px' }}>
        <div className="vt-section-header">
          <h3 className="vt-section-title">Registered Vehicles</h3>
        </div>
        <div className="vt-table-container">
          <table className="vt-table">
            <thead>
              <tr>
                <th className="vt-th">Plate Number</th>
                <th className="vt-th">Type</th>
                <th className="vt-th">Make / Model / Color</th>
                <th className="vt-th">CS Number</th>
              </tr>
            </thead>
            <tbody>
              {houseInfo.vehicles && houseInfo.vehicles.length > 0 ? (
                houseInfo.vehicles.map((vehicle, index) => (
                  <tr key={vehicle.id || index} className="vt-tr">
                    <td className="vt-td" style={{ fontWeight: '600', color: '#1e293b' }}>
                      <span style={{ background: '#f1f5f9', padding: '4px 8px', borderRadius: '4px', border: '1px solid #cbd5e1' }}>
                        {vehicle.plate || vehicle.plate_number || 'No Plate'}
                      </span>
                    </td>
                    <td className="vt-td" style={{ textTransform: 'capitalize' }}>{vehicle.type}</td>
                    <td className="vt-td">{vehicle.make_model_color}</td>
                    <td className="vt-td">{vehicle.cs_number || '-'}</td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="vt-empty-row">
                    <div className="vt-empty-state-in-table">
                      <div className="vt-empty-check-icon">✓</div>
                      <div className="vt-empty-text">
                        <p className="vt-empty-title">No vehicles registered</p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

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
