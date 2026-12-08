import React, { useState, useEffect } from 'react';
import './Profile.css';
import ChangeProfileModal from '../modals/ChangeProfileModal';
import ChangePasswordModal from '../modals/ChangePasswordModal';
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
    firstName: user?.first_name || user?.firstName || '',
    lastName: user?.last_name || user?.lastName || '',
    email: user?.email || '',
    phone: user?.phone || ''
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
            firstName: data.firstName || data.first_name || '',
            lastName: data.lastName || data.last_name || '',
            email: data.email || '',
            phone: data.phone || ''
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
    if (e && e.preventDefault) e.preventDefault();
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
        phone: formData.phone
      };

      const endpoint = `/api/profile/${user.id}/${user.role}`;

      const response = await fetch(endpoint, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const text = await response.text();
        const data = text ? JSON.parse(text) : {};

        const storedUser = JSON.parse(sessionStorage.getItem('user') || '{}');
        sessionStorage.setItem('user', JSON.stringify({
          ...storedUser,
          ...data.user,
          username: formData.username,
          first_name: formData.firstName,
          last_name: formData.lastName
        }));

        showToast('success', 'Profile updated successfully!');
        setIsEditing(false);
      } else {
        const text = await response.text();
        const error = text ? JSON.parse(text) : {};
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
    setIsEditing(false);
  };

  const roleTitle = user?.role === 'admin' ? 'Verified Administrator' : 'Verified Staff';
  const dbFirstName = formData.firstName || user?.first_name || '';
  const dbLastName = formData.lastName || user?.last_name || '';
  const fullName = (dbFirstName && dbLastName) ? `${dbFirstName} ${dbLastName}` : (user?.username || roleTitle);
  const avatarFallback = [formData.firstName, formData.lastName]
    .filter(Boolean)
    .map((name) => name.charAt(0))
    .join('')
    .toUpperCase() || (user?.username || 'U').charAt(0).toUpperCase();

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
                  {avatarFallback}
                </div>
              </div>
            </div>

            <div className="profile-info-actions">
              <div className="profile-identity">
                <div className="sh-wrapper">
                  <div className="sh-main">
                    <div className="sh-title-group">
                      <h3 className="sh-title">
                        {fullName}
                      </h3>
                      <p className="sh-subtitle">
                        {formData.email || 'No email provided'}
                      </p>
                      <span className="profile-role-badge">{roleTitle}</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="profile-card-header-actions">
                <Button onClick={() => setIsEditing(true)} variant="primary">
                  Edit Personal Info
                </Button>
                <Button onClick={() => setIsChangingPassword(true)} variant="secondary">
                  Change Password
                </Button>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION: Personal & Account Details */}
        <div className="profile-details-section">
          <div className="section-header">
            <h4>Personal &amp; Account Information</h4>
            <p>Your authentication credentials and official contact details.</p>
          </div>

          <div className="profile-info-grid">
            <div className="info-card">
              <div className="info-content">
                <label>First Name</label>
                <span className="info-value">{formData.firstName || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Last Name</label>
                <span className="info-value">{formData.lastName || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Username</label>
                <span className="info-value">{formData.username || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Email Address</label>
                <span className="info-value">{formData.email || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Contact Phone</label>
                <span className="info-value">{formData.phone || '-'}</span>
              </div>
            </div>

            <div className="info-card">
              <div className="info-content">
                <label>Account Role</label>
                <span className="info-value">
                  {roleTitle}
                </span>
              </div>
            </div>
          </div>
        </div>

      </div>

      {/* Edit Personal Info Modal */}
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
          { name: 'email', label: 'Email', type: 'email', placeholder: 'Enter email', required: true, description: 'Official email for system alerts' },
          { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: 'Enter phone number', description: 'Active mobile contact number' }
        ]}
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
