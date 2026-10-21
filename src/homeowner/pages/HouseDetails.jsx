import React, { useState, useEffect } from 'react';
import PageHeader from '../../layouts/PageHeader';
import Button from '../../components/buttons/Button';
import { ChangeHouseModal } from '../../components/modals/UnifiedChangeModal';
import { useToast } from '../../contexts/ToastContext';
import '../../components/table/Table.css';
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
        emergency_address: formData.emergency_address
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
            property_ownership_type: result.houseInfo.property_ownership_type || ''
          });
        }
        setIsEditing(false);
        showToast('success', 'House details updated successfully!');
      } else {
        const errorData = await response.json().catch(() => ({}));
        console.error('Failed to update house information:', errorData);
        showToast('error', errorData.error || 'Failed to update house information');
      }
    } catch (error) {
      console.error('Error saving house info:', error);
      showToast('error', 'Error saving house information. Please try again.');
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
        subtitle="Manage your property details, emergency contact, and household members"
        actions={
          <Button variant="primary" onClick={() => setIsEditing(true)}>Edit Details</Button>
        }
      />

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', marginTop: '24px' }}>
        {/* Property Information Card - Clean Minimalist */}
        <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(11, 34, 57, 0.04)' }}>
          <div style={{ marginBottom: '18px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0B2239', margin: 0, letterSpacing: '-0.015em' }}>Property Information</h3>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Assigned subdivision location</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f8fafc', paddingBottom: '10px' }}>
              <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Block</span>
              <span style={{ fontWeight: '700', color: '#0B2239', fontSize: '14px' }}>{user?.block || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f8fafc', paddingBottom: '10px' }}>
              <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Lot</span>
              <span style={{ fontWeight: '700', color: '#0B2239', fontSize: '14px' }}>{user?.lotNumber || user?.lot_number || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Ownership Type</span>
              <span style={{ fontWeight: '700', color: '#0284c7', fontSize: '13px', background: '#eff6ff', padding: '3px 10px', borderRadius: '999px', border: '1px solid #bfdbfe', textTransform: 'capitalize' }}>
                {houseInfo.property_ownership_type || 'Resident'}
              </span>
            </div>
          </div>
        </div>

        {/* Emergency Contact Card - Clean Minimalist */}
        <div style={{ background: '#ffffff', padding: '24px', borderRadius: '16px', border: '1px solid #e2e8f0', boxShadow: '0 2px 8px rgba(11, 34, 57, 0.04)' }}>
          <div style={{ marginBottom: '18px', paddingBottom: '12px', borderBottom: '1px solid #f1f5f9' }}>
            <h3 style={{ fontSize: '16px', fontWeight: '800', color: '#0B2239', margin: 0, letterSpacing: '-0.015em' }}>Emergency Contact</h3>
            <span style={{ fontSize: '12px', color: '#64748b' }}>Primary emergency notification details</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f8fafc', paddingBottom: '10px' }}>
              <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Contact Name</span>
              <span style={{ fontWeight: '700', color: '#0B2239', fontSize: '14px' }}>{houseInfo.emergency_contact || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f8fafc', paddingBottom: '10px' }}>
              <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Relationship</span>
              <span style={{ fontWeight: '600', color: '#334155', fontSize: '13.5px' }}>{houseInfo.emergency_relationship || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f8fafc', paddingBottom: '10px' }}>
              <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Phone</span>
              <span style={{ fontWeight: '700', color: '#0B2239', fontSize: '13.5px' }}>{houseInfo.emergency_phone || '-'}</span>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ color: '#64748b', fontSize: '13px', fontWeight: '500' }}>Alternative Address</span>
              <span style={{ fontWeight: '500', color: '#334155', fontSize: '13px', textAlign: 'right', maxWidth: '220px' }}>{houseInfo.emergency_address || '-'}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Household Members Section */}
      <section className="vt-table-section" style={{ marginTop: '28px' }}>
        <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h3 className="vt-section-title">Household Members ({houseInfo.householdMembers?.length || 0})</h3>
        </div>
        <div className="vt-table-container vt-desktop-only">
          <table className="vt-table">
            <thead>
              <tr>
                <th className="vt-th">Member Name</th>
                <th className="vt-th">Relationship</th>
                <th className="vt-th">Age</th>
                <th className="vt-th">Classification</th>
                <th className="vt-th">Contact Number</th>
              </tr>
            </thead>
            <tbody>
              {houseInfo.householdMembers && houseInfo.householdMembers.length > 0 ? (
                houseInfo.householdMembers.map((member, index) => {
                  const ageNum = parseInt(member.age, 10);
                  const isSenior = !isNaN(ageNum) && ageNum >= 60;
                  const isAdult = !isNaN(ageNum) && ageNum >= 18 && ageNum <= 59;
                  const isTeen = !isNaN(ageNum) && ageNum >= 13 && ageNum <= 17;
                  const isChild = !isNaN(ageNum) && ageNum < 13;
                  const isPwd = member.is_pwd === true || member.is_pwd === 'yes' || member.is_pwd === 'true' || member.is_pwd === 1;

                  return (
                    <tr key={member.id || index} className="vt-tr">
                      <td className="vt-td" style={{ fontWeight: '700', color: '#0B2239' }}>{member.name}</td>
                      <td className="vt-td" style={{ fontWeight: '500' }}>{member.relation || 'Resident'}</td>
                      <td className="vt-td" style={{ fontWeight: '600' }}>{member.age ? `${member.age} yrs` : '-'}</td>
                      <td className="vt-td">
                        <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap', justifyContent: 'center' }}>
                          {isSenior && <span className="vt-status-badge warning">Senior</span>}
                          {isAdult && <span className="vt-status-badge active">Adult</span>}
                          {isTeen && <span className="vt-status-badge partially_paid">Teen</span>}
                          {isChild && <span className="vt-status-badge default">Child</span>}
                          {!isSenior && !isAdult && !isTeen && !isChild && !isPwd && (
                            <span className="vt-status-badge default">Regular</span>
                          )}
                          {isPwd && <span className="vt-status-badge pending" style={{ background: '#ede9fe', color: '#6d28d9', borderColor: '#ddd6fe' }}>PWD</span>}
                        </div>
                      </td>
                      <td className="vt-td" style={{ fontWeight: '500', color: '#475569' }}>{member.contact || '-'}</td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="vt-empty-row">
                    <div className="vt-empty-state-in-table">
                      <div className="vt-empty-check-icon">✓</div>
                      <div className="vt-empty-text">
                        <p className="vt-empty-title">No household members registered</p>
                        <p className="vt-empty-message">Click "Edit Details" above to register your household members.</p>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Mobile Stackable Cards View */}
        <div className="vt-mobile-cards">
          {(!houseInfo.householdMembers || houseInfo.householdMembers.length === 0) ? (
            <div className="vt-mobile-card">
              <div className="vt-empty-state-in-table">
                <div className="vt-empty-check-icon">✓</div>
                <div className="vt-empty-text">
                  <p className="vt-empty-title">No household members registered</p>
                  <p className="vt-empty-message">Click "Edit Details" above to register your household members.</p>
                </div>
              </div>
            </div>
          ) : (
            houseInfo.householdMembers.map((member, index) => {
              const ageNum = parseInt(member.age, 10);
              const isSenior = !isNaN(ageNum) && ageNum >= 60;
              const isAdult = !isNaN(ageNum) && ageNum >= 18 && ageNum <= 59;
              const isTeen = !isNaN(ageNum) && ageNum >= 13 && ageNum <= 17;
              const isChild = !isNaN(ageNum) && ageNum < 13;
              const isPwd = member.is_pwd === true || member.is_pwd === 'yes' || member.is_pwd === 'true' || member.is_pwd === 1;

              return (
                <div key={`mob-mem-${member.id || index}`} className="vt-mobile-card">
                  <div className="vt-card-header">
                    <strong style={{ fontSize: '14px', color: '#0B2239', fontWeight: '700' }}>{member.name}</strong>
                    <span className="vt-status-badge active" style={{ textTransform: 'capitalize' }}>
                      {member.relation || 'Resident'}
                    </span>
                  </div>

                  <div className="vt-card-grid" style={{ marginTop: '10px' }}>
                    <div className="vt-card-item">
                      <span className="vt-card-label">Age</span>
                      <span className="vt-card-val">{member.age ? `${member.age} yrs` : '-'}</span>
                    </div>
                    <div className="vt-card-item">
                      <span className="vt-card-label">Contact</span>
                      <span className="vt-card-val">{member.contact || '-'}</span>
                    </div>
                    <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                      <span className="vt-card-label">Classification</span>
                      <div style={{ display: 'inline-flex', gap: '4px', flexWrap: 'wrap', marginTop: '4px' }}>
                        {isSenior && <span className="vt-status-badge warning">Senior</span>}
                        {isAdult && <span className="vt-status-badge active">Adult</span>}
                        {isTeen && <span className="vt-status-badge partially_paid">Teen</span>}
                        {isChild && <span className="vt-status-badge default">Child</span>}
                        {!isSenior && !isAdult && !isTeen && !isChild && !isPwd && (
                          <span className="vt-status-badge default">Regular</span>
                        )}
                        {isPwd && <span className="vt-status-badge pending" style={{ background: '#ede9fe', color: '#6d28d9', borderColor: '#ddd6fe' }}>PWD</span>}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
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
