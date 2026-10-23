import React, { useState } from 'react';
import './ViewViolationsModal.css';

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
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">VIOLATION CITATION</span>
          <h3 className="vvm-title">{violation.violationType || 'Notice of Violation'}</h3>
          {violation.referenceNumber && (
            <div className="vbm-ref-wrapper" onClick={() => handleCopyRef(violation.referenceNumber)} title="Click to copy citation reference">
              <span>Ref: {violation.referenceNumber}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
              </svg>
              {copied && <span className="vbm-copied-toast">Copied!</span>}
            </div>
          )}
        </div>
      
        {onClose && (
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close" title="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}
      </div>

      <div className="vbm-body">
        {/* Fine Box Banner */}
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Penalty Assessment ({violation.category || 'Minor'} • Offense #{violation.offenseCount || 1})</span>
            <div className="vbm-hero-amount">
              {penalty > 0 ? peso(penalty) : <span style={{ color: '#d97706', fontWeight: 800 }}>Warning</span>}
            </div>
          </div>
          <div className={`vbm-status-pill vbm-status-${status}`}>
            <span className="vbm-status-dot"></span>
            {status}
          </div>
        </div>

        {/* Appeal Banner / Notification */}
        {isUnderAppeal && (
          <div style={{
            backgroundColor: '#fef3c7',
            border: '1px solid #fde68a',
            borderRadius: '10px',
            padding: '12px 16px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px'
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
            borderRadius: '10px',
            padding: '10px 14px',
            fontSize: '0.82rem',
            color: violation.appealStatus === 'granted' ? '#166534' : '#991b1b'
          }}>
            <strong>Appeal Decision ({violation.appealStatus.toUpperCase()}):</strong> {violation.appealReviewNotes || 'No remarks provided.'}
            {violation.appealReviewedBy && <span style={{ marginLeft: '8px', opacity: 0.8 }}>— By {violation.appealReviewedBy}</span>}
          </div>
        )}

        {/* 2-Column Responsive Information Grid */}
        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Resident &amp; Property</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Homeowner Name</span>
                <span className="vbm-value highlight">{violation.residentName || violation.resident_name || 'Resident'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Block &amp; Lot</span>
                <span className="vbm-value">Block {violation.block || '-'}, Lot {violation.lotNumber || violation.lot_number || '-'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Offense Tier</span>
                <span className="vbm-value">{violation.category || 'Minor'} (Count: {violation.offenseCount || 1})</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Notice Timeline</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Date Issued</span>
                <span className="vbm-value">{formatDateFn(violation.dateIssued || violation.created_at)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Due Date</span>
                <span className="vbm-value">{formatDateFn(violation.dueDate)}</span>
              </div>
              {violation.appealDeadline && (
                <div className="vbm-data-row">
                  <span className="vbm-label">Appeal Window</span>
                  <span className="vbm-value" style={{ color: new Date() > new Date(violation.appealDeadline) ? '#9ca3af' : '#2563eb', fontWeight: 600 }}>
                    {formatDateFn(violation.appealDeadline)}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Incident Notes &amp; Description</span>
            </div>
            <div className="vbm-card-body">
              <p className="vvm-description">{violation.description || 'No detailed incident description provided.'}</p>
            </div>
          </div>

          {/* Photo Evidence Preview */}
          {violation.image && (
            <div className="vbm-card vvm-card-full">
              <div className="vbm-card-header">
                <span>Photographic Evidence</span>
              </div>
              <div className="vbm-card-body" style={{ textAlign: 'center', padding: '12px' }}>
                <img
                  src={violation.image}
                  alt="Violation Evidence"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '260px',
                    borderRadius: '8px',
                    objectFit: 'contain',
                    border: '1px solid #e5e7eb'
                  }}
                />
              </div>
            </div>
          )}

          {/* Resolution / Settlement Details if already resolved */}
          {violation.resolutionType && (
            <div className="vbm-card vvm-card-full" style={{ backgroundColor: '#f8fafc' }}>
              <div className="vbm-card-header">
                <span>Resolution Audit Info</span>
              </div>
              <div className="vbm-card-body">
                <div className="vbm-data-row">
                  <span className="vbm-label">Resolution Mechanism</span>
                  <span className="vbm-value" style={{ textTransform: 'capitalize', fontWeight: 700 }}>
                    {violation.resolutionType.replace(/_/g, ' ')}
                  </span>
                </div>
                {violation.communityServiceHours && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Community Service</span>
                    <span className="vbm-value">{violation.communityServiceHours} Hours Assigned</span>
                  </div>
                )}
                {violation.promissoryExtendedDue && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Promissory Due Date</span>
                    <span className="vbm-value">{formatDateFn(violation.promissoryExtendedDue)}</span>
                  </div>
                )}
                {violation.resolutionNotes && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Audit Notes</span>
                    <span className="vbm-value">{violation.resolutionNotes}</span>
                  </div>
                )}
              </div>
            </div>
          )}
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

        {/* ACTION BAR BUTTONS */}
        <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #e2e8f0', display: 'flex', flexWrap: 'wrap', gap: '8px', justifyContent: 'flex-end' }}>
          {isUnderAppeal && !showAppealBox && (
            <button
              type="button"
              onClick={() => {
                setShowAppealBox(true);
                setShowOtcBox(false);
                setShowCommServiceBox(false);
                setShowPromissoryBox(false);
              }}
              style={{ backgroundColor: '#f59e0b', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Review Appeal
            </button>
          )}

          {!isSettledOrPaid && penalty > 0 && !showOtcBox && (
            <button
              type="button"
              onClick={() => {
                setShowOtcBox(true);
                setShowAppealBox(false);
                setShowCommServiceBox(false);
                setShowPromissoryBox(false);
              }}
              style={{ backgroundColor: '#059669', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Settle OTC Cash
            </button>
          )}

          {!isSettledOrPaid && penalty > 0 && !showCommServiceBox && (
            <button
              type="button"
              onClick={() => {
                setShowCommServiceBox(true);
                setShowAppealBox(false);
                setShowOtcBox(false);
                setShowPromissoryBox(false);
              }}
              style={{ backgroundColor: '#0284c7', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Convert to Community Service
            </button>
          )}

          {!isSettledOrPaid && penalty > 0 && !showPromissoryBox && (
            <button
              type="button"
              onClick={() => {
                setShowPromissoryBox(true);
                setShowAppealBox(false);
                setShowOtcBox(false);
                setShowCommServiceBox(false);
              }}
              style={{ backgroundColor: '#4f46e5', color: '#fff', border: 'none', padding: '7px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
            >
              Promissory Note
            </button>
          )}

          <button
            type="button"
            onClick={onClose}
            style={{ backgroundColor: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1', padding: '7px 14px', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
          >
            Close
          </button>
        </div>
      </div>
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
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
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
