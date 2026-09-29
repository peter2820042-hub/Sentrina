import React, { useState, useEffect, useCallback } from 'react';
import './ViewViolationsModal.css';
import { useToast } from '../../contexts/ToastContext';

function ReviewViolationReportModal({ show, report, loading, onClose, onSubmit }) {
  const { showToast } = useToast();
  const [reviewNotes, setReviewNotes] = useState('');
  const [action, setAction] = useState('approve');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (show) {
      setReviewNotes('');
      setAction('approve');
    }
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

  if (!show || !report) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (action === 'reject' && !reviewNotes.trim()) {
      showToast('error', 'Please provide review notes before rejecting.');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(report.id, action, reviewNotes);
    } finally {
      setSubmitting(false);
    }
  };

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
              <span>Review Report</span>
            </div>
            <h3 className="vvm-title">{report.violation_type || 'Violation Report'}</h3>
            <div className="vvm-ref-wrapper">
              <span className="vvm-ref-label">Ref:</span>
              <span className="vvm-ref-value">{report.reference_number || `VR - ${report.id}`}</span>
            </div>
          </div>
          <button className="vvm-close" onClick={onClose} type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="vvm-body">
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

          <div className="vvm-card" style={{ marginTop: '20px' }}>
             <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M12 20h9"></path>
                  <path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"></path>
                </svg>
                <span>Action & Notes</span>
             </div>
             <div className="vvm-card-body" style={{ gap: '15px' }}>
                <div style={{ display: 'flex', gap: '20px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 500 }}>
                    <input type="radio" name="action" value="approve" checked={action === 'approve'} onChange={(e) => setAction(e.target.value)} style={{ width: '16px', height: '16px', accentColor: '#059669' }} />
                    Approve as Official Violation
                  </label>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#dc2626', cursor: 'pointer', fontWeight: 500 }}>
                    <input type="radio" name="action" value="reject" checked={action === 'reject'} onChange={(e) => setAction(e.target.value)} style={{ width: '16px', height: '16px', accentColor: '#dc2626' }} />
                    Reject Report
                  </label>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  <label style={{ fontSize: '13px', fontWeight: 600, color: '#4b5563' }}>
                    Review Notes {action === 'reject' && <span style={{color: '#dc2626'}}>*</span>}
                  </label>
                  <textarea
                    style={{ width: '100%', minHeight: '80px', padding: '10px', borderRadius: '6px', border: '1px solid #d1d5db', fontFamily: 'inherit', fontSize: '14px', resize: 'vertical' }}
                    placeholder={action === 'approve' ? 'Optional notes for the homeowner...' : 'Please provide a reason for rejection...'}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    disabled={submitting || loading}
                    required={action === 'reject'}
                  />
                </div>
             </div>
          </div>

          <div className="vvm-footer" style={{ marginTop: '20px' }}>
            <button type="button" className="vvm-btn warning" onClick={onClose} disabled={submitting || loading} style={{ background: 'transparent', color: '#6b7280', border: '1px solid #d1d5db' }}>
              Cancel
            </button>
            <button type="submit" className={`vvm-btn ${action === 'reject' ? 'reject-btn' : 'primary'}`} disabled={submitting || loading}>
              {submitting || loading ? 'Processing...' : (action === 'approve' ? 'Approve Report' : 'Reject Report')}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReviewViolationReportModal;
