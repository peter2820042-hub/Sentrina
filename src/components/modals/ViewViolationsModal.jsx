import React, { useState } from 'react';
import './ViewViolationsModal.css';
import './SolidFormModal.css';
import './FigmaCitationForm.css';

const formatPeso = (val) => {
  const num = parseFloat(val);
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(num || 0);
};

const formatDateDefault = (dateStr) => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

function ViolationViewContent({ data: violation, peso, formatDateFn, onClose, onRefresh, showToast }) {
  const [copied, setCopied] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [reviewNotes, setReviewNotes] = useState('');
  const [showAppealBox, setShowAppealBox] = useState(false);
  const [showOtcBox, setShowOtcBox] = useState(false);
  const [showCommServiceBox, setShowCommServiceBox] = useState(false);
  const [showPromissoryBox, setShowPromissoryBox] = useState(false);

  // Form states
  const [cashTendered, setCashTendered] = useState('');
  const [serviceHours, setServiceHours] = useState('8');
  const [promissoryDate, setPromissoryDate] = useState('');
  const [promissoryReason, setPromissoryReason] = useState('');
  const [actionNotes, setActionNotes] = useState('');

  const status = (violation.status || 'pending').toLowerCase();
  const penalty = parseFloat(violation.penalty || violation.fine || 0);

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const getAuthToken = () => sessionStorage.getItem('token') || localStorage.getItem('token');

  // Appeal Review: Grant or Deny
  const handleReviewAppeal = async (decision) => {
    if (decision === 'deny' && !reviewNotes.trim()) {
      alert('Please provide review notes when denying an appeal.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/violations/${violation.id}/review-appeal`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({ decision, notes: reviewNotes.trim() })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to review appeal');
      if (showToast) showToast('success', `Appeal ${decision}ed successfully!`);
      if (onRefresh) onRefresh();
      if (onClose) onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // OTC Cash Payment Settlement
  const handlePayOtc = async () => {
    const tendered = parseFloat(cashTendered);
    if (penalty > 0 && (!tendered || tendered < penalty)) {
      alert(`Tendered amount must be at least ${peso(penalty)}`);
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/violations/${violation.id}/pay-otc`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({
          cashTendered: tendered || penalty,
          remarks: actionNotes || 'Settled over-the-counter'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to process cash settlement');
      if (showToast) showToast('success', 'Violation fine settled and marked as PAID!');
      if (onRefresh) onRefresh();
      if (onClose) onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Community Service Conversion
  const handleConvertCommService = async () => {
    const hours = parseInt(serviceHours, 10);
    if (!hours || hours <= 0) {
      alert('Please enter valid service hours.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/violations/${violation.id}/convert-community-service`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({
          serviceHours: hours,
          notes: actionNotes || `Converted to ${hours} hours community service`
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to convert to community service');
      if (showToast) showToast('success', `Converted to ${hours} hours community service.`);
      if (onRefresh) onRefresh();
      if (onClose) onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  // Promissory Note Extension
  const handlePromissoryNote = async () => {
    if (!promissoryDate) {
      alert('Please select an extended due date.');
      return;
    }
    setActionLoading(true);
    try {
      const res = await fetch(`/api/violations/${violation.id}/promissory-note`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({
          extendedDate: promissoryDate,
          reason: promissoryReason || actionNotes || 'Granted promissory note extension'
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to record promissory note');
      if (showToast) showToast('success', 'Promissory note recorded and due date extended.');
      if (onRefresh) onRefresh();
      if (onClose) onClose();
    } catch (err) {
      alert(err.message);
    } finally {
      setActionLoading(false);
    }
  };

  const isUnderAppeal = status === 'under_appeal' || violation.appealStatus === 'pending';
  const isSettledOrPaid = status === 'paid' || status === 'resolved';

  return (
    <>
      {/* 1. Header: Top bar with formal document title, reference pill, and close icon */}
      <header className="figma-citation-header">
        <div className="figma-header-left">
          <span className="figma-doc-title">Violation Citation Form</span>
          {violation.referenceNumber && (
            <button
              type="button"
              className="figma-ref-pill"
              onClick={() => handleCopyRef(violation.referenceNumber)}
              title="Click to copy reference"
            >
              REF: {violation.referenceNumber}
              {copied && <span style={{ marginLeft: '4px', color: '#16A34A', fontWeight: 800 }}>✓ Copied</span>}
            </button>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            className="figma-close-btn"
            onClick={onClose}
            aria-label="Close"
            title="Close modal"
          >
            ✕
          </button>
        )}
      </header>

      {/* 2. Sub-Header: Prominent Violation Title + Official Solid Stamp Badge */}
      <div className="figma-subheader">
        <h2 className="figma-violation-title">{violation.violationType || 'Property Infraction'}</h2>
        <span
          className={`figma-stamp-badge ${
            isSettledOrPaid
              ? 'figma-stamp-paid'
              : status === 'warning'
              ? 'figma-stamp-warning'
              : status === 'under_appeal'
              ? 'figma-stamp-appeal'
              : 'figma-stamp-unpaid'
          }`}
        >
          {isSettledOrPaid ? 'PAID' : status === 'warning' ? 'WARNING' : status === 'under_appeal' ? 'UNDER APPEAL' : 'UNPAID'}
        </span>
      </div>

      <main className="figma-citation-body">
        {/* Appeal Banner / Notification */}
        {isUnderAppeal && (
          <div style={{
            backgroundColor: '#fef3c7',
            border: '1px solid #fde68a',
            borderRadius: '6px',
            padding: '10px 14px',
            marginBottom: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '6px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.85rem', fontWeight: 700, color: '#92400e' }}>Active Appeal Under Review</span>
              <span style={{ fontSize: '0.75rem', backgroundColor: '#fbbf24', color: '#78350f', padding: '2px 8px', borderRadius: '12px', fontWeight: 600 }}>Action Required</span>
            </div>
            <div style={{ fontSize: '0.82rem', color: '#78350f', lineHeight: 1.45 }}>
              <strong>Homeowner Justification:</strong> &ldquo;{violation.appealReason || 'No appeal explanation submitted.'}&rdquo;
            </div>
          </div>
        )}

        {/* Resolved Appeal Notes */}
        {violation.appealStatus && violation.appealStatus !== 'pending' && (
          <div style={{
            backgroundColor: violation.appealStatus === 'granted' ? '#f0fdf4' : '#fef2f2',
            border: `1px solid ${violation.appealStatus === 'granted' ? '#bbf7d0' : '#fecaca'}`,
            borderRadius: '6px',
            padding: '10px 14px',
            fontSize: '0.82rem',
            marginBottom: '14px',
            color: violation.appealStatus === 'granted' ? '#166534' : '#991b1b'
          }}>
            <strong>Appeal Decision ({violation.appealStatus.toUpperCase()}):</strong> {violation.appealReviewNotes || 'No remarks provided.'}
            {violation.appealReviewedBy && <span style={{ marginLeft: '8px', opacity: 0.8 }}>— By {violation.appealReviewedBy}</span>}
          </div>
        )}

        {/* SECTION 1: Citation Details (2x2 Structured Grid) */}
        <div>
          <div className="figma-section-title">Section 1: Citation Details</div>
          <div className="figma-grid-2x2">
            <div className="figma-form-field">
              <span className="figma-field-label">Resident Name</span>
              <div className="figma-field-box">{violation.residentName || violation.resident_name || 'Resident'}</div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Location (Block &amp; Lot)</span>
              <div className="figma-field-box">Block {violation.block || '-'}, Lot {violation.lotNumber || violation.lot_number || '-'}</div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Penalty Assessment</span>
              <div className="figma-field-box penalty-highlight">
                {penalty > 0 ? peso(penalty) : '₱0.00 (Warning)'}
              </div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Offense Tier</span>
              <div className="figma-field-box">{violation.category || 'Minor'} (Offense #{violation.offenseCount || 1})</div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Date Issued</span>
              <div className="figma-field-box">{formatDateFn(violation.dateIssued || violation.created_at)}</div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Due Date</span>
              <div className="figma-field-box">{formatDateFn(violation.dueDate)}</div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Incident Report (Clean Full-width Text Area) */}
        <div>
          <div className="figma-section-title">Section 2: Incident Report</div>
          <div className="figma-textarea-box">
            {violation.description || 'No detailed incident description provided in the report.'}
          </div>
        </div>

        {/* SECTION 3: Evidence Attachment (Split Column Layout) */}
        <div>
          <div className="figma-section-title">Section 3: Evidence &amp; Remarks</div>
          <div className="figma-split-evidence">
            {/* Left: Framed Photographic Evidence */}
            <div className="figma-evidence-thumbnail">
              {violation.image ? (
                <img src={violation.image} alt="Photographic Evidence" />
              ) : (
                <div className="figma-evidence-empty">No photographic evidence attached.</div>
              )}
            </div>

            {/* Right: Incident Remarks / Resolution Panel */}
            <div className="figma-textarea-box" style={{ height: '100%', minHeight: '140px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748B' }}>Incident Remarks</span>
              <div style={{ fontSize: '0.82rem', color: '#334155', flex: 1 }}>
                {violation.resolutionNotes || violation.appealReviewNotes || 'Standard violation assessment issued. Subject to subdivision terms and regulations.'}
              </div>
              {violation.communityServiceHours && (
                <div style={{ fontSize: '0.78rem', color: '#0369A1', fontWeight: 600 }}>
                  Community Service: {violation.communityServiceHours} hrs assigned
                </div>
              )}
              {violation.promissoryExtendedDue && (
                <div style={{ fontSize: '0.78rem', color: '#6D28D9', fontWeight: 600 }}>
                  Promissory Extension: {formatDateFn(violation.promissoryExtendedDue)}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ADMIN ACTION SUB-FORMS */}
        {showAppealBox && isUnderAppeal && (
          <div style={{ marginTop: '16px', padding: '14px', border: '1px solid #e2e8f0', borderRadius: '10px', backgroundColor: '#f8fafc' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#1e293b' }}>Review Resident Appeal</h4>
            <textarea
              rows={2}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              placeholder="Enter review findings or justification..."
              style={{ width: '100%', padding: '8px', fontSize: '0.85rem', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '10px' }}
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleReviewAppeal('grant')}
                style={{ backgroundColor: '#10b981', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Grant Appeal (Waive Fine)
              </button>
              <button
                type="button"
                disabled={actionLoading}
                onClick={() => handleReviewAppeal('deny')}
                style={{ backgroundColor: '#ef4444', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Deny Appeal
              </button>
              <button
                type="button"
                onClick={() => setShowAppealBox(false)}
                style={{ backgroundColor: '#e2e8f0', color: '#475569', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {showOtcBox && !isSettledOrPaid && (
          <div style={{ marginTop: '16px', padding: '14px', border: '1px solid #cbd5e1', borderRadius: '10px', backgroundColor: '#f1f5f9' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#1e293b' }}>Process Over-the-Counter (OTC) Cash Payment</h4>
            <div style={{ display: 'flex', gap: '10px', marginBottom: '8px' }}>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Cash Tendered (₱)</label>
                <input
                  type="number"
                  min={penalty}
                  step="0.01"
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  placeholder={`Min ${penalty}`}
                  style={{ width: '100%', padding: '6px 10px', fontSize: '0.85rem', border: '1px solid #cbd5e1', borderRadius: '6px' }}
                />
              </div>
              <div style={{ flex: 1 }}>
                <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Change / Sukli</label>
                <div style={{ padding: '6px 10px', fontSize: '0.85rem', fontWeight: 700, color: '#047857', backgroundColor: '#ecfdf5', borderRadius: '6px', border: '1px solid #a7f3d0' }}>
                  {peso(Math.max(0, (parseFloat(cashTendered) || 0) - penalty))}
                </div>
              </div>
            </div>
            <input
              type="text"
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              placeholder="Official Receipt # or cashier notes..."
              style={{ width: '100%', padding: '6px 10px', fontSize: '0.85rem', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '10px' }}
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handlePayOtc}
                style={{ backgroundColor: '#059669', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Confirm Cash Settlement
              </button>
              <button
                type="button"
                onClick={() => setShowOtcBox(false)}
                style={{ backgroundColor: '#e2e8f0', color: '#475569', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {showCommServiceBox && !isSettledOrPaid && (
          <div style={{ marginTop: '16px', padding: '14px', border: '1px solid #cbd5e1', borderRadius: '10px', backgroundColor: '#f1f5f9' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#1e293b' }}>Convert Penalty to Subdivision Community Service</h4>
            <div style={{ marginBottom: '8px' }}>
              <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>Required Service Hours</label>
              <input
                type="number"
                min="1"
                value={serviceHours}
                onChange={(e) => setServiceHours(e.target.value)}
                style={{ width: '120px', padding: '6px 10px', fontSize: '0.85rem', border: '1px solid #cbd5e1', borderRadius: '6px' }}
              />
            </div>
            <textarea
              rows={2}
              value={actionNotes}
              onChange={(e) => setActionNotes(e.target.value)}
              placeholder="Task assignment (e.g. 8 hours Clubhouse & Garden cleanup)..."
              style={{ width: '100%', padding: '6px 10px', fontSize: '0.85rem', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '10px' }}
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handleConvertCommService}
                style={{ backgroundColor: '#0284c7', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Confirm Service Conversion
              </button>
              <button
                type="button"
                onClick={() => setShowCommServiceBox(false)}
                style={{ backgroundColor: '#e2e8f0', color: '#475569', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {showPromissoryBox && !isSettledOrPaid && (
          <div style={{ marginTop: '16px', padding: '14px', border: '1px solid #cbd5e1', borderRadius: '10px', backgroundColor: '#f1f5f9' }}>
            <h4 style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#1e293b' }}>Record Promissory Note &amp; Extend Due Date</h4>
            <div style={{ marginBottom: '8px' }}>
              <label style={{ fontSize: '0.75rem', color: '#64748b', display: 'block', marginBottom: '4px' }}>New Extended Due Date</label>
              <input
                type="date"
                value={promissoryDate}
                onChange={(e) => setPromissoryDate(e.target.value)}
                style={{ padding: '6px 10px', fontSize: '0.85rem', border: '1px solid #cbd5e1', borderRadius: '6px' }}
              />
            </div>
            <textarea
              rows={2}
              value={promissoryReason}
              onChange={(e) => setPromissoryReason(e.target.value)}
              placeholder="Reason for promissory note agreement..."
              style={{ width: '100%', padding: '6px 10px', fontSize: '0.85rem', border: '1px solid #cbd5e1', borderRadius: '6px', marginBottom: '10px' }}
            />
            <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
              <button
                type="button"
                disabled={actionLoading}
                onClick={handlePromissoryNote}
                style={{ backgroundColor: '#4f46e5', color: '#fff', border: 'none', padding: '6px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
              >
                Approve Promissory Extension
              </button>
              <button
                type="button"
                onClick={() => setShowPromissoryBox(false)}
                style={{ backgroundColor: '#e2e8f0', color: '#475569', border: 'none', padding: '6px 12px', borderRadius: '6px', fontSize: '0.8rem', cursor: 'pointer' }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

      </main>

      {/* 5. Footer Actions: Divided bottom action bar */}
      <footer className="figma-citation-footer">
        <div className="figma-action-group">
          {isUnderAppeal && !showAppealBox && (
            <button
              type="button"
              className="figma-btn-solid figma-btn-amber"
              onClick={() => {
                setShowAppealBox(true);
                setShowOtcBox(false);
                setShowCommServiceBox(false);
                setShowPromissoryBox(false);
              }}
            >
              Review Appeal
            </button>
          )}

          {!isSettledOrPaid && penalty > 0 && !showOtcBox && (
            <button
              type="button"
              className="figma-btn-solid figma-btn-emerald"
              onClick={() => {
                setShowOtcBox(true);
                setShowAppealBox(false);
                setShowCommServiceBox(false);
                setShowPromissoryBox(false);
              }}
            >
              Settle OTC Cash
            </button>
          )}

          {!isSettledOrPaid && penalty > 0 && !showCommServiceBox && (
            <button
              type="button"
              className="figma-btn-solid figma-btn-sky"
              onClick={() => {
                setShowCommServiceBox(true);
                setShowAppealBox(false);
                setShowOtcBox(false);
                setShowPromissoryBox(false);
              }}
            >
              Convert to Community Service
            </button>
          )}

          {!isSettledOrPaid && penalty > 0 && !showPromissoryBox && (
            <button
              type="button"
              className="figma-btn-solid figma-btn-purple"
              onClick={() => {
                setShowPromissoryBox(true);
                setShowAppealBox(false);
                setShowOtcBox(false);
                setShowCommServiceBox(false);
              }}
            >
              Promissory Note
            </button>
          )}
        </div>
      </footer>
    </>
  );
}

export default function ViewViolationsModal(props) {
  const { show, onClose, violation, data, variant, formatDate, onRefresh, showToast } = props;
  if (!show) return null;

  const targetData = violation || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="figma-citation-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="figma-citation-card" onClick={(e) => e.stopPropagation()}>
        <ViolationViewContent
          data={targetData}
          formatDateFn={formatDateFn}
          peso={peso}
          onClose={onClose}
          onRefresh={onRefresh}
          showToast={showToast}
          variant={variant}
        />
      </div>
    </div>
  );
}

export { ViewViolationsModal };
