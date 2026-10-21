import React, { useState, useEffect } from 'react';
import './Profile.css';
import { ChangeProfileModal } from '../modals/UnifiedChangeModal';
import { ChangePasswordModal } from '../modals/UnifiedChangeModal';
import Button from '../buttons/Button';
import { useToast } from '../../contexts/ToastContext';
import sentrinaBanner from '../../auth/assets/background.webp';

const Profile = ({ user }) => {
  const { showToast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [saving, setSaving] = useState(false);
  const [passwordLoading, setPasswordLoading] = useState(false);
  const [formData, setFormData] = useState({
    username: user?.username || '',
    firstName: user?.first_name || '',
    lastName: user?.last_name || '',
    email: user?.email || '',
    phone: user?.phone || '',
    position: user?.position || ''
  });

  useEffect(() => {
    const fetchProfile = async () => {
      if (!user?.id || !user?.role) return;

      try {
        const response = await fetch(`/api/profile/${user.id}/${user.role}`);
        if (response.ok) {
          const data = await response.json();
          setFormData({
            username: data.username || '',
            firstName: data.firstName || '',
            lastName: data.lastName || '',
            email: data.email || '',
            phone: data.phone || '',
            position: data.position || ''
          });
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
      }
    };

    fetchProfile();
  }, [user?.id, user?.role]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileInfo = () => {
    setIsEditing(true);
  };

  const handleChangePassword = () => {
    setIsChangingPassword(true);
  };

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
    if (currentPassword === newPassword) {
      showToast('error', 'New password must be different from current password');
      return;
    }

    setPasswordLoading(true);
    try {
      const response = await fetch(`/api/profile/${user.id}/${user.role}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          current_password: currentPassword,
          new_password: newPassword
        })
      });

      const text = await response.text();
      let data = null;
      try { data = text ? JSON.parse(text) : {}; } catch { data = {}; }

      if (response.ok) {
        showToast('success', data.message || 'Password changed successfully');
        setIsChangingPassword(false);
      } else {
        showToast('error', data.error || `Failed to change password (${response.status})`);
      }
    } catch (err) {
      showToast('error', err?.message || 'An error occurred while changing password');
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!user?.id || !user?.role) {
      showToast('error', 'User not found. Please log in again.');
      return;
    }

    setSaving(true);

    try {
      const payload = {
        username: formData.username,
        first_name: formData.firstName,
        last_name: formData.lastName,
        email: formData.email,
        phone: formData.phone,
        ...(user?.profile_image ? { profile_image: user.profile_image } : {})
      };

      Object.keys(payload).forEach((key) => {
        if (payload[key] === '') {
          payload[key] = null;
        }
      });

      const endpoint = `/api/profile/${user.role}/${user.id}`;

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const text = await response.text();
        if (!text) {
          showToast('error', 'Empty response from server. Please try again.');
          return;
        }
        const data = JSON.parse(text);

        const storedUser = JSON.parse(sessionStorage.getItem('user') || '{}');
        sessionStorage.setItem('user', JSON.stringify({
          ...storedUser,
          ...data.user
        }));

        showToast('success', 'Profile updated successfully!');
        setIsEditing(false);
      } else {
        const text = await response.text();
        if (!text) {
          showToast('error', `Server error (${response.status}). Please try again.`);
          return;
        }
        const error = JSON.parse(text);
        showToast('error', error.error || 'Failed to update profile');
      }
    } catch (error) {
      console.error('Error saving profile:', error);
      showToast('error', error?.message || 'An error occurred while saving. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setFormData({
      username: user?.username || '',
      firstName: user?.first_name || '',
      lastName: user?.last_name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      position: user?.position || ''
    });
    setIsEditing(false);
  };

  const roleCapitalized = user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : 'User';
  const avatarFallback = user?.username ? user.username.charAt(0).toUpperCase() : (user?.role ? user.role.charAt(0).toUpperCase() : 'U');
  const dbFirstName = formData.firstName || user?.first_name || '';
  const dbLastName = formData.lastName || user?.last_name || '';
  const nameFallback = (dbFirstName && dbLastName) ? `${dbFirstName} ${dbLastName}` : (dbFirstName || dbLastName || user?.username || roleCapitalized);

  return (
    <div className="adm-reports-container">
      <div className="profile-wrapper">
        <div className="profile-card-modern">
          <div className="profile-banner" style={{ backgroundImage: `linear-gradient(135deg, rgba(11, 34, 57, 0.75) 0%, rgba(11, 34, 57, 0.65) 50%, rgba(15, 23, 42, 0.8) 100%), url(${sentrinaBanner})` }}>
            <div className="profile-banner-overlay"></div>
          </div>

          <div className="profile-header-content">
            <div className="profile-avatar-wrapper">
              <div className="profile-avatar-container">
                <div className="profile-avatar">
                  {avatarFallback}
                </div>
              </div>
            </div>

            <div className="profile-info-actions">
              <div className="profile-identity">
                <div className="profile-title-row">
                  <h3>{nameFallback}</h3>
                </div>
                <p className="profile-email-sub">{formData.email || 'No email provided'}</p>
              </div>

               <div className="profile-card-header-actions">
                  <Button onClick={handleProfileInfo} icon={null} variant="primary" style={{ marginRight: '8px' }}>
                    Profile Info
                  </Button>
                  <Button onClick={handleChangePassword} icon={null} variant="primary">
                    Change Password
                  </Button>
                </div>
            </div>
          </div>
        </div>

        <div className="profile-details-section">
          <div className="section-header">
            <h4>Account Info</h4>
            <p>Manage your account details and contact information.</p>
          </div>

          <div className="profile-info-grid">
            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="info-content">
                <label>First Name</label>
                <span className="info-value">{formData.firstName || user?.first_name || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="info-content">
                <label>Last Name</label>
                <span className="info-value">{formData.lastName || user?.last_name || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
              </div>
              <div className="info-content">
                <label>Username</label>
                <span className="info-value">{user?.username || 'Not provided'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
              </div>
              <div className="info-content">
                <label>Email Address</label>
                <span className="info-value">{formData.email || 'Not provided'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
                  </svg>
              </div>
              <div className="info-content">
                <label>Phone Number</label>
                <span className="info-value">{formData.phone || 'Not provided'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-icon-wrapper">
                <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                  </svg>
              </div>
              <div className="info-content">
                <label>Account Role</label>
                <span className="info-value role-text">{roleCapitalized}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ChangeProfileModal
        show={isEditing}
        formData={formData}
        onClose={handleCancel}
        onSubmit={handleSave}
        onFieldChange={handleChange}
        saving={saving}
        fields={[
          { name: 'firstName', label: 'First Name', type: 'text', placeholder: 'Enter first name', required: true, description: 'Given legal first name' },
          { name: 'lastName', label: 'Last Name', type: 'text', placeholder: 'Enter last name', required: true, description: 'Family or surname' },
          { name: 'username', label: 'Username', type: 'text', placeholder: 'Enter username', required: true, description: 'Unique sign-in username' },
          { name: 'email', label: 'Email', type: 'email', placeholder: 'Enter email', required: true, description: 'Primary email for alerts and notices' },
          { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: 'Enter phone number', description: 'Active mobile contact number' }
        ]}
      />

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
