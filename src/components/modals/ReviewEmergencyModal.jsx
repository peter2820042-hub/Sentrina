import React, { useState } from 'react';
import './ReviewEmergencyModal.css';

function ReviewEmergencyContent({ alert, onClose, onAcknowledge, onResolve }) {
  const [submittingAction, setSubmittingAction] = useState(null);

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      return (
        d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })
      );
    } catch {
      return dateStr;
    }
  };

  const status = (alert.status || 'pending').toLowerCase();
  const isResolved = status === 'resolved';
  const isAcknowledged = status === 'acknowledged';

  const handleActionClick = async (actionType) => {
    setSubmittingAction(actionType);
    try {
      if (actionType === 'acknowledge' && onAcknowledge) {
        await onAcknowledge(alert.id);
      } else if (actionType === 'resolve' && onResolve) {
        await onResolve(alert.id);
      }
      onClose();
    } finally {
      setSubmittingAction(null);
    }
  };

  return (
    <>
      <div className="vvm-header">
        <div className="vvm-header-info">
          <div className="vvm-title-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="12" height="12">
              <path d="M9 11l3 3L22 4" />
              <path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11" />
            </svg>
            <span>Emergency Dispatch &amp; Review</span>
          </div>
          <h3 className="vvm-title">{alert.title || 'Review Emergency Incident'}</h3>
          <div className="vvm-ref-wrapper">
            <span className="vvm-ref-label">Ref ID:</span>
            <span className="vvm-ref-value">EMG-{alert.id}</span>
          </div>
        </div>
      </div>

      <div className="vvm-body">
        <div className="vvm-alert-box">
          <div className="vvm-fine-details">
            <span className="vvm-fine-label">Incident Priority</span>
            <div className="vvm-fine-amount" style={{ textTransform: 'capitalize', color: '#0B2239' }}>
              {alert.priority || 'Medium'} Priority
            </div>
          </div>
          <div className={`vvm-status-pill ${isResolved ? 'vvm-status-resolved' : isAcknowledged ? 'vvm-status-unpaid' : 'vvm-status-rejected'}`}>
            <span className="vvm-status-dot"></span>
            {isResolved ? 'Resolved' : isAcknowledged ? 'Acknowledged' : 'Active'}
          </div>
        </div>

        <div className="vvm-sections-grid">
          <div className="vvm-card">
            <div className="vvm-card-header">
              <span>Report Information</span>
            </div>
            <div className="vvm-card-body">
              <div className="vvm-data-row">
                <span className="vvm-label">Reported By</span>
                <span className="vvm-value highlight">{alert.alertedBy || 'Resident'}</span>
              </div>
              <div className="vvm-data-row">
                <span className="vvm-label">Location</span>
                <span className="vvm-value">{alert.location || '-'}</span>
              </div>
              {(alert.block || alert.lotNumber) && (
                <div className="vvm-data-row">
                  <span className="vvm-label">Block &amp; Lot</span>
                  <span className="vvm-value">Block {alert.block || '-'}, Lot {alert.lotNumber || '-'}</span>
                </div>
              )}
            </div>
          </div>

          <div className="vvm-card">
            <div className="vvm-card-header">
              <span>Incident Timeline</span>
            </div>
            <div className="vvm-card-body">
              <div className="vvm-data-row">
                <span className="vvm-label">Reported At</span>
                <span className="vvm-value">{formatDate(alert.alertedAt || alert.createdAt)}</span>
              </div>
              <div className="vvm-data-row">
                <span className="vvm-label">Acknowledged</span>
                <span className="vvm-value">{alert.acknowledgedAt ? formatDate(alert.acknowledgedAt) : 'Pending Response'}</span>
              </div>
              <div className="vvm-data-row">
                <span className="vvm-label">Resolved At</span>
                <span className="vvm-value">{alert.resolvedAt ? formatDate(alert.resolvedAt) : 'In Progress / Open'}</span>
              </div>
            </div>
          </div>

          <div className="vvm-card vvm-card-full">
            <div className="vvm-card-header">
              <span>Incident Description</span>
            </div>
            <div className="vvm-card-body">
              <p className="vvm-description">{alert.description || 'No detailed description provided.'}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="vvm-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <button type="button" className="vvm-btn secondary" onClick={onClose}>
          Cancel
        </button>

        <div style={{ display: 'flex', gap: '8px', flex: '1 1 auto', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {!isAcknowledged && !isResolved && (
            <button
              type="button"
              className="vvm-btn warning"
              disabled={submittingAction !== null}
              onClick={() => handleActionClick('acknowledge')}
            >
              {submittingAction === 'acknowledge' ? 'Acknowledging...' : 'Acknowledge'}
            </button>
          )}

          {!isResolved && (
            <button
              type="button"
              className="vvm-btn primary"
              disabled={submittingAction !== null}
              onClick={() => handleActionClick('resolve')}
            >
              {submittingAction === 'resolve' ? 'Resolving...' : 'Resolve'}
            </button>
          )}

          {isResolved && (
            <span style={{ fontSize: '13px', color: '#10b981', fontWeight: '700', padding: '6px 12px' }}>
              ✓ Incident already resolved
            </span>
          )}
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-REVIEW: VIOLATION CITIZEN REPORT REVIEW
// =============================================================

export default function ReviewEmergencyModal(props) {
  const { show, onClose, ...rest } = props;
  if (!show) return null;
  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <ReviewEmergencyContent onClose={onClose} {...rest} />
      </div>
    </div>
  );
}

export { ReviewEmergencyModal };
