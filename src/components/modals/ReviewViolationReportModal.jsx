import React, { useState, useEffect, useCallback } from 'react';
import './ViewViolationsModal.css';
import { useToast } from '../../contexts/ToastContext';

function ReviewViolationReportModal({ show, report, loading, onClose, onSubmit }) {
  const { showToast } = useToast();
  const [reviewNotes, setReviewNotes] = useState('');
  const [action, setAction] = useState('approve');
  const [submitting, setSubmitting] = useState(false);
  const [penalty, setPenalty] = useState('');

  useEffect(() => {
    if (show) {
      setReviewNotes('');
      setAction('approve');
      setPenalty('');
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

  const handleActionSubmit = async (selectedAction) => {
    if (selectedAction === 'reject' && !reviewNotes.trim()) {
      showToast('error', 'Please provide review notes before rejecting.');
      return;
    }
    
    setAction(selectedAction);
    setSubmitting(true);
    try {
      await onSubmit(report.id, selectedAction, reviewNotes, penalty);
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

        <form className="vvm-body">
          <div className="vvm-sections-grid">
            {/* Card 1: Offender / Incident Details */}
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>Report Details</span>
              </div>
              <div className="vvm-card-body">
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                  gap: '12px',
                  background: 'transparent',
                  padding: '2px 0'
                }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Offender</span>
                    <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#390B22' }}>{report.resident_name || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Location</span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b' }}>Block {report.block || 'N/A'}, Lot {report.lot_number || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Incident Date</span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b' }}>{formatDate(report.incident_date)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Description / Remarks */}
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                </svg>
                <span>Description / Remarks</span>
              </div>
              <div className="vvm-card-body">
                <p style={{
                  margin: '0',
                  fontSize: '13.5px',
                  color: '#1e293b',
                  lineHeight: '1.5',
                  background: '#f8fafc',
                  padding: '12px 14px',
                  borderRadius: '8px',
                  border: '1px solid #f1f5f9',
                  minHeight: '75px',
                  wordBreak: 'break-word'
                }}>
                  {report.description || 'No description provided.'}
                </p>
              </div>
            </div>

            {/* Card 3: Photo Evidence / Proof */}
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="3" width="18" height="18" rx="2" ry="2"></rect>
                  <circle cx="8.5" cy="8.5" r="1.5"></circle>
                  <polyline points="21 15 16 10 5 21"></polyline>
                </svg>
                <span>Photo Evidence / Proof</span>
              </div>
              <div className="vvm-card-body" style={{ alignItems: 'center', justifyContent: 'center' }}>
                {report.image ? (
                  <div style={{
                    width: '100%',
                    background: '#f8fafc',
                    padding: '10px',
                    borderRadius: '8px',
                    border: '1px solid #f1f5f9',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <img
                      src={report.image}
                      alt="Report Evidence"
                      style={{
                        maxWidth: '220px',
                        maxHeight: '130px',
                        width: 'auto',
                        height: 'auto',
                        objectFit: 'contain',
                        borderRadius: '6px',
                        background: '#ffffff',
                        border: '1px solid #cbd5e1',
                        display: 'block'
                      }}
                    />
                    <a
                      href={report.image}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        fontSize: '11.5px',
                        fontWeight: 600,
                        color: '#2563eb',
                        textDecoration: 'none',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      🔍 Open full image in new tab
                    </a>
                  </div>
                ) : (
                  <div style={{
                    width: '100%',
                    padding: '24px 12px',
                    background: '#f8fafc',
                    borderRadius: '8px',
                    textAlign: 'center',
                    color: '#94a3b8',
                    fontSize: '13px',
                    border: '1px dashed #cbd5e1'
                  }}>
                    No image proof attached
                  </div>
                )}
              </div>
            </div>

            {/* Review Decision Card */}
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"></path>
                </svg>
                <span>Review Decision</span>
              </div>
              <div className="vvm-card-body">
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <button
                    type="button"
                    onClick={() => setAction('approve')}
                    style={{
                      padding: '11px 14px',
                      borderRadius: '8px',
                      border: action === 'approve' ? '2px solid #10b981' : '1px solid #cbd5e1',
                      background: action === 'approve' ? '#ecfdf5' : '#ffffff',
                      color: action === 'approve' ? '#065f46' : '#64748b',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      transition: 'all 0.15s ease',
                      boxShadow: action === 'approve' ? '0 2px 6px rgba(16, 185, 129, 0.2)' : 'none'
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <polyline points="20 6 9 17 4 12"></polyline>
                    </svg>
                    Approve
                  </button>
                  <button
                    type="button"
                    onClick={() => setAction('reject')}
                    style={{
                      padding: '11px 14px',
                      borderRadius: '8px',
                      border: action === 'reject' ? '2px solid #ef4444' : '1px solid #cbd5e1',
                      background: action === 'reject' ? '#fef2f2' : '#ffffff',
                      color: action === 'reject' ? '#991b1b' : '#64748b',
                      fontWeight: 700,
                      fontSize: '13px',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      transition: 'all 0.15s ease',
                      boxShadow: action === 'reject' ? '0 2px 6px rgba(239, 68, 68, 0.2)' : 'none'
                    }}
                  >
                    <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                    Reject
                  </button>
                </div>

                {action === 'approve' && (
                  <div style={{
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '6px',
                    marginTop: '2px'
                  }}>
                    <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                      Penalty Amount (₱)
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="1"
                      placeholder="Leave blank for automatic penalty calculation"
                      value={penalty}
                      onChange={(e) => setPenalty(e.target.value)}
                      disabled={submitting || loading}
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: '1px solid #cbd5e1',
                        fontFamily: 'inherit',
                        fontSize: '13.5px',
                        backgroundColor: '#ffffff',
                        color: '#0f172a'
                      }}
                    />
                    <span style={{ fontSize: '12px', color: '#64748b', lineHeight: 1.4, marginTop: '2px' }}>
                      💡 <strong>Tip:</strong> If left blank, system automatically assesses: 1st offense = Warning (₱0), 2nd = ₱500, 3rd+ = ₱1,000.
                    </span>
                  </div>
                )}

                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginTop: '2px' }}>
                  <label style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    Review Notes {action === 'reject' ? <span style={{ color: '#dc2626' }}>* (Required for Rejection)</span> : <span style={{ color: '#94a3b8', textTransform: 'none', fontWeight: 500 }}>(Optional remarks)</span>}
                  </label>
                  <textarea
                    style={{ width: '100%', minHeight: '90px', padding: '10px 12px', borderRadius: '8px', border: '1px solid #cbd5e1', fontFamily: 'inherit', fontSize: '13.5px', color: '#0f172a', resize: 'vertical' }}
                    placeholder={action === 'reject' ? "Provide reason for dismissing report (e.g., lack of clear proof, dispute already settled)..." : "Optional notes or instructions for the resident..."}
                    value={reviewNotes}
                    onChange={(e) => setReviewNotes(e.target.value)}
                    disabled={submitting || loading}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="vvm-footer" style={{ marginTop: '20px', display: 'flex', gap: '12px', justifyContent: 'center', alignItems: 'center' }}>
            <button
              type="button"
              className="vvm-btn"
              onClick={onClose}
              disabled={submitting || loading}
              style={{ background: '#f1f5f9', color: '#475569', border: '1px solid #cbd5e1' }}
            >
              Cancel
            </button>
            {action === 'reject' ? (
              <button 
                type="button" 
                className="vvm-btn reject-btn" 
                onClick={() => handleActionSubmit('reject')} 
                disabled={submitting || loading}
                style={{ minWidth: '110px' }}
              >
                {submitting ? 'Rejecting...' : 'Reject'}
              </button>
            ) : (
              <button 
                type="button" 
                className="vvm-btn primary" 
                onClick={() => handleActionSubmit('approve')} 
                disabled={submitting || loading}
                style={{ minWidth: '110px' }}
              >
                {submitting ? 'Approving...' : 'Approve'}
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}

export default ReviewViolationReportModal;
