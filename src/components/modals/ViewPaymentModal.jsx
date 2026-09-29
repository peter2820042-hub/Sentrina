import React, { useCallback, useEffect } from 'react';
import './ViewPaymentModal.css';


const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association') || t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


function ViewPaymentModal({ show, payment, formatCurrency, formatDate, onClose, onVerify, onReject }) {
  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show || !payment) return null;

  const peso = formatCurrency || ((val) => `\u20B1${Number(val || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);
  const dateFn = formatDate || ((d) => {
    if (!d) return '-';
    return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  });

  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : 'N/A');

  const getMethodDisplayName = (method) => {
    if (!method) return '-';
    const m = method.toLowerCase();
    if (m.includes('gcash')) return 'GCash';
    if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
    if (m.includes('card')) return 'Credit/Debit Card';
    if (m.includes('cash')) return 'Cash';
    return method;
  };

  const status = (payment.status || 'default').toLowerCase();
  const isPaid = status === 'paid' || status === 'approved';
  const isPending = status === 'pending';
  const isRejected = status === 'rejected';

  const getStatusConfig = () => {
    if (isPaid) return { label: 'Payment Successful!', color: '#059669', bg: '#0f172a' };
    if (isPending) return { label: 'Payment Processing...', color: '#d97706', bg: '#0f172a' };
    if (isRejected) return { label: 'Payment Failed', color: '#dc2626', bg: '#0f172a' };
    return { label: cap(payment.status), color: '#6b7280', bg: '#0f172a' };
  };

  const statusConfig = getStatusConfig();

  const StatusIcon = () => {
    if (isPaid) {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      );
    }
    if (isPending) {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10" />
          <polyline points="12 6 12 12 16 14" />
        </svg>
      );
    }
    if (isRejected) {
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <line x1="18" y1="6" x2="6" y2="18" />
          <line x1="6" y1="6" x2="18" y2="18" />
        </svg>
      );
    }
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="12" cy="12" r="10" />
      </svg>
    );
  };

  return (
    <div className="vpm-overlay" onClick={onClose}>
      <div className="vpm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Header Icon & Title */}
        <div className="vpm-header">
          <div className="vpm-icon-circle">
            <StatusIcon />
          </div>
          <h2 className="vpm-title">{statusConfig.label}</h2>
          <p className="vpm-subtitle">Your payment has been received and your bills have been updated.</p>
        </div>

        {/* Receipt Box Container */}
        <div className="vpm-receipt-box">
          
          {/* Transaction Details */}
          <div className="vpm-row vpm-row-stack">
            <span className="vpm-label">Transaction Reference</span>
            <span className="vpm-value vpm-mono">{payment.paymongoReferenceNumber || payment.billReference || `P - ${String(payment.id).padStart(2, '0')}`}</span>
          </div>

          <div className="vpm-row">
            <span className="vpm-label">Amount Paid</span>
            <span className="vpm-value vpm-amount">{peso(payment.amount)}</span>
          </div>

          <div className="vpm-row">
            <span className="vpm-label">Payment Method</span>
            <span className="vpm-value">{payment.paymentMethod ? getMethodDisplayName(payment.paymentMethod) : 'N/A'}</span>
          </div>

          <div className="vpm-row">
            <span className="vpm-label">Payment Date</span>
            <span className="vpm-value">{dateFn(payment.paymentDate)}</span>
          </div>

          <div className="vpm-row">
            <span className="vpm-label">Status</span>
            <span className="vpm-value vpm-status-text" style={{ color: statusConfig.color }}>
              {(payment.status || 'default').toUpperCase()}
            </span>
          </div>

          {/* Payer Information */}
          <div className="vpm-divider" />
          <div className="vpm-section-header">Payer Information</div>

          <div className="vpm-row">
            <span className="vpm-label">Resident Name</span>
            <span className="vpm-value">{payment.residentName || '-'}</span>
          </div>

          <div className="vpm-row">
            <span className="vpm-label">Block / Lot</span>
            <span className="vpm-value">{`Block ${payment.block || '-'}, Lot ${payment.lotNumber || '-'}`}</span>
          </div>

          {/* Bill / Violation Details */}
          {(payment.billType || payment.violationType) && (
            <>
              <div className="vpm-divider" />
              <div className="vpm-section-header">{payment.violationType ? 'Violation' : 'Bill'} Details</div>

              <div className="vpm-row">
                <span className="vpm-label">{payment.violationType ? 'Violation Type' : 'Bill Type'}</span>
                <span className="vpm-value" style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', backgroundColor: getBillTypeColor(payment.violationType || payment.billType).bg, color: getBillTypeColor(payment.violationType || payment.billType).text, fontWeight: '500', fontSize: '0.9em' }}>{payment.violationType || payment.billType}</span>
              </div>

              {payment.dueDate && (
                <div className="vpm-row">
                  <span className="vpm-label">Due Date</span>
                  <span className="vpm-value">{dateFn(payment.dueDate)}</span>
                </div>
              )}

              {payment.description && (
                <div className="vpm-row vpm-row-stack">
                  <span className="vpm-label">Description</span>
                  <span className="vpm-value vpm-desc">{payment.description}</span>
                </div>
              )}
            </>
          )}

        </div>

        {/* Action Button */}
        <div className="vpm-footer">
          {isPending && onVerify && (
            <button className="vpm-btn vpm-btn-verify" onClick={() => onVerify(payment)}>
              Verify Payment
            </button>
          )}
          {isPending && onReject && (
            <button className="vpm-btn vpm-btn-reject" onClick={() => onReject(payment)}>
              Reject Payment
            </button>
          )}
          <button className="vpm-btn vpm-btn-close" onClick={onClose}>
            Close
          </button>
        </div>

      </div>
    </div>
  );
}

export default ViewPaymentModal;