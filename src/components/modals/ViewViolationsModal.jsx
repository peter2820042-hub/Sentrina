import React, { useCallback, useEffect, useState } from 'react';
import './ViewViolationsModal.css';
import ViewPaymentModal from './ViewPaymentModal';

function ViewViolationsModal({
  show,
  violation,
  variant = 'admin',
  formatDate,
  onClose,
  onMarkAsPaid,
  onSendNotice,
  onReject,
  onPay,
  payment,
  onOpenPayViolation
}) {
  const [copied, setCopied] = useState(false);
  const [showReceipt, setShowReceipt] = useState(false);

  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show || !violation) return null;

  const formatDateFn =
    formatDate ||
    ((dateString) => {
      if (!dateString) return '-';
      return new Date(dateString).toLocaleDateString('en-PH', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    });

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const peso = (val) => {
    const num = parseFloat(val);
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(num || 0);
  };

  const rawStatus = (violation.status || 'pending').toLowerCase();
  const status = rawStatus === 'pending_warning' ? 'warning' : rawStatus;
  const isPaid = status === 'paid';
  const effectivePayment = payment || violation.payment || (isPaid ? {
    amount: violation.penalty || violation.fine,
    paymentMethod: 'Cash',
    paymentDate: violation.updatedAt || violation.dateIssued,
    status: 'paid',
    cashTendered: violation.cashTendered,
    changeAmount: violation.changeAmount
  } : null);
  const hasPayment = effectivePayment && (effectivePayment.status === 'paid' || effectivePayment.status === 'rejected');
  const paymentStatus = effectivePayment?.status ? effectivePayment.status.toLowerCase() : null;

  const penaltyAmount = parseFloat(violation.penalty || violation.fine || 0);
  const penaltySizeClass = penaltyAmount >= 2000 ? 'vvm-fine-large' : penaltyAmount >= 500 ? 'vvm-fine-medium' : '';

  return (
    <div className="vvm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vvm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header Section */}
        <div className="vvm-header">
          <div className="vvm-header-info">
            <div className="vvm-title-badge">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"></path>
                <line x1="12" y1="9" x2="12" y2="13"></line>
                <line x1="12" y1="17" x2="12.01" y2="17"></line>
              </svg>
              <span>Violation Record</span>
            </div>
            <h3 className="vvm-title">{violation.violationType || 'Notice of Violation'}</h3>
            
            {violation.referenceNumber && (
              <div className="vvm-ref-wrapper" onClick={() => handleCopyRef(violation.referenceNumber)}>
                <span className="vvm-ref-label">Ref:</span>
                <span className="vvm-ref-value">{violation.referenceNumber}</span>
                <svg className="vvm-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                  <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
                </svg>
                {copied && <span className="vvm-copied-toast">Copied!</span>}
              </div>
            )}
          </div>
          <button className="vvm-close" onClick={onClose} type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="vvm-body">
          
          {/* Fine & Status Banner */}
          <div className="vvm-alert-box">
           <div className="vvm-fine-details">
               <span className="vvm-fine-label">Penalty / Fine Amount</span>
                <div className={`vvm-fine-amount ${penaltySizeClass}`}>
                  {(() => {
                    const p = parseFloat(violation.penalty || violation.fine || 0);
                    if (!p || p === 0) {
                      return (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: '6px',
                          color: '#d97706',
                          fontWeight: 800
                        }}>
                          Warning
                        </span>
                      );
                    }
                    return peso(p);
                  })()}
                </div>
             </div>
            <div className={`vvm-status-pill vvm-status-${status}`}>
              <span className="vvm-status-dot"></span>
              {status}
            </div>
          </div>

          {/* Payment Verification Section */}
          {hasPayment && (
            <div className="vvm-card vvm-payment-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                  <line x1="1" y1="10" x2="23" y2="10"></line>
                </svg>
                <span>Payment Verification</span>
                <span className={`vvm-verification-badge vvm-verification-${paymentStatus}`}>
                  {paymentStatus === 'paid' ? 'Verified' : paymentStatus === 'rejected' ? 'Rejected' : paymentStatus}
                </span>
              </div>
              <div className="vvm-card-body">
                <div className="vvm-data-row">
                  <span className="vvm-label">Payment Method</span>
                  <span className="vvm-value">{effectivePayment.paymentMethod || 'Cash'}</span>
                </div>
                <div className="vvm-data-row">
                  <span className="vvm-label">Payment Date</span>
                  <span className="vvm-value">{effectivePayment.paymentDate ? formatDateFn(effectivePayment.paymentDate) : 'N/A'}</span>
                </div>
                {effectivePayment.approvedDate && (
                  <div className="vvm-data-row">
                    <span className="vvm-label">Verified Date</span>
                    <span className="vvm-value">{formatDateFn(effectivePayment.approvedDate)}</span>
                  </div>
                )}
                {effectivePayment.cashTendered && (
                  <div className="vvm-data-row">
                    <span className="vvm-label">Cash Tendered</span>
                    <span className="vvm-value">{peso(effectivePayment.cashTendered)}</span>
                  </div>
                )}
                {effectivePayment.changeAmount !== undefined && effectivePayment.changeAmount !== null && (
                  <div className="vvm-data-row">
                    <span className="vvm-label">Change (Sukli)</span>
                    <span className="vvm-value">{peso(effectivePayment.changeAmount)}</span>
                  </div>
                )}
                {paymentStatus === 'rejected' && (
                  <div className="vvm-alert-box vvm-alert-rejected">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
                      <circle cx="12" cy="12" r="10"></circle>
                      <line x1="15" y1="9" x2="9" y2="15"></line>
                      <line x1="9" y1="9" x2="15" y2="15"></line>
                    </svg>
                    <span>This payment was rejected. Please contact the homeowner to resubmit.</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Details Grid */}
          <div className="vvm-sections-grid">
            {/* Card 1: Resident / Offender Details */}
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>Offender Details</span>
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
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Resident Name</span>
                    <span style={{ fontSize: '14.5px', fontWeight: 700, color: '#390B22' }}>{violation.residentName || 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Location</span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b' }}>
                      Block {violation.block || 'N/A'}, Lot {violation.lotNumber || 'N/A'}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 2: Dates & Timeline */}
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span>Timeline & Schedule</span>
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
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date Issued</span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b' }}>{violation.dateIssued ? formatDateFn(violation.dateIssued) : 'N/A'}</span>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '3px' }}>
                    <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Due Date</span>
                    <span style={{ fontSize: '13.5px', fontWeight: 600, color: '#1e293b' }}>{violation.dueDate ? formatDateFn(violation.dueDate) : 'N/A'}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Card 3: Description / Particulars */}
            <div className="vvm-card">
              <div className="vvm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                  <polyline points="14 2 14 8 20 8"></polyline>
                  <line x1="16" y1="13" x2="8" y2="13"></line>
                  <line x1="16" y1="17" x2="8" y2="17"></line>
                </svg>
                <span>Description / Particulars</span>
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
                  {violation.description || 'No description provided.'}
                </p>
              </div>
            </div>

            {/* Card 4: Photo Evidence / Proof */}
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
                {violation.image ? (
                  <div style={{
                    width: '100%',
                    background: '#ffffff',
                    padding: '8px',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <img
                      src={violation.image}
                      alt="Violation Proof"
                      style={{
                        maxWidth: '220px',
                        maxHeight: '130px',
                        width: 'auto',
                        height: 'auto',
                        objectFit: 'contain',
                        borderRadius: '6px',
                        background: '#ffffff',
                        border: '1px solid #e2e8f0',
                        display: 'block'
                      }}
                    />
                    <a
                      href={violation.image}
                      target="_blank"
                      rel="noreferrer"
                      style={{
                        fontSize: '11px',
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

          </div>
        </div>

        {/* Modal Footer */}
        <div className="vvm-footer">
          {onReject && !isPaid && !hasPayment && (
            <button className="vvm-btn reject-btn" onClick={() => onReject(violation)}>
              Reject
            </button>
          )}
          {onSendNotice && !isPaid && (
            <button className="vvm-btn warning" onClick={() => onSendNotice(violation)}>
              Notice
            </button>
          )}
          {onOpenPayViolation && !isPaid && !hasPayment ? (
            <button className="vvm-btn primary" onClick={() => onOpenPayViolation(violation)}>
              Paid
            </button>
          ) : onMarkAsPaid && !isPaid && !hasPayment ? (
            <button className="vvm-btn primary" onClick={() => onMarkAsPaid(violation.id || violation)}>
              Paid
            </button>
          ) : null}

          {isPaid && (
            <button
              type="button"
              className="vvm-btn"
              onClick={() => setShowReceipt(true)}
              style={{
                backgroundColor: '#059669',
                color: '#ffffff',
                fontWeight: 600,
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <polyline points="14 2 14 8 20 8"></polyline>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
                <polyline points="10 9 9 9 8 9"></polyline>
              </svg>
              View Official Receipt
            </button>
          )}

          {variant === 'homeowner' && !isPaid && penaltyAmount > 0 && (
            <div className="vvm-cash-only-notice" style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '8px 14px',
              backgroundColor: '#eff6ff',
              border: '1px solid #bfdbfe',
              borderRadius: '8px',
              color: '#1e40af',
              fontSize: '13px',
              fontWeight: '500'
            }}>
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              <span>Violation penalties are strictly payable in <strong>Cash</strong> at the HOA Administration Office.</span>
            </div>
          )}

          {onMarkAsPaid && !isPaid && hasPayment && paymentStatus === 'rejected' && (
            <span className="vvm-footer-hint">Payment was rejected. Ask homeowner to resubmit.</span>
          )}
        </div>

      </div>

      {/* Official Receipt Modal */}
      {showReceipt && (
        <ViewPaymentModal
          show={showReceipt}
          payment={{
            id: effectivePayment?.id || violation.id,
            paymentId: effectivePayment?.id || violation.id,
            paymentReference: `P - ${String(effectivePayment?.id || violation.id).padStart(2, '0')}`,
            itemReference: violation.referenceNumber,
            billReference: violation.referenceNumber,
            amount: effectivePayment?.amount || penaltyAmount,
            netAmount: effectivePayment?.amount || penaltyAmount,
            totalAmount: effectivePayment?.amount || penaltyAmount,
            grossAmount: effectivePayment?.amount || penaltyAmount,
            paymentMethod: effectivePayment?.paymentMethod || 'Cash',
            paymentDate: effectivePayment?.paymentDate || violation.dateIssued,
            status: 'paid',
            residentName: violation.residentName,
            block: violation.block,
            lotNumber: violation.lotNumber,
            violationType: violation.violationType,
            description: violation.description,
            dueDate: violation.dueDate,
            cashTendered: effectivePayment?.cashTendered,
            changeAmount: effectivePayment?.changeAmount
          }}
          formatCurrency={peso}
          formatDate={formatDateFn}
          onClose={() => setShowReceipt(false)}
        />
      )}
    </div>
  );
}

export default ViewViolationsModal;
