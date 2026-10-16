import React, { useCallback, useEffect, useState } from 'react';
import './ViewBillsModal.css';


const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association')) return { bg: '#e0e7ff', text: '#4338ca' };
  if (t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


function ViewBillsModal({ show, bill, variant = 'admin', formatDate, onClose, onMarkAsPaid, onSendNotice, onReject, payment }) {
  const [copied, setCopied] = useState(false);
  const [cashTendered, setCashTendered] = useState('');

  useEffect(() => {
    if (!show) {
      setCashTendered('');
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

  if (!show || !bill) return null;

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

  const peso = (val) => {
    const num = parseFloat(val);
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(num || 0);
  };

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const status = (bill.status || 'pending').toLowerCase();
  const isPaid = status === 'paid';
  const hasPayment = payment && (payment.status === 'paid' || payment.status === 'rejected');
  const paymentStatus = payment?.status ? payment.status.toLowerCase() : null;

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header Section */}
        <div className="vbm-header">
          <div className="vbm-header-info">
            <span className="vbm-badge-type">{bill.billType || 'Statement of Account'}</span>
            <div className="vbm-ref-wrapper" onClick={() => handleCopyRef(bill.billReference)}>
              <span className="vbm-ref-label">Ref:</span>
              <span className="vbm-ref-value">{bill.billReference || 'N/A'}</span>
              <svg className="vbm-copy-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
              </svg>
              {copied && <span className="vbm-copied-toast">Copied!</span>}
            </div>
          </div>
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Body */}
        <div className="vbm-body">
          
          {/* Amount Hero Box */}
          <div className="vbm-hero-box">
            <div className="vbm-hero-details">
              <span className="vbm-hero-label">Total Amount Due</span>
              <div className="vbm-hero-amount">{peso(bill.amount)}</div>
            </div>
            <div className={`vbm-status-pill vbm-status-${status}`}>
              <span className="vbm-status-dot"></span>
              {status}
            </div>
          </div>

          {/* Payment Verification Section */}
          {hasPayment && (
            <div className="vbm-card vbm-payment-card">
              <div className="vbm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                  <line x1="1" y1="10" x2="23" y2="10"></line>
                </svg>
                <span>Payment Verification</span>
                <span className={`vbm-verification-badge vbm-verification-${paymentStatus}`}>
                  {paymentStatus === 'paid' ? 'Verified' : paymentStatus === 'rejected' ? 'Rejected' : paymentStatus}
                </span>
              </div>
              <div className="vbm-card-body">
                <div className="vbm-data-row">
                  <span className="vbm-label">Payment Method</span>
                  <span className="vbm-value">{payment.paymentMethod || bill.paymentMethod || 'N/A'}</span>
                </div>
                <div className="vbm-data-row">
                  <span className="vbm-label">Payment Date</span>
                  <span className="vbm-value">{payment.paymentDate || bill.datePaid ? formatDateFn(payment.paymentDate || bill.datePaid) : 'N/A'}</span>
                </div>
                {payment.approvedDate && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Verified Date</span>
                    <span className="vbm-value">{formatDateFn(payment.approvedDate)}</span>
                  </div>
                )}
                {payment.paymongoNetAmount && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Net Received</span>
                    <span className="vbm-value highlight">{peso(payment.paymongoNetAmount)}</span>
                  </div>
                )}
                {payment.paymongoFeeAmount && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Gateway Fee</span>
                    <span className="vbm-value">{peso(payment.paymongoFeeAmount)}</span>
                  </div>
                )}
                {payment.isOnlinePayment && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Payment Type</span>
                    <span className="vbm-value">Online (PayMongo)</span>
                  </div>
                )}
                {payment.paymongoReferenceNumber && (
                  <div className="vbm-data-row">
                    <span className="vbm-label">Reference</span>
                    <span className="vbm-value" style={{fontSize: 12, wordBreak: 'break-all'}}>{payment.paymongoReferenceNumber}</span>
                  </div>
                )}
                {paymentStatus === 'rejected' && (
                  <div className="vbm-alert-box vbm-alert-rejected">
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

          {/* Information Sections Grid */}
          <div className="vbm-sections-grid">
            
            {/* Resident Information */}
            <div className="vbm-card">
              <div className="vbm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                  <circle cx="12" cy="7" r="4"></circle>
                </svg>
                <span>Resident Information</span>
              </div>
              <div className="vbm-card-body">
                <div className="vbm-data-row">
                  <span className="vbm-label">Name</span>
                  <span className="vbm-value highlight">{bill.residentName || 'N/A'}</span>
                </div>
                <div className="vbm-data-row">
                  <span className="vbm-label">Location</span>
                  <span className="vbm-value">
                    Block {bill.block || 'N/A'}, Lot {bill.lotNumber || 'N/A'}
                  </span>
                </div>
              </div>
            </div>

            {/* Bill Details */}
            <div className="vbm-card">
              <div className="vbm-card-header">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                  <line x1="16" y1="2" x2="16" y2="6"></line>
                  <line x1="8" y1="2" x2="8" y2="6"></line>
                  <line x1="3" y1="10" x2="21" y2="10"></line>
                </svg>
                <span>Bill Details</span>
              </div>
              <div className="vbm-card-body">
                <div className="vbm-data-row">
                  <span className="vbm-label">Bill Type</span>
                  <span className="vbm-value" style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', backgroundColor: getBillTypeColor(bill.billType).bg, color: getBillTypeColor(bill.billType).text, fontWeight: '500', fontSize: '0.9em' }}>{bill.billType || 'N/A'}</span>
                </div>
                <div className="vbm-data-row">
                  <span className="vbm-label">Billing Period</span>
                  <span className="vbm-value" style={{ color: '#16a34a', fontWeight: 'bold' }}>
                    {(() => {
                      if (!bill.billingPeriod) return 'N/A';
                      const parts = bill.billingPeriod.split('-');
                      if (parts.length === 2) {
                        const date = new Date(parts[0], parseInt(parts[1], 10) - 1);
                        return date.toLocaleDateString('en-US', { month: 'short' }) + ' , ' + parts[0];
                      }
                      return bill.billingPeriod;
                    })()}
                  </span>
                </div>
                <div className="vbm-data-row">
                  <span className="vbm-label">Date Issued</span>
                  <span className="vbm-value">{bill.dateIssued ? formatDateFn(bill.dateIssued) : 'N/A'}</span>
                </div>
                <div className="vbm-data-row">
                  <span className="vbm-label">Due Date</span>
                  <span className="vbm-value danger">{formatDateFn(bill.dueDate)}</span>
                </div>
              </div>
            </div>

            {/* Payment Information */}
            {(bill.datePaid || bill.paymentMethod || bill.amountPaid || (payment && payment.status === 'paid')) && (
              <div className="vbm-card">
                <div className="vbm-card-header">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="1" y="4" width="22" height="16" rx="2" ry="2"></rect>
                    <line x1="1" y1="10" x2="23" y2="10"></line>
                  </svg>
                  <span>Payment Information</span>
                </div>
                <div className="vbm-card-body">
                  {bill.datePaid && (
                    <div className="vbm-data-row">
                      <span className="vbm-label">Date Paid</span>
                      <span className="vbm-value">{formatDateFn(bill.datePaid)}</span>
                    </div>
                  )}
                  {bill.paymentMethod && (
                    <div className="vbm-data-row">
                      <span className="vbm-label">Payment Method</span>
                      <span className="vbm-value">{bill.paymentMethod}</span>
                    </div>
                  )}
                  {bill.amountPaid && (
                    <div className="vbm-data-row">
                      <span className="vbm-label">Amount Paid</span>
                      <span className="vbm-value highlight">{peso(bill.amountPaid)}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Modal Footer */}
        <div className="vbm-footer">
          {onReject && !isPaid && !hasPayment && (
            <button className="vbm-btn reject-btn" onClick={() => onReject(bill)}>
              Rejected
            </button>
          )}
          {onSendNotice && !isPaid && (
            <button className="vbm-btn warning" onClick={() => onSendNotice(bill)}>
              Notice
            </button>
          )}
          {onMarkAsPaid && !isPaid && !hasPayment && (
            <button className="vbm-btn paid-btn" onClick={() => onMarkAsPaid(bill)}>
              Paid
            </button>
          )}
          {onMarkAsPaid && !isPaid && hasPayment && paymentStatus === 'rejected' && (
            <span className="vbm-footer-hint">Payment was rejected. Ask homeowner to resubmit.</span>
          )}
        </div>

      </div>
    </div>
  );
}

export default ViewBillsModal;



