import React, { useState, useEffect } from 'react';
import './Profile.css';
import '../../components/table/Table.css';
import ChangeProfileModal from '../../components/modals/ChangeProfileModal';
import ChangePasswordModal from '../../components/modals/ChangePasswordModal';
import ChangeHouseModal from '../../components/modals/ChangeHouseModal';
import Button from '../../components/buttons/Button';
import { useToast } from '../../contexts/ToastContext';
import sentrinaBanner from '../../auth/assets/background.webp';

const Profile = ({ user }) => {
  const { showToast } = useToast();
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [isEditingHouse, setIsEditingHouse] = useState(false);

  const [savingProfile, setSavingProfile] = useState(false);
  const [savingHouse, setSavingHouse] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);

  // Profile data state
  const [profileData, setProfileData] = useState({
    username: user?.username || '',
    firstName: user?.firstName || user?.first_name || '',
    lastName: user?.lastName || user?.last_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    lotNumber: user?.lotNumber || user?.lot_number || '',
    block: user?.block || ''
  });

  // House information state
  const [houseInfo, setHouseInfo] = useState({
    emergency_contact: '',
    emergency_relationship: '',
    emergency_phone: '',
    emergency_address: '',
    householdMembers: [],
    property_ownership_type: ''
  });

  const fetchProfileAndHouse = async () => {
    if (!user?.id) return;

    try {
      // Parallel fetch for profile and house details
      const [profRes, houseRes] = await Promise.all([
        fetch(`/api/profile/${user.id}/${user.role || 'homeowner'}`),
        fetch(`/api/profile/house/${user.id}?t=${Date.now()}`, {
          headers: { 'Cache-Control': 'no-cache' }
        })
      ]);

      if (profRes.ok) {
        const pData = await profRes.json();
        setProfileData({
          username: pData.username || '',
          firstName: pData.firstName || pData.first_name || '',
          lastName: pData.lastName || pData.last_name || '',
          email: pData.email || '',
          phone: pData.phone || '',
          lotNumber: pData.lotNumber || pData.lot_number || user?.lotNumber || '',
          block: pData.block || user?.block || ''
        });
      }

      if (houseRes.ok) {
        const hData = await houseRes.json();
        if (hData.houseInfo) {
          setHouseInfo({
            emergency_contact: hData.houseInfo.emergency_contact || '',
            emergency_relationship: hData.houseInfo.emergency_relationship || '',
            emergency_phone: hData.houseInfo.emergency_phone || '',
            emergency_address: hData.houseInfo.emergency_address || '',
            householdMembers: hData.houseInfo.householdMembers || [],
            property_ownership_type: hData.houseInfo.property_ownership_type || '',
            totalMembers: hData.houseInfo.totalMembers,
            seniorCount: hData.houseInfo.seniorCount,
            pwdCount: hData.houseInfo.pwdCount
          });
        }
      }
    } catch (error) {
      console.error('Error fetching unified profile data:', error);
    }
  };

  useEffect(() => {
    fetchProfileAndHouse();
    if (user?.mustChangePassword) {
      setIsChangingPassword(true);
      showToast('warning', 'For your security, please change your temporary password.', { key: 'force-pwd-change', duration: 6000 });
    }
  }, [user?.id, user?.role]);

  // Handle personal profile input changes
  const handleProfileFieldChange = (e) => {
    const { name, value } = e.target;
    setProfileData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Save Personal Profile Info
  const handleProfileSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setSavingProfile(true);
    try {
      const response = await fetch(`/api/profile/${user.id}/${user.role || 'homeowner'}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileData)
      });

      if (response.ok) {
        const data = await response.json();
        setProfileData(prev => ({
          ...prev,
          firstName: data.user?.firstName || prev.firstName,
          lastName: data.user?.lastName || prev.lastName,
          email: data.user?.email || prev.email,
          phone: data.user?.phone || prev.phone
        }));
        showToast('success', 'Personal info updated successfully!');
        setIsEditingProfile(false);
      } else {
        const error = await response.json().catch(() => ({}));
        showToast('error', error.error || 'Failed to update personal info');
      }
    } catch (e) {
      console.error('Error updating profile:', e);
      showToast('error', 'Error updating personal info');
    } finally {
      setSavingProfile(false);
    }
  };

  // Save House / Property details
  const handleSaveHouseInfo = async (formData) => {
    setSavingHouse(true);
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
            property_ownership_type: result.houseInfo.property_ownership_type || '',
            totalMembers: result.houseInfo.totalMembers,
            seniorCount: result.houseInfo.seniorCount,
            pwdCount: result.houseInfo.pwdCount
          });
        }
        setIsEditingHouse(false);
        showToast('success', 'Property & household details updated successfully!');
      } else {
        const err = await response.json().catch(() => ({}));
        showToast('error', err.error || 'Failed to update property details');
      }
    } catch (e) {
      console.error('Error saving house info:', e);
      showToast('error', 'Failed to save property information');
    } finally {
      setSavingHouse(false);
    }
  };

  // Handle Password Change
  const handlePasswordSubmit = async ({ currentPassword, newPassword, confirmPassword }) => {
    if (!currentPassword || !newPassword || !confirmPassword) {
      showToast('error', 'All password fields are required');
      return;
    }
    if (newPassword.length < 6) {
      showToast('error', 'New password must be at least 6 characters');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('error', 'New passwords do not match');
      return;
    }

    setPasswordLoading(true);
    try {
      const response = await fetch(`/api/profile/${user.id}/${user.role || 'homeowner'}/password`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      });

      if (response.ok) {
        showToast('success', 'Password updated successfully!');
        setIsChangingPassword(false);
        try {
          const stored = localStorage.getItem('user');
          if (stored) {
            const parsed = JSON.parse(stored);
            parsed.mustChangePassword = false;
            localStorage.setItem('user', JSON.stringify(parsed));
          }
        } catch {}
      } else {
        const err = await response.json().catch(() => ({}));
        showToast('error', err.error || 'Failed to change password');
      }
    } catch (e) {
      console.error('Error updating password:', e);
      showToast('error', 'Error updating password');
    } finally {
      setPasswordLoading(false);
    }
  };

  // Helper Stats (Headcount Census)
  const members = houseInfo.householdMembers || [];
  const totalOccupants = houseInfo.totalMembers !== undefined 
    ? houseInfo.totalMembers 
    : (members.length > 0 ? members.length : 1);
  const seniorCount = houseInfo.seniorCount !== undefined 
    ? houseInfo.seniorCount 
    : members.filter(m => parseInt(m.age, 10) >= 60 || m.relation === 'Senior').length;
  const pwdCount = houseInfo.pwdCount !== undefined 
    ? houseInfo.pwdCount 
    : members.filter(m => m.is_pwd === true || m.is_pwd === 'yes' || m.is_pwd === 1 || m.is_pwd === 'true').length;

  return (
    <div className="adm-reports-container">
      <div className="profile-wrapper">
        
        {/* Profile Modern Card Header */}
        <div className="profile-card-modern">
          <div
            className="profile-banner"
            style={{
              backgroundImage: `linear-gradient(135deg, rgba(11, 34, 57, 0.75) 0%, rgba(11, 34, 57, 0.65) 50%, rgba(15, 23, 42, 0.8) 100%), url(${sentrinaBanner})`
            }}
          >
            <div className="profile-banner-overlay"></div>
          </div>

          <div className="profile-header-content">
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar-container">
                <div className="profile-avatar">
                  {profileData.firstName || profileData.lastName 
                    ? (profileData.firstName || profileData.lastName).charAt(0).toUpperCase() 
                    : 'H'}
                </div>
              </div>
            </div>

            <div className="profile-info-actions">
              <div className="profile-identity">
                <div className="sh-wrapper">
                  <div className="sh-main">
                    <div className="sh-title-group">
                      <h3 className="sh-title">
                        {(profileData.firstName || profileData.lastName) 
                          ? `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim() 
                          : (user?.fullName || 'Homeowner')}
                      </h3>
                      <p className="sh-subtitle">{profileData.email || "No email provided"}</p>
                    </div>
                  </div>
                </div>
              </div>

              <div className="profile-card-header-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                <Button onClick={() => setIsEditingProfile(true)} variant="primary">
                  Edit Personal Info
                </Button>
                <Button onClick={() => setIsEditingHouse(true)} variant="primary">
                  Edit Property &amp; Household
                </Button>
                <Button onClick={() => setIsChangingPassword(true)} variant="secondary">
                  Change Password
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 1: Personal & Account Details */}
        <div className="profile-details-section">
          <div className="section-header">
            <h4>Personal &amp; Account Information</h4>
            <p>Your login credentials and personal contact channels.</p>
          </div>

          <div className="profile-info-grid">
            <div className="info-card">
              <div className="info-content">
                <label>First Name</label>
                <span className="info-value">{profileData.firstName || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Last Name</label>
                <span className="info-value">{profileData.lastName || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Username</label>
                <span className="info-value">{profileData.username || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Email Address</label>
                <span className="info-value">{profileData.email || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Contact Phone</label>
                <span className="info-value">{profileData.phone || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Account Role</label>
                <span className="info-value">Verified Homeowner</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 3: Household Members Census (Numerical Only for Privacy) */}
        <div className="profile-details-section">
          <div className="section-header">
            <div>
              <h4>Household Headcount & Demographics</h4>
              <p>Strictly numerical census for emergency assistance and community planning. No personal names or phone numbers are collected for privacy.</p>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', marginTop: '8px' }}>
            {/* Total Occupants Card */}
            <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 3px rgba(11, 34, 57, 0.04)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', flexShrink: 0 }}>
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b' }}>Total Occupants</span>
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#0B2239', lineHeight: 1.1, marginTop: '2px' }}>{totalOccupants}</div>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>Living in this property</span>
              </div>
            </div>

            {/* Seniors Card */}
            <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 3px rgba(11, 34, 57, 0.04)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706', flexShrink: 0 }}>
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b' }}>Senior Citizens</span>
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#b45309', lineHeight: 1.1, marginTop: '2px' }}>{seniorCount}</div>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>Aged 60+ (Priority Care)</span>
              </div>
            </div>

            {/* PWDs Card */}
            <div style={{ background: '#ffffff', border: '1.5px solid #e2e8f0', borderRadius: '14px', padding: '20px', display: 'flex', alignItems: 'center', gap: '16px', boxShadow: '0 1px 3px rgba(11, 34, 57, 0.04)' }}>
              <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed', flexShrink: 0 }}>
                <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                </svg>
              </div>
              <div>
                <span style={{ fontSize: '12px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b' }}>PWD Residents</span>
                <div style={{ fontSize: '28px', fontWeight: '800', color: '#6d28d9', lineHeight: 1.1, marginTop: '2px' }}>{pwdCount}</div>
                <span style={{ fontSize: '11px', color: '#94a3b8' }}>Specialized Evacuation</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Property & Emergency Details */}
        <div className="profile-details-section">
          <div className="section-header">
            <h4>Property &amp; Emergency Details</h4>
            <p>Subdivision assigned address and designated emergency responder information.</p>
          </div>

          <div className="profile-info-grid">
            <div className="info-card">
              <div className="info-content">
                <label>Assigned Location</label>
                <span className="info-value">Block {profileData.block || user?.block || '-'}, Lot {profileData.lotNumber || user?.lotNumber || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Property Ownership</label>
                <span className="info-value" style={{ textTransform: 'capitalize' }}>
                  {houseInfo.property_ownership_type || 'Homeowner'}
                </span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Emergency Contact Person</label>
                <span className="info-value">{houseInfo.emergency_contact || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Relationship</label>
                <span className="info-value">{houseInfo.emergency_relationship || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Emergency Phone</label>
                <span className="info-value">{houseInfo.emergency_phone || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Alternative Address</label>
                <span className="info-value">{houseInfo.emergency_address || '-'}</span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Edit Personal Info Modal */}
      <ChangeProfileModal
        show={isEditingProfile}
        formData={profileData}
        onClose={() => setIsEditingProfile(false)}
        onSubmit={handleProfileSubmit}
        onFieldChange={handleProfileFieldChange}
        saving={savingProfile}
        modalTitle="Edit Personal Information"
        fields={[
          { name: 'firstName', label: 'First Name', type: 'text', placeholder: 'Enter first name', required: true, description: 'Given legal first name' },
          { name: 'lastName', label: 'Last Name', type: 'text', placeholder: 'Enter last name', required: true, description: 'Family or surname' },
          { name: 'email', label: 'Email Address', type: 'email', placeholder: 'Enter email address', required: true, description: 'Primary contact email for alerts and notices' },
          { name: 'phone', label: 'Contact Phone', type: 'tel', placeholder: 'Enter mobile number', description: 'Active reachable phone/mobile number' }
        ]}
      />

      {/* Edit Property & Household Modal */}
      <ChangeHouseModal
        show={isEditingHouse}
        houseInfo={houseInfo}
        onClose={() => setIsEditingHouse(false)}
        onSave={handleSaveHouseInfo}
        saving={savingHouse}
        user={user}
        isRequired={false}
      />

      {/* Change Password Modal */}
      <ChangePasswordModal
        show={isChangingPassword}
        onClose={() => setIsChangingPassword(false)}
        onPasswordSubmit={handlePasswordSubmit}
        passwordSaving={passwordLoading}
      />
    </div>
  );
};

export default Profile;

