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
  const isPaid = status === 'paid' || status === 'approved';
  const isOverdue = status === 'overdue';
  const isUnpaid = !isPaid;

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusBg = isPaid ? '#dcfce7' : isOverdue ? '#fee2e2' : '#fef3c7';
  const statusColor = isPaid ? '#15803d' : isOverdue ? '#b91c1c' : '#b45309';

  const blockLot = bill.block && bill.lotNumber
    ? `Block ${bill.block}, Lot ${bill.lotNumber}`
    : (bill.lotNumber ? `Lot ${bill.lotNumber}` : '—');

  return (
    <>
      <div id="sentrina-bill-modal" style={{ background: '#ffffff', borderRadius: '0px', padding: '24px 26px', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit', color: '#1e293b' }}>
        
        {/* Simple Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '16px', borderBottom: '1px solid #e2e8f0' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Sentrina HOA</div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{bill.billType || 'Statement of Account'}</div>
            <div onClick={() => handleCopyRef(bill.billReference)} title="Click to copy" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#2563eb', fontWeight: 600, cursor: 'pointer', marginTop: '4px', fontFamily: 'monospace' }}>
              Ref: {bill.billReference || 'N/A'} {copied && <span style={{ fontSize: '10px', color: '#16a34a' }}>(Copied!)</span>}
            </div>
          </div>
          {onClose && (
            <button onClick={onClose} type="button" aria-label="Close" className="no-print" style={{ background: 'none', border: 'none', fontSize: '20px', color: '#94a3b8', cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>✕</button>
          )}
        </div>

        {/* Amount & Status Center Box */}
        <div style={{ textAlign: 'center', padding: '20px 0', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Amount Due</div>
          <div style={{ fontSize: '32px', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>{peso(bill.amount)}</div>
          <div style={{ display: 'inline-block', background: statusBg, color: statusColor, fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '0px' }}>
            {isPaid ? '✓ PAID' : isOverdue ? 'OVERDUE' : 'UNPAID'}
          </div>
        </div>

        {/* Clean Key-Value List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '18px 0', fontSize: '13px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Recipient</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{bill.recipientName || 'Resident'}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Property</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{blockLot}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Billing Period</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{bill.billingPeriod || bill.period || '—'}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Issued Date</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{formatDateFn(bill.dateIssued)}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Due Date</span>
            <span style={{ fontWeight: 700, color: isOverdue ? '#dc2626' : '#0f172a' }}>{formatDateFn(bill.dueDate)}</span>
          </div>

          {(bill.paymentMethod || payment?.paymentMethod) && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Payment Method</span>
              <span style={{ fontWeight: 600, color: '#0f172a' }}>{getMethodDisplayName(bill.paymentMethod || payment?.paymentMethod)}</span>
            </div>
          )}

          {(bill.datePaid || payment?.paymentDate) && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Date Paid</span>
              <span style={{ fontWeight: 600, color: '#16a34a' }}>{formatDateFn(bill.datePaid || payment?.paymentDate)}</span>
            </div>
          )}
        </div>

        {/* Footer / Actions */}
        <div className="no-print" style={{ marginTop: '20px', padding: '14px 16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>Actions</span>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Statement options</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            {isUnpaid && onMarkAsPaid ? (
              <button
                type="button"
                style={{
                  padding: '8px 16px',
                  background: '#2563eb',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '0px',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
                onClick={() => onMarkAsPaid(bill)}
              >
                Pay Cash
              </button>
            ) : (
              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  padding: '8px 16px',
                  background: '#ffffff',
                  color: '#0f172a',
                  border: '1px solid #cbd5e1',
                  borderRadius: '0px',
                  fontWeight: 600,
                  fontSize: '12px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px'
                }}
              >
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                  <polyline points="6 9 6 2 18 2 18 9"></polyline>
                  <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                  <rect x="6" y="14" width="12" height="8"></rect>
                </svg>
                <span>Print</span>
              </button>
            )}
          </div>
        </div>
      </div>

      <style>{`@media print { body * { visibility: hidden; } #sentrina-bill-modal, #sentrina-bill-modal * { visibility: visible; } #sentrina-bill-modal { position: absolute; left: 0; top: 0; width: 100%; border: none !important; padding: 0 !important; } .no-print { display: none !important; } }`}</style>
    </>
  );
}

// =============================================================
// SUB-VIEW 2: PAYMENT RECEIPT & AUDIT
// =============================================================
function PaymentViewContent({ data: payment, peso, formatDateFn, onClose }) {
  const [copied, setCopied] = useState(false);
  const status = (payment.status || 'default').toLowerCase();
  const isPaid = status === 'paid' || status === 'approved';
  const isRejected = status === 'rejected' || status === 'failed' || status === 'cancelled';

  const rawPaymentId = payment.paymentId || (String(payment.id).includes('-') ? String(payment.id).split('-')[0] : payment.id);
  const refCode = payment.paymongoReferenceNumber || `P-${String(rawPaymentId).padStart(2, '0')}`;

  const gross = parseFloat(payment.grossAmount || payment.totalAmount || payment.amount || 0);
  const cashTendered = payment.cashTendered != null ? parseFloat(payment.cashTendered) : null;
  const change = payment.changeAmount != null ? parseFloat(payment.changeAmount) : null;
  const method = getMethodDisplayName(payment.paymentMethod);
  const billRef = payment.billReference || payment.itemReference;
  const billType = payment.billType || (payment.itemType === 'violation' ? 'Violation Fine' : 'Association Dues');
  const blockLot = payment.block && payment.lotNumber
    ? `Block ${payment.block}, Lot ${payment.lotNumber}`
    : (payment.lotNumber ? `Lot ${payment.lotNumber}` : '—');

  const handleCopyRef = () => {
    navigator.clipboard.writeText(refCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const statusBg = isPaid ? '#dcfce7' : isRejected ? '#fee2e2' : '#fef3c7';
  const statusColor = isPaid ? '#15803d' : isRejected ? '#b91c1c' : '#b45309';

  return (
    <>
      <div id="sentrina-receipt" style={{ background: '#ffffff', borderRadius: '0px', padding: '24px 26px', width: '100%', boxSizing: 'border-box', fontFamily: 'inherit', color: '#1e293b' }}>
        
        {/* Simple Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', paddingBottom: '16px', borderBottom: '1px solid #e2e8f0' }}>
          <div>
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.5px', textTransform: 'uppercase' }}>Sentrina HOA</div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>Payment Receipt</div>
            <div onClick={handleCopyRef} title="Click to copy" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#2563eb', fontWeight: 600, cursor: 'pointer', marginTop: '4px', fontFamily: 'monospace' }}>
              Ref: {refCode} {copied && <span style={{ fontSize: '10px', color: '#16a34a' }}>(Copied!)</span>}
            </div>
          </div>
          {onClose && (
            <button onClick={onClose} type="button" aria-label="Close" className="no-print" style={{ background: 'none', border: 'none', fontSize: '20px', color: '#94a3b8', cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>✕</button>
          )}
        </div>

        {/* Amount & Status Center Box */}
        <div style={{ textAlign: 'center', padding: '20px 0', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {(payment.feeAmount > 0 || payment.paymongoFeeAmount > 0) ? 'Net Amount Received' : 'Amount Paid'}
          </div>
          <div style={{ fontSize: '32px', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
            {peso((payment.feeAmount > 0 || payment.paymongoFeeAmount > 0) ? (payment.netAmount ?? (gross - (payment.feeAmount || payment.paymongoFeeAmount))) : gross)}
          </div>
          {(payment.feeAmount > 0 || payment.paymongoFeeAmount > 0) && (
            <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '6px' }}>
              Gross: <span style={{ textDecoration: 'line-through' }}>{peso(gross)}</span> • <span style={{ color: '#dc2626', fontWeight: 600 }}>- {peso(payment.feeAmount || payment.paymongoFeeAmount)} Fee (12% VAT inc.)</span>
            </div>
          )}
          <div style={{ display: 'inline-block', background: statusBg, color: statusColor, fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '0px' }}>
            {isPaid ? '✓ PAID' : isRejected ? 'FAILED' : 'PENDING'}
          </div>
        </div>

        {/* Clean Key-Value List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', padding: '18px 0', fontSize: '13px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Payer</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{payment.residentName || payment.payerName || 'Homeowner'}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Property</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{blockLot}</span>
          </div>

          {billRef && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Bill Reference</span>
              <span style={{ fontWeight: 700, color: '#2563eb', fontFamily: 'monospace' }}>{billRef}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Bill Type</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{billType}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Payment Method</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{method}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Date</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{formatDateFn(payment.paymentDate || payment.createdAt)}</span>
          </div>

          {(payment.feeAmount > 0 || payment.paymongoFeeAmount > 0) && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Gross Total Paid</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{peso(gross)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#dc2626' }}>PayMongo Fee (12% VAT inc.)</span>
                <span style={{ fontWeight: 600, color: '#dc2626' }}>- {peso(payment.feeAmount || payment.paymongoFeeAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', borderTop: '1px dashed #e2e8f0', paddingTop: '6px' }}>
                <span style={{ color: '#0f172a', fontWeight: 700 }}>Net Amount Deposited</span>
                <span style={{ fontWeight: 800, color: '#059669' }}>
                  {peso(payment.netAmount ?? (gross - (payment.feeAmount || payment.paymongoFeeAmount)))}
                </span>
              </div>
            </>
          )}

          {payment.paymongoPaymentId && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Transaction ID</span>
              <span style={{ fontWeight: 600, color: '#0f172a', fontFamily: 'monospace', fontSize: '11px' }}>{payment.paymongoPaymentId}</span>
            </div>
          )}

          {cashTendered != null && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Cash Tendered</span>
              <span style={{ fontWeight: 600, color: '#0f172a' }}>{peso(cashTendered)}</span>
            </div>
          )}

          {change != null && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Change</span>
              <span style={{ fontWeight: 600, color: '#0f172a' }}>{peso(change)}</span>
            </div>
          )}
        </div>

        {/* Simple Footer / Actions */}
        <div className="no-print" style={{ marginTop: '20px', padding: '14px 16px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '0px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>Receipt Actions</span>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Download or print copy</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                padding: '8px 16px',
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                borderRadius: '0px',
                fontWeight: 600,
                fontSize: '12px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="13" height="13">
                <polyline points="6 9 6 2 18 2 18 9"></polyline>
                <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
                <rect x="6" y="14" width="12" height="8"></rect>
              </svg>
              <span>Print Receipt</span>
            </button>
          </div>
        </div>
      </div>

      <style>{`@media print { body * { visibility: hidden; } #sentrina-receipt, #sentrina-receipt * { visibility: visible; } #sentrina-receipt { position: absolute; left: 0; top: 0; width: 100%; border: none !important; padding: 0 !important; } .no-print { display: none !important; } }`}</style>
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
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: (type === 'payment' || type === 'bill') ? '460px' : '640px', borderRadius: (type === 'payment' || type === 'bill') ? '0px' : undefined }}>
        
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
