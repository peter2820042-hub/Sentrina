import React, { useState } from 'react';
import './AppealModal.css';
import './FigmaCitationForm.css';

export default function AppealModal({ isOpen, onClose, violation, onAppealSuccess }) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!isOpen || !violation) return null;

  const penaltyAmount = Number(violation.penalty || violation.fine || 0);
  const refNumber = violation.referenceNumber || `V - ${violation.id}`;

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!reason.trim()) {
      setError('Please provide a detailed justification or reason for your appeal.');
      return;
    }

    try {
      setSubmitting(true);
      setError(null);

      const token = sessionStorage.getItem('token') || localStorage.getItem('token');
      const response = await fetch(`/api/violations/${violation.id}/appeal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ reason: reason.trim() })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to submit appeal');
      }

      if (onAppealSuccess) {
        onAppealSuccess(data);
      }
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="figma-citation-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div
        className="figma-citation-card"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '600px' }}
      >
        {/* 1. Header: Top bar with formal document title, reference pill, and close icon */}
        <header className="figma-citation-header">
          <div className="figma-header-left">
            <span className="figma-doc-title">Administrative Appeal Form</span>
            <button
              type="button"
              className="figma-ref-pill"
              onClick={() => handleCopyRef(refNumber)}
              title="Click to copy reference"
            >
              REF: {refNumber}
              {copied && <span style={{ marginLeft: '4px', color: '#16A34A', fontWeight: 800 }}>✓ Copied</span>}
            </button>
          </div>
          <button
            type="button"
            className="figma-close-btn"
            onClick={onClose}
            aria-label="Close"
            title="Close modal"
          >
            ✕
          </button>
        </header>

        {/* 2. Sub-Header: Prominent Violation Title + Official Solid Stamp Badge */}
        <div className="figma-subheader">
          <div>
            <h2 className="figma-violation-title">{violation.violationType || 'Policy Infraction'}</h2>
            <p style={{ margin: '2px 0 0 0', fontSize: '0.78rem', color: '#64748b' }}>
              HOA Compliance &amp; Grievance Review Petition
            </p>
          </div>
          <span className="figma-stamp-badge figma-stamp-appeal">
            APPEAL FILING
          </span>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <main className="figma-citation-body">
            {error && (
              <div style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '6px',
                padding: '10px 14px',
                fontSize: '0.82rem',
                color: '#dc2626',
                lineHeight: 1.45
              }}>
                {error}
              </div>
            )}

            {/* SECTION 1: Citation Details Overview (2x2 Structured Grid) */}
            <div>
              <div className="figma-section-title">Section 1: Citation Overview</div>
              <div className="figma-grid-2x2">
                <div className="figma-form-field">
                  <span className="figma-field-label">Unit Location</span>
                  <div className="figma-field-box">
                    Block {violation.block || '-'}, Lot {violation.lotNumber || violation.lot_number || '-'}
                  </div>
                </div>

                <div className="figma-form-field">
                  <span className="figma-field-label">Assessed Penalty</span>
                  <div className="figma-field-box penalty-highlight">
                    {penaltyAmount > 0 ? `₱${penaltyAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}` : '₱0.00 (Warning)'}
                  </div>
                </div>

                <div className="figma-form-field">
                  <span className="figma-field-label">Offense Tier</span>
                  <div className="figma-field-box">
                    {Number(violation.offenseCount) === 1 ? '1st Offense (Warning)' : Number(violation.offenseCount) === 2 ? '2nd Offense' : Number(violation.offenseCount) >= 3 ? `${violation.offenseCount}rd+ Offense` : '1st Offense'}
                  </div>
                </div>

                <div className="figma-form-field">
                  <span className="figma-field-label">Appeal Eligibility</span>
                  <div className="figma-field-box" style={{ color: '#d97706', fontWeight: 700 }}>
                    Active 3-Day Window
                  </div>
                </div>
              </div>
            </div>

            {/* SECTION 2: Grounds for Appeal & Counter-Justification */}
            <div>
              <div className="figma-section-title">Section 2: Grounds for Appeal &amp; Justification</div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <textarea
                  rows={4}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="State your counter-justification clearly (e.g., vehicle belonged to an emergency contractor, obstruction removed within 15 minutes, incorrect unit identified, medical situation)..."
                  className="figma-textarea-box"
                  style={{
                    width: '100%',
                    minHeight: '110px',
                    lineHeight: '1.45',
                    fontFamily: 'inherit',
                    fontSize: '0.85rem'
                  }}
                  required
                />
                <p style={{ margin: '2px 0 0 0', fontSize: '0.74rem', color: '#64748b', lineHeight: 1.4 }}>
                  Submitting this appeal places the citation in <strong>Under Appeal</strong> status and pauses overdue escalation while pending HOA board review.
                </p>
              </div>
            </div>
          </main>

          {/* Modal Footer Actions */}
          <footer className="figma-citation-footer" style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              className="vvm-btn secondary"
              onClick={onClose}
              disabled={submitting}
              style={{ padding: '8px 18px', borderRadius: '6px', fontSize: '13px', fontWeight: 600 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="figma-btn-solid figma-btn-emerald"
              style={{
                padding: '9px 22px',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: 700,
                cursor: submitting ? 'not-allowed' : 'pointer'
              }}
            >
              {submitting ? 'Submitting Petition...' : 'Submit Official Appeal'}
            </button>
          </footer>
        </form>
      </div>
    </div>
  );
}
