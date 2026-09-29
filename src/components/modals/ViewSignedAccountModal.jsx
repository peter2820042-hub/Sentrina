import React, { useEffect, useCallback, useState } from 'react';
import './ViewSignedAccountModal.css';

function ViewSignedAccountModal({ show, account, onClose }) {
  const [copiedField, setCopiedField] = useState(null);

  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [show]);

  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show || !account) return null;

  // Get Initials for Profile Avatar
  const getInitials = (name) => {
    if (!name) return 'SA';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const handleCopy = (text, fieldName) => {
    if (!text || text === '-') return;
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const status = (account.status || 'unknown').toLowerCase();

  return (
    <div className="vsam-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vsam-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header Profile Section */}
        <div className="vsam-header">
          <div className="vsam-profile-box">
            <div className="vsam-avatar">
              {getInitials(account.fullName)}
            </div>
            <div className="vsam-profile-info">
              <h3>{account.fullName || 'Signed Account'}</h3>
              <div className="vsam-username-tag">@{account.username || 'username'}</div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="vsam-body">
          
          {/* Status & Registration Info Strip */}
          <div className="vsam-status-strip">
            <div className="vsam-status-group">
              <span className="vsam-strip-label">Account Status</span>
              <span className={`vsam-status-badge vsam-status-${status}`}>
                <span className="status-dot"></span>
                {status}
              </span>
            </div>
            <div className="vsam-status-group right">
              <span className="vsam-strip-label">Date Registered</span>
              <span className="vsam-strip-value">
                {account.createdAt ? new Date(account.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '-'}
              </span>
            </div>
          </div>

          {/* Account Details Grid */}
          <div className="vsam-grid">
            
            {/* Location Details */}
            <div className="vsam-card">
              <div className="vsam-card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"></path>
                  <polyline points="9 22 9 12 15 12 15 22"></polyline>
                </svg>
              </div>
              <div className="vsam-card-content">
                <span className="vsam-label">Property Location</span>
                <span className="vsam-value">
                  Block {account.block || '-'}, Lot {account.lotNumber || '-'}
                </span>
              </div>
            </div>

            {/* Email Field with Copy */}
            <div className="vsam-card clickable" onClick={() => handleCopy(account.email, 'email')}>
              <div className="vsam-card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                  <polyline points="22,6 12,13 2,6"></polyline>
                </svg>
              </div>
              <div className="vsam-card-content">
                <span className="vsam-label">Email Address</span>
                <span className="vsam-value">{account.email || '-'}</span>
              </div>
              {copiedField === 'email' && <span className="vsam-copied-tooltip">Copied!</span>}
            </div>

            {/* Phone Field with Copy */}
            <div className="vsam-card clickable" onClick={() => handleCopy(account.phone, 'phone')}>
              <div className="vsam-card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                </svg>
              </div>
              <div className="vsam-card-content">
                <span className="vsam-label">Phone Number</span>
                <span className="vsam-value">{account.phone || '-'}</span>
              </div>
              {copiedField === 'phone' && <span className="vsam-copied-tooltip">Copied!</span>}
            </div>

            {/* Registration Time Details */}
            <div className="vsam-card">
              <div className="vsam-card-icon">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
              </div>
              <div className="vsam-card-content">
                <span className="vsam-label">Registration Time</span>
                <span className="vsam-value">
                  {account.createdAt ? new Date(account.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '-'}
                </span>
              </div>
            </div>

          </div>
        </div>

        {/* Modal Footer */}
        <div className="vsam-footer">
          <button className="vsam-btn" onClick={onClose}>Close Details</button>
        </div>

      </div>
    </div>
  );
}

export default ViewSignedAccountModal;