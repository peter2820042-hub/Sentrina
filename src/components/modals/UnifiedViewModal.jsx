import React, { useCallback, useEffect, useState } from 'react';
import './UnifiedViewModal.css';

// -------------------------------------------------------------
// Universal Currency and Date Formatters
// -------------------------------------------------------------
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

const getMethodDisplayName = (method) => {
  if (!method) return '-';
  const m = method.toLowerCase();
  if (m.includes('gcash')) return 'GCash';
  if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
  if (m.includes('card')) return 'Credit / Debit Card';
  if (m.includes('cash')) return 'Cash Payment';
  return method;
};

// =============================================================
// SUB-VIEW 1: BILL / STATEMENT OF ACCOUNT
// =============================================================
function BillViewContent({ data: bill, payment, formatDateFn, peso, onClose, onMarkAsPaid, variant }) {
  const [copied, setCopied] = useState(false);
  const status = (bill.status || 'pending').toLowerCase();
  const isUnpaid = status !== 'paid' && status !== 'approved';
  const hasPayment = payment && (payment.status === 'paid' || payment.status === 'rejected');
  const paymentStatus = payment?.status ? payment.status.toLowerCase() : null;

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      {/* Enterprise Header */}
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">STATEMENT OF ACCOUNT</span>
          <h3 className="vvm-title">{bill.billType || 'Monthly HOA Assessment'}</h3>
          <div className="vbm-ref-wrapper" onClick={() => handleCopyRef(bill.billReference)} title="Click to copy reference">
            <span>Ref: {bill.billReference || 'N/A'}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
              <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
            </svg>
            {copied && <span className="vbm-copied-toast">Copied!</span>}
          </div>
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
        {/* Hero Amount Banner */}
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Total Amount Due</span>
            <div className="vbm-hero-amount">{peso(bill.amount)}</div>
          </div>
          <div className={`vbm-status-pill vbm-status-${status}`}>
            <span className="vbm-status-dot"></span>
            {status === 'paid' && '✓ '}
            {status}
          </div>
        </div>

        {/* 2-Column Responsive Information Grid */}
        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Homeowner Details</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Recipient</span>
                <span className="vbm-value highlight">{bill.recipientName || 'Resident'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Property Location</span>
                <span className="vbm-value">
                  {bill.block && bill.lotNumber ? `Block ${bill.block}, Lot ${bill.lotNumber}` : bill.block ? `Block ${bill.block}` : '-'}
                </span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Billing Schedule</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Billing Period</span>
                <span className="vbm-value">{bill.billingPeriod || bill.period || '-'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Issued Date</span>
                <span className="vbm-value">{formatDateFn(bill.dateIssued)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Due Date</span>
                <span className="vbm-value" style={{ color: status === 'overdue' ? '#dc2626' : 'inherit', fontWeight: status === 'overdue' ? 800 : 600 }}>
                  {formatDateFn(bill.dueDate)}
                </span>
              </div>
            </div>
          </div>
        </div>

        {hasPayment && (
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Payment Gateway Verification</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Method</span>
                <span className="vbm-value">{payment.paymentMethod || bill.paymentMethod || 'N/A'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Date Verified</span>
                <span className="vbm-value">{payment.paymentDate || bill.datePaid ? formatDateFn(payment.paymentDate || bill.datePaid) : 'N/A'}</span>
              </div>
              {payment.paymongoNetAmount && (
                <div className="vbm-data-row">
                  <span className="vbm-label">Net Received</span>
                  <span className="vbm-value highlight">{peso(payment.paymongoNetAmount)}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Admin / Staff Process Cash Payment Action Button */}
      {isUnpaid && onMarkAsPaid && (
        <div className="vbm-footer" style={{ padding: '16px 24px', background: '#f8fafc', borderTop: '1px solid #e2e8f0', display: 'flex', justifyContent: 'center', gap: '10px' }}>
          <button
            type="button"
            className="btn btn-primary"
            style={{
              padding: '10px 22px',
              background: '#2563eb',
              borderColor: '#2563eb',
              borderRadius: '9px',
              fontSize: '13.5px',
              fontWeight: '700',
              color: '#ffffff',
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 6px rgba(11, 34, 57, 0.15)'
            }}
            onClick={() => onMarkAsPaid(bill)}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" width="16" height="16">
              <rect x="2" y="5" width="20" height="14" rx="2" />
              <line x1="2" y1="10" x2="22" y2="10" />
            </svg>
            <span>Pay</span>
          </button>
        </div>
      )}
    </>
  );
}

// =============================================================
// SUB-VIEW 2: PAYMENT RECEIPT & AUDIT
// =============================================================
function PaymentViewContent({ data: payment, peso, formatDateFn , onClose}) {
  const [copied, setCopied] = useState(false);
  const status = (payment.status || 'default').toLowerCase();
  const isPaid = status === 'paid' || status === 'approved';
  const isRejected = status === 'rejected';

  const refCode = payment.paymongoReferenceNumber || payment.paymentReference || `P-${payment.id}`;

  const handleCopyRef = () => {
    navigator.clipboard.writeText(refCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">OFFICIAL RECEIPT</span>
          <h3 className="vvm-title">{isPaid ? 'Payment Received' : isRejected ? 'Payment Cancelled' : 'Payment Processing'}</h3>
          <div className="vbm-ref-wrapper" onClick={handleCopyRef} title="Click to copy receipt code">
            <span>Ref: {refCode}</span>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
              <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
              <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
            </svg>
            {copied && <span className="vbm-copied-toast">Copied!</span>}
          </div>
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
        {/* Receipt Amount Header */}
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Amount Confirmed</span>
            <div className="vbm-hero-amount" style={{ color: isPaid ? '#059669' : '#2563eb' }}>
              {peso(payment.amount || payment.netAmount)}
            </div>
          </div>
          <div className={`vbm-status-pill vbm-status-${isPaid ? 'paid' : isRejected ? 'rejected' : 'pending'}`}>
            <span className="vbm-status-dot"></span>
            {isPaid ? '✓ Verified' : isRejected ? 'Failed' : 'Processing'}
          </div>
        </div>

        {/* Breakdown Card */}
        <div className="vbm-card">
          <div className="vbm-card-header">
            <span>Transaction Breakdown</span>
          </div>
          <div className="vbm-card-body">
            <div className="vbm-data-row">
              <span className="vbm-label">Payer / Resident</span>
              <span className="vbm-value highlight">{payment.residentName || payment.payerName || 'Homeowner'}</span>
            </div>
            <div className="vbm-data-row">
              <span className="vbm-label">Payment Channel</span>
              <span className="vbm-value">{getMethodDisplayName(payment.paymentMethod)}</span>
            </div>
            <div className="vbm-data-row">
              <span className="vbm-label">Transaction Date</span>
              <span className="vbm-value">{formatDateFn(payment.paymentDate || payment.createdAt)}</span>
            </div>
            {(payment.billReference || payment.itemReference) && (
              <div className="vbm-data-row">
                <span className="vbm-label">Associated Bill Reference</span>
                <span className="vbm-value" style={{ fontFamily: 'JetBrains Mono, monospace' }}>{payment.billReference || payment.itemReference}</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 3: VIOLATION TICKET & MEDIATION
// =============================================================
function ViolationViewContent({ data: violation, peso, formatDateFn , onClose}) {
  const [copied, setCopied] = useState(false);
  const status = (violation.status || 'pending').toLowerCase();
  const penalty = parseFloat(violation.penalty || violation.fine || 0);

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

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
        )}</div>

      <div className="vbm-body">
        {/* Fine Box Banner */}
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Penalty Assessment</span>
            <div className="vbm-hero-amount">
              {penalty > 0 ? peso(penalty) : <span style={{ color: '#d97706', fontWeight: 800 }}>Warning</span>}
            </div>
          </div>
          <div className={`vbm-status-pill vbm-status-${status}`}>
            <span className="vbm-status-dot"></span>
            {status}
          </div>
        </div>

        {/* Conflict-Prevention In-App Mediation Banner */}
        <div style={{
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '10px',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2563eb', flexShrink: 0 }} />
          <div style={{ fontSize: '0.82rem', color: '#1e3a8a', lineHeight: 1.45 }}>
            <strong>HOA Fair-Hearing Buffer:</strong> Homeowners have a 48-hour resolution window to file clarification or amicable mediation before penalties apply.
          </div>
        </div>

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
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Incident Notes &amp; Narrative</span>
            </div>
            <div className="vbm-card-body">
              <p className="vvm-description">{violation.description || 'No detailed incident description provided.'}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 4: CITIZEN REPORTED VIOLATION
// =============================================================
function ReportedViolationViewContent({ data: report, formatDateFn , onClose}) {
  const status = (report.status || 'pending').toLowerCase();

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">CONFIDENTIAL CITIZEN REPORT</span>
          <h3 className="vvm-title">{report.violation_type || 'Reported Incident'}</h3>
          <div className="vbm-ref-wrapper">
            <span>Ref: {report.reference_number || `VR-${report.id}`}</span>
          </div>
        </div>
      
        {onClose && (
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close" title="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}</div>

      <div className="vbm-body">
        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Incident Location</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Reported Offender</span>
                <span className="vbm-value highlight">{report.resident_name || 'N/A'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Location</span>
                <span className="vbm-value">Block {report.block || 'N/A'}, Lot {report.lot_number || 'N/A'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Date of Incident</span>
                <span className="vbm-value">{formatDateFn(report.incident_date)}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Report Status</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Current Stage</span>
                <span className="vbm-value highlight" style={{ textTransform: 'capitalize' }}>{status}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Filed On</span>
                <span className="vbm-value">{formatDateFn(report.created_at)}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Description &amp; Photographic Evidence</span>
            </div>
            <div className="vbm-card-body">
              <p className="vvm-description">{report.description || 'No description provided.'}</p>
              {report.image && (
                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
                  <img src={report.image} alt="Evidence" style={{ maxWidth: '100%', maxHeight: '260px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 5: EMERGENCY ALERT INCIDENT
// =============================================================
function EmergencyViewContent({ data: alert, formatDateFn , onClose}) {
  const status = (alert.status || 'pending').toLowerCase();
  const isResolved = status === 'resolved';

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">DISPATCH &amp; SECURITY ALERT</span>
          <h3 className="vvm-title">{alert.title || 'Emergency Incident'}</h3>
          <div className="vbm-ref-wrapper">
            <span>Ref: EMG-{alert.id}</span>
          </div>
        </div>
      
        {onClose && (
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close" title="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}</div>

      <div className="vbm-body">
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Priority Assessment</span>
            <div className="vbm-hero-amount" style={{ textTransform: 'capitalize' }}>
              {alert.priority || 'High'} Priority
            </div>
          </div>
          <div className={`vbm-status-pill ${isResolved ? 'vbm-status-resolved' : 'vbm-status-unpaid'}`}>
            <span className="vbm-status-dot"></span>
            {isResolved ? '✓ Resolved' : 'Active Alert'}
          </div>
        </div>

        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Alert Origin</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Reported By</span>
                <span className="vbm-value highlight">{alert.alertedBy || 'Resident'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Location</span>
                <span className="vbm-value">{alert.location || `Block ${alert.block || '-'}, Lot ${alert.lotNumber || '-'}`}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Timeline</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Logged At</span>
                <span className="vbm-value">{formatDateFn(alert.alertedAt || alert.createdAt)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Resolved At</span>
                <span className="vbm-value">{alert.resolvedAt ? formatDateFn(alert.resolvedAt) : 'Pending resolution'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Incident Situation Report</span>
            </div>
            <div className="vbm-card-body">
              <p className="vvm-description">{alert.description || 'No additional details logged.'}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 6: SYSTEM AUDIT LOG
// =============================================================
function AuditLogViewContent({ data: log, formatDateFn , onClose}) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = (id) => {
    if (!id) return;
    navigator.clipboard.writeText(String(id));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">SYSTEM AUDIT TRAIL</span>
          <h3 className="vvm-title">{log.action || 'Audit Event'}</h3>
          <div className="vbm-ref-wrapper" onClick={() => handleCopyId(log.id)} title="Click to copy log ID">
            <span>Log #{log.id || 'N/A'}</span>
            {copied && <span className="vbm-copied-toast">Copied!</span>}
          </div>
        </div>
      
        {onClose && (
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close" title="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}</div>

      <div className="vbm-body">
        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Event Details</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Timestamp</span>
                <span className="vbm-value">{formatDateFn(log.timestamp || log.created_at)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Target Module</span>
                <span className="vbm-value">{log.module || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Initiator</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">User</span>
                <span className="vbm-value highlight">{log.user || 'System'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Role</span>
                <span className="vbm-value" style={{ textTransform: 'capitalize' }}>{log.userRole || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Event Payload &amp; Notes</span>
            </div>
            <div className="vbm-card-body">
              <div className="valm-desc-box">{log.description || 'No additional log remarks.'}</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 7: STAFF / SIGNED ACCOUNT VIEW
// =============================================================
function SignedAccountViewContent({ data: account, formatDateFn , onClose}) {
  const status = (account.status || 'active').toLowerCase();

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">ACCOUNT CREDENTIALS</span>
          <h3 className="vvm-title">{account.fullName || 'Signed Account'}</h3>
          <div className="vbm-ref-wrapper">
            <span>@{account.username || 'user'}</span>
          </div>
        </div>
      
        {onClose && (
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close" title="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}</div>

      <div className="vbm-body">
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Assigned Role</span>
            <div className="vbm-hero-amount" style={{ textTransform: 'capitalize', fontSize: '1.25rem' }}>
              {account.role || 'Resident'}
            </div>
          </div>
          <div className={`vbm-status-pill vbm-status-${status}`}>
            <span className="vbm-status-dot"></span>
            {status}
          </div>
        </div>

        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Contact Information</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Email Address</span>
                <span className="vbm-value">{account.email || '-'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Contact Number</span>
                <span className="vbm-value">{account.phone || '-'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Property Assignment</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Block &amp; Lot</span>
                <span className="vbm-value">Block {account.block || '-'}, Lot {account.lotNumber || '-'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Registered On</span>
                <span className="vbm-value">{formatDateFn(account.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// MAIN UNIFIED VIEW MODAL EXPORT
// =============================================================
export default function UnifiedViewModal({
  show,
  isOpen,
  type = 'bill',
  data,
  item,
  bill,
  payment,
  violation,
  report,
  alert,
  log,
  account,
  onClose,
  formatCurrency,
  formatDate,
  formatTimestamp,
  actions = null,
  onMarkAsPaid = null,
  variant = null
}) {
  const visible = show !== undefined ? show : isOpen;
  const activeData = data || item || bill || payment || violation || report || alert || log || account;

  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape' && onClose) onClose();
  }, [onClose]);

  useEffect(() => {
    if (visible) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [visible, handleEscape]);

  if (!visible || !activeData) return null;

  const peso = formatCurrency || formatPeso;
  const dateFn = formatDate || formatTimestamp || formatDateDefault;

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        
        {/* Universal Rotating Close Button */}
        {/* Close button is integrated directly in header flex container beside title */}

        {/* Dynamic Sub-View Renderers */}
        {type === 'bill' && (
          <BillViewContent
            data={activeData}
            payment={payment}
            formatDateFn={dateFn}
            peso={peso}
            onClose={onClose}
            onMarkAsPaid={onMarkAsPaid}
            variant={variant}
          />
        )}
        {type === 'payment' && (
          <PaymentViewContent data={activeData} peso={peso} formatDateFn={dateFn}  onClose={onClose} />
        )}
        {type === 'violation' && (
          <ViolationViewContent data={activeData} peso={peso} formatDateFn={dateFn}  onClose={onClose} />
        )}
        {type === 'reported_violation' && (
          <ReportedViolationViewContent data={activeData} formatDateFn={dateFn}  onClose={onClose} />
        )}
        {type === 'emergency' && (
          <EmergencyViewContent data={activeData} formatDateFn={dateFn}  onClose={onClose} />
        )}
        {type === 'audit' && (
          <AuditLogViewContent data={activeData} formatDateFn={dateFn}  onClose={onClose} />
        )}
        {type === 'account' && (
          <SignedAccountViewContent data={activeData} formatDateFn={dateFn}  onClose={onClose} />
        )}

        {/* Enterprise Bottom Action Footer (Only custom actions, close button moved to top-right header) */}
        {actions && (
          <div className="vbm-footer">
            {actions}
          </div>
        )}

      </div>
    </div>
  );
}

// -------------------------------------------------------------
// Backward-Compatibility Named Exports
// -------------------------------------------------------------
export function ViewBillsModal(props) {
  return <UnifiedViewModal type="bill" {...props} />;
}

export function ViewPaymentModal(props) {
  return <UnifiedViewModal type="payment" {...props} />;
}

export function ViewViolationsModal(props) {
  return <UnifiedViewModal type="violation" {...props} />;
}

export function ViewReportedViolationModal(props) {
  return <UnifiedViewModal type="reported_violation" {...props} />;
}

export function ViewEmergencyModal(props) {
  return <UnifiedViewModal type="emergency" {...props} />;
}

export function ViewAuditLogsModal(props) {
  return <UnifiedViewModal type="audit" {...props} />;
}

export function ViewSignedAccountModal(props) {
  return <UnifiedViewModal type="account" {...props} />;
}
