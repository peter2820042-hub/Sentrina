import React, { useState, useEffect } from 'react';
import './ViewAuditLogsModal.css';

function ViewAuditLogsModal({ show, log, variant = 'admin', formatTimestamp, onClose }) {
  const [copied, setCopied] = useState(false);

  const handleEscape = (e) => {
    if (e.key === 'Escape') onClose();
  };

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show || !log) return null;

  const formatTimestampFn =
    formatTimestamp ||
    ((timestamp) => {
      if (!timestamp) return 'N/A';
      try {
        const date = timestamp.includes(' ')
          ? new Date(timestamp.replace(' ', 'T'))
          : new Date(timestamp);
        return date.toLocaleString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        });
      } catch {
        return timestamp;
      }
    });

  const handleCopyId = (id) => {
    if (!id) return;
    navigator.clipboard.writeText(id);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const status = (log.status || 'default').toLowerCase();

  return (
    <div className="valm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="valm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header Section */}
        <div className="valm-header">
          <div className="valm-header-info">
            <div className="valm-title-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
                <polyline points="10 9 9 9 8 9" />
              </svg>
              <span>System Log</span>
            </div>
            <h3 className="valm-title">Audit Log Details</h3>
            <div className="valm-id-chip" onClick={() => handleCopyId(log.id)}>
              <span>Log #{log.id || 'N/A'}</span>
              <svg className="valm-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect>
                <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path>
              </svg>
              {copied && <span className="valm-copied">Copied!</span>}
            </div>
          </div>
          <button className="valm-close" onClick={onClose} type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="valm-body">
          
          {/* Action & Status Banner */}
          <div className="valm-action-banner">
            <div className="valm-action-group">
              <span className="valm-label">Action Performed</span>
              <span className="valm-action-title">{log.action || 'N/A'}</span>
            </div>
            <span className={`valm-badge valm-badge-${status}`}>
              <span className="valm-badge-dot"></span>
              {log.status || 'N/A'}
            </span>
          </div>

          {/* Details Grid */}
          <div className="valm-sections-grid">
            
            {/* Log Info Card */}
            <div className="valm-card">
              <div className="valm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <circle cx="12" cy="12" r="10"></circle>
                  <polyline points="12 6 12 12 16 14"></polyline>
                </svg>
                <span>Log Information</span>
              </div>
              <div className="valm-card-body">
                <div className="valm-data-row">
                  <span className="valm-label">Timestamp</span>
                  <span className="valm-value">{formatTimestampFn(log.timestamp)}</span>
                </div>
                <div className="valm-data-row">
                  <span className="valm-label">Module Target</span>
                  <span className="valm-value">{log.module || 'N/A'}</span>
                </div>
              </div>
            </div>

            {/* User Card */}
            <div className="valm-card">
              <div className="valm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>User / Initiator</span>
              </div>
              <div className="valm-card-body">
                <div className="valm-data-row">
                  <span className="valm-label">User Name</span>
                  <span className="valm-value highlight">{log.user || 'N/A'}</span>
                </div>
                <div className="valm-data-row">
                  <span className="valm-label">User Role</span>
                  <span className="valm-role-tag">{log.userRole || 'N/A'}</span>
                </div>
              </div>
            </div>

          </div>

          {/* Description Block */}
          <div className="valm-desc-section">
            <span className="valm-label">Log Description</span>
            <div className="valm-desc-box">
              {log.description || 'No additional description provided for this log entry.'}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

export default ViewAuditLogsModal;
