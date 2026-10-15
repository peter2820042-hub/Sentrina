import React, { useEffect, useCallback } from 'react';
import './ViewViolationsModal.css';

function ViewReportedViolationModal({ show, report, onClose }) {
  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show || !report) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const statusColors = {
    pending: { bg: '#fffbeb', text: '#d97706', label: 'Pending' },
    approved: { bg: '#ecfdf5', text: '#059669', label: 'Approved' },
    rejected: { bg: '#fef2f2', text: '#dc2626', label: 'Rejected' }
  };

  const status = report.status ? report.status.toLowerCase() : 'pending';
  const statusColor = statusColors[status] || statusColors.pending;

  return (
    <div className="vvm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vvm-modal" onClick={(e) => e.stopPropagation()}>
        
        <div className="vvm-header">
          <div className="vvm-header-info">
            <div className="vvm-title-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              <span>View Report</span>
            </div>
            <h3 className="vvm-title">{report.violation_type || 'Violation Report'}</h3>
            <div className="vvm-ref-wrapper">
              <span className="vvm-ref-label">Ref:</span>
              <span className="vvm-ref-value">{report.reference_number || `VR - ${String(report.id).padStart(2, '0')}`}</span>
            </div>
          </div>
          <button className="vvm-close" onClick={onClose} type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <div className="vvm-body">
          <div className="vvm-alert-box" style={{ marginBottom: '20px' }}>
            <div className="vvm-fine-details">
              <span className="vvm-fine-label">Current Status</span>
              <div className="vvm-fine-amount" style={{ fontSize: '1.2rem' }}>
                {statusColor.label}
              </div>
            </div>
            <div className={`vvm-status-pill`} style={{ backgroundColor: statusColor.bg, color: statusColor.text }}>
              <span className="vvm-status-dot" style={{ backgroundColor: statusColor.text }}></span>
              {statusColor.label}
            </div>
          </div>

          <div className="vvm-sections-grid">
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>Report Details</span>
              </div>
              <div className="vvm-card-body">
                <div className="vvm-data-row">
                  <span className="vvm-label">Offender</span>
                  <span className="vvm-value highlight">{report.resident_name || 'N/A'}</span>
                </div>
                <div className="vvm-data-row">
                  <span className="vvm-label">Location</span>
                  <span className="vvm-value">Block {report.block || 'N/A'}, Lot {report.lot_number || 'N/A'}</span>
                </div>
                <div className="vvm-data-row">
                  <span className="vvm-label">Incident Date</span>
                  <span className="vvm-value">{formatDate(report.incident_date)}</span>
                </div>
                <div className="vvm-data-row">
                  <span className="vvm-label">Submitted On</span>
                  <span className="vvm-value">{formatDate(report.created_at)}</span>
                </div>
                <div className="vvm-data-block">
                  <span className="vvm-label">Description</span>
                  <p className="vvm-description">{report.description || 'No description provided.'}</p>
                </div>
                {report.image && (
                  <div className="vvm-data-block">
                    <span className="vvm-label">Evidence</span>
                    <img src={report.image} alt="Evidence" style={{maxWidth: '100%', borderRadius: '4px', marginTop: '5px', border: '1px solid #e5e7eb'}} />
                  </div>
                )}
              </div>
            </div>
          </div>

          {status !== 'pending' && (
            <div className="vvm-card" style={{ marginTop: '20px' }}>
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                <span>Review Information</span>
              </div>
              <div className="vvm-card-body">
                <div className="vvm-data-row">
                  <span className="vvm-label">Reviewed By</span>
                  <span className="vvm-value">{report.reviewed_by || 'Unknown'}</span>
                </div>
                <div className="vvm-data-row">
                  <span className="vvm-label">Review Date</span>
                  <span className="vvm-value">{formatDate(report.reviewed_at)}</span>
                </div>
                <div className="vvm-data-block">
                  <span className="vvm-label">Review Notes</span>
                  <p className="vvm-description" style={{ fontStyle: 'italic', color: '#4b5563' }}>
                    "{report.review_notes || 'No review notes provided.'}"
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="vvm-footer" style={{ marginTop: '20px', justifyContent: 'flex-end' }}>
            <button type="button" className="vvm-btn primary" onClick={onClose}>
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ViewReportedViolationModal;

