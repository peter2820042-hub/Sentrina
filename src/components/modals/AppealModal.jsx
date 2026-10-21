import React, { useState } from 'react';
import './UnifiedCreateModal.css';
import './UnifiedViewModal.css';

export default function AppealModal({ isOpen, onClose, violation, onAppealSuccess }) {
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen || !violation) return null;

  const penaltyAmount = Number(violation.penalty || violation.fine || 0);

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
    <div className="cbm-modal-overlay" onClick={onClose}>
      <div
        className="cbm-modal"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '540px' }}
      >
        {/* Modal Header */}
        <div className="cbm-modal-header">
          <div className="cbm-header-title-wrap">
            <span className="vbm-badge-type" style={{ color: '#fbbf24', letterSpacing: '0.08em' }}>
              ADMINISTRATIVE RECOURSE
            </span>
            <h3 className="cbm-modal-title" style={{ fontSize: '1.2rem', marginTop: '2px' }}>
              File an Appeal: {violation.referenceNumber || `V - ${violation.id}`}
            </h3>
            <p className="cbm-modal-subtitle" style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '3px' }}>
              Submit your counter-justification to the HOA Grievance & Compliance Committee
            </p>
          </div>
          <button
            className="vbm-close"
            onClick={onClose}
            type="button"
            aria-label="Close"
            title="Close modal"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Body / Form */}
        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0 }}>
          <div className="cbm-modal-body" style={{ padding: '22px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {error && (
              <div style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                borderRadius: '8px',
                padding: '10px 14px',
                fontSize: '0.82rem',
                color: '#dc2626',
                lineHeight: 1.45
              }}>
                {error}
              </div>
            )}

            {/* Citation Details Card */}
            <div className="vbm-card" style={{ border: '1px solid #e2e8f0', borderRadius: '10px', overflow: 'hidden' }}>
              <div className="vbm-card-header" style={{ background: '#f8fafc', padding: '10px 16px', borderBottom: '1px solid #e2e8f0', fontSize: '0.78rem', fontWeight: '700', color: '#475569', textTransform: 'uppercase' }}>
                <span>Citation Overview</span>
              </div>
              <div className="vbm-card-body" style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div className="vbm-data-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="vbm-label" style={{ color: '#64748b', fontSize: '0.82rem' }}>Violation Type:</span>
                  <span className="vbm-value highlight" style={{ fontWeight: '600', color: '#0B2239', fontSize: '0.84rem' }}>
                    {violation.violationType || 'General Policy Violation'}
                  </span>
                </div>
                <div className="vbm-data-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="vbm-label" style={{ color: '#64748b', fontSize: '0.82rem' }}>Assessed Penalty:</span>
                  <span className="vbm-value" style={{ fontWeight: '700', color: penaltyAmount > 0 ? '#dc2626' : '#16a34a', fontSize: '0.88rem' }}>
                    {penaltyAmount > 0 ? `₱${penaltyAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })}` : '₱0.00 (Warning)'}
                  </span>
                </div>
                <div className="vbm-data-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="vbm-label" style={{ color: '#64748b', fontSize: '0.82rem' }}>Appeal Eligibility:</span>
                  <span style={{ fontSize: '0.82rem', fontWeight: '600', color: '#d97706' }}>
                    Active 3-Day Window
                  </span>
                </div>
              </div>
            </div>

            {/* Textarea Field */}
            <div className="cbm-form-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <label style={{ fontSize: '0.83rem', fontWeight: '600', color: '#334155' }}>
                Grounds for Appeal / Justification <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <textarea
                rows={4}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="State your reason clearly (e.g., vehicle belonged to an emergency contractor, obstruction removed within 15 minutes, incorrect unit identified, medical situation)..."
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1.5px solid #cbd5e1',
                  fontSize: '0.84rem',
                  fontFamily: 'inherit',
                  color: '#0f172a',
                  outline: 'none',
                  resize: 'none',
                  lineHeight: '1.45',
                  transition: 'border-color 0.15s ease'
                }}
                onFocus={(e) => e.target.style.borderColor = '#0B2239'}
                onBlur={(e) => e.target.style.borderColor = '#cbd5e1'}
                required
              />
              <p style={{ margin: 0, fontSize: '0.74rem', color: '#64748b', lineHeight: 1.4 }}>
                Submitting this appeal places the citation in <strong>Under Appeal</strong> status and pauses overdue escalation while pending HOA board review.
              </p>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="cbm-modal-footer" style={{
            padding: '14px 24px',
            background: '#f8fafc',
            borderTop: '1px solid #e2e8f0',
            display: 'flex',
            justifyContent: 'flex-end',
            gap: '10px'
          }}>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              style={{
                padding: '9px 18px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#475569',
                fontSize: '0.84rem',
                fontWeight: '600',
                cursor: submitting ? 'not-allowed' : 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              style={{
                padding: '9px 20px',
                borderRadius: '8px',
                border: 'none',
                background: '#0B2239',
                color: '#ffffff',
                fontSize: '0.84rem',
                fontWeight: '700',
                cursor: submitting ? 'not-allowed' : 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 4px rgba(11, 34, 57, 0.2)'
              }}
            >
              {submitting ? 'Submitting...' : 'Submit Appeal to Admin'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
