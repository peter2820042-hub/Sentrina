import React, { useState } from 'react';
import './ReviewViolationReportModal.css';
import './SolidFormModal.css';

function ReviewViolationContent({ report, loading, onClose, onSubmit, showToast }) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [action, setAction] = useState('approve'); // 'approve' | 'reject'
  const [submitting, setSubmitting] = useState(false);
  const [penalty, setPenalty] = useState('');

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

  const status = (report.status || 'pending').toLowerCase();
  const isApproved = status.includes('verified') || status.includes('actioned') || status === 'approved';
  const isRejected = status.includes('dismissed') || status.includes('rejected');
  const isPending = !isApproved && !isRejected;

  const handleActionSubmit = async (selectedAction) => {
    if (selectedAction === 'reject' && !reviewNotes.trim()) {
      showToast('error', 'Please provide review notes before rejecting / dismissing.');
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
    <>
      <header className="vvm-header vfm-header">
        <div className="vvm-header-info">
          <h3 className="vvm-title">{report.violation_type || 'Review Violation Report'}</h3>
          <div className="vvm-ref-wrapper">
            <span className="vvm-ref-label">Ref ID:</span>
            <span className="vvm-ref-value">{report.reference_number || `VR-${report.id}`}</span>
          </div>
        </div>
      </header>

      <main className="vvm-body vfm-main">
        {/* Continuous Solid Form Fields */}
        <div className="solid-form-grid">
          <div className="solid-form-field">
            <span className="solid-form-label">Reported Category</span>
            <div className="solid-form-value" style={{ textTransform: 'capitalize', fontWeight: 700 }}>
              {report.violation_type || 'Community Infraction'}
            </div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Verification Status</span>
            <div
              className="solid-form-value"
              style={{
                textTransform: 'capitalize',
                fontWeight: 700,
                color: isApproved ? '#15803d' : isRejected ? '#b91c1c' : '#d97706'
              }}
            >
              {isApproved ? 'Verified & Actioned' : isRejected ? 'Dismissed / Rejected' : 'Pending Verification'}
            </div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Offender Name</span>
            <div className="solid-form-value highlight">{report.resident_name || 'Resident'}</div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Location (Block &amp; Lot)</span>
            <div className="solid-form-value">Block {report.block || '-'}, Lot {report.lot_number || '-'}</div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Incident Date</span>
            <div className="solid-form-value">{formatDate(report.incident_date || report.created_at)}</div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Review Status</span>
            <div className="solid-form-value" style={{ textTransform: 'capitalize' }}>{report.status || 'Pending'}</div>
          </div>

          <div className="solid-form-field solid-form-full">
            <span className="solid-form-label">Incident Description</span>
            <div className="solid-form-textarea">{report.description || 'No detailed narrative provided by the reporter.'}</div>
          </div>

          {/* Photo Evidence */}
          {report.image && (
            <div className="solid-form-field solid-form-full solid-evidence-preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="solid-form-label">Photo Evidence</span>
                <a
                  href={report.image}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '11.5px', fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}
                >
                  Open Original ↗
                </a>
              </div>
              <img src={report.image} alt="Incident Evidence" />
            </div>
          )}
        </div>

        {/* Review Action Controls */}
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <button
              type="button"
              className={`vvm-review-choice ${action === 'approve' ? 'is-selected is-approve' : ''}`}
              onClick={() => setAction('approve')}
            >
              Approve &amp; Issue Citation
            </button>

            <button
              type="button"
              className={`vvm-review-choice ${action === 'reject' ? 'is-selected is-reject' : ''}`}
              onClick={() => setAction('reject')}
            >
              Dismiss / Reject Report
            </button>
          </div>

          {action === 'approve' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="vvm-label">Penalty Amount (₱)</span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Leave blank for dynamic matrix</span>
              </div>
              <input
                className="vvm-review-input"
                type="number"
                min="0"
                step="1"
                placeholder="Auto-calculated (Minor: ₱0 / ₱500 / ₱1000 | Major: ₱5000)"
                value={penalty}
                onChange={(e) => setPenalty(e.target.value)}
                disabled={submitting || loading}
              />
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="vvm-label">
              Review Notes {action === 'reject' ? <span style={{ color: '#dc2626' }}>* (Required Reason)</span> : <span style={{ color: '#64748b', textTransform: 'none' }}>(Optional Remarks)</span>}
            </span>
            <textarea
              className="vvm-review-input vvm-review-notes"
              placeholder={action === 'reject' ? "Provide reason for dismissing report..." : "Optional remarks for homeowner..."}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              disabled={submitting || loading}
            />
          </div>
        </div>
      </main>

      {/* Identical Footer Layout matching Review Emergency */}
      <footer className="vvm-footer vfm-footer">
        <button type="button" className="vvm-btn secondary" onClick={onClose} disabled={submitting || loading}>
          Cancel
        </button>

        <div style={{ display: 'flex', gap: '8px', flex: '1 1 auto', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {action === 'reject' ? (
            <button
              type="button"
              className="vvm-btn reject-btn"
              style={{ background: '#dc2626', borderColor: '#b91c1c', color: '#ffffff', minWidth: '130px' }}
              disabled={submitting || loading}
              onClick={() => handleActionSubmit('reject')}
            >
              {submitting ? 'Dismissing...' : 'Reject Report'}
            </button>
          ) : (
            <button
              type="button"
              className="vvm-btn primary"
              style={{ background: '#2563eb', borderColor: '#1d4ed8', color: '#ffffff', minWidth: '150px' }}
              disabled={submitting || loading}
              onClick={() => handleActionSubmit('approve')}
            >
              {submitting ? 'Approving...' : 'Approve & Issue Citation'}
            </button>
          )}
        </div>
      </footer>
    </>
  );
}
// =============================================================
// MAIN UNIFIED REVIEW MODAL EXPORT
// =============================================================

export default function ReviewViolationReportModal(props) {
  const { show, onClose, ...rest } = props;
  if (!show) return null;
  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <ReviewViolationContent onClose={onClose} {...rest} />
      </div>
    </div>
  );
}

export { ReviewViolationReportModal };
