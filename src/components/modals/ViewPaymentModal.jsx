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



  return (
    <div className="vpm-overlay" onClick={onClose}>
      <div className="vpm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Subtle Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close modal"
          className="vpm-close-btn"
        >
          ✕
        </button>

        {/* Header Title */}
        <div className="vpm-header">
          <h2 className="vpm-title" style={{ color: statusConfig.color }}>{statusConfig.label}</h2>
          <p className="vpm-subtitle">
            {isPaid ? 'Your payment has been received and your bills have been updated.' : (isRejected ? 'Payment transaction was rejected or cancelled.' : 'Transaction is currently awaiting verification.')}
          </p>
        </div>

        {/* Receipt Container */}
        <div className="vpm-receipt-card">
          
          {/* Amount Paid Header */}
          <div className="vpm-amount-box">
            <span className="vpm-amount-label">
              {payment.feeAmount > 0 || payment.paymongoFeeAmount > 0 ? 'Net Amount Received' : 'Amount Paid'}
            </span>
            <span className="vpm-amount-value">
              {peso(payment.amount || payment.netAmount)}
            </span>
            {(payment.feeAmount > 0 || payment.paymongoFeeAmount > 0) && (() => {
              const totalFee = parseFloat(payment.feeAmount || payment.paymongoFeeAmount || 0);
              const baseFee = totalFee / 1.12;
              const vat12 = totalFee - baseFee;
              return (
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', marginTop: '6px', fontSize: '0.85rem' }}>
                  <div style={{ display: 'flex', justifyContent: 'center', gap: '16px', flexWrap: 'wrap' }}>
                    <span style={{ color: '#475569' }}>
                      Gross Paid: <strong>{peso(payment.totalAmount || payment.grossAmount)}</strong>
                    </span>
                    <span style={{ color: '#dc2626' }}>
                      Total Fee: <strong>- {peso(totalFee)}</strong>
                    </span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: '#64748b', fontStyle: 'italic' }}>
                    (Gateway Fee: {peso(baseFee)} + 12% VAT: {peso(vat12)})
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Reference Info */}
          <div className="vpm-field-row">
            <span className="vpm-field-label">Payment Reference</span>
            <span className="vpm-mono-badge">
              {(() => {
                const ref = payment.paymongoReferenceNumber || payment.paymentReference;
                if (ref) {
                  const cleaned = String(ref).replace(/^P\s*-\s*/i, '').replace(/-[BV]-.*$/i, '').trim();
                  return `P - ${cleaned.padStart(2, '0')}`;
                }
                const rawId = payment.paymentId || payment.id;
                const cleanedId = String(rawId || '').replace(/-[BV]-.*$/i, '').trim();
                return `P - ${cleanedId.padStart(2, '0')}`;
              })()}
            </span>
          </div>

          {(payment.billReference || payment.itemReference) && (
            <div className="vpm-field-row">
              <span className="vpm-field-label">Bill / Notice Reference</span>
              <span className="vpm-mono-badge vpm-bill-ref">
                {payment.billReference || payment.itemReference}
              </span>
            </div>
          )}

          {(payment.paymongoPaymentId || payment.paymongoCheckoutSessionId) && (
            <div className="vpm-field-row">
              <span className="vpm-field-label">PayMongo Transaction ID</span>
              <span className="vpm-mono-badge" style={{ backgroundColor: '#f1f5f9', color: '#0f172a', fontSize: '11px' }}>
                {payment.paymongoPaymentId || payment.paymongoCheckoutSessionId}
              </span>
            </div>
          )}

          <div className="vpm-field-row">
            <span className="vpm-field-label">Payment Method</span>
            <span className="vpm-field-value">
              {payment.paymentMethod ? getMethodDisplayName(payment.paymentMethod) : 'GCash'}
            </span>
          </div>

          <div className="vpm-field-row">
            <span className="vpm-field-label">Payment Date</span>
            <span className="vpm-field-value">
              {dateFn(payment.paymentDate || payment.created_at)}
            </span>
          </div>

          <div className="vpm-field-row">
            <span className="vpm-field-label">Status</span>
            <span className={`vpm-status-pill ${isPaid ? 'paid' : (isRejected ? 'rejected' : 'pending')}`}>
              {(payment.status || 'PAID').toUpperCase()}
            </span>
          </div>

          {/* Payer Information */}
          <div className="vpm-receipt-divider" />
          <div className="vpm-section-tag">Payer Information</div>

          <div className="vpm-field-row">
            <span className="vpm-field-label">Resident Name</span>
            <span className="vpm-field-value">{payment.residentName || '-'}</span>
          </div>

          <div className="vpm-field-row">
            <span className="vpm-field-label">Block / Lot</span>
            <span className="vpm-field-value">
              {payment.block && payment.lotNumber
                ? `Block ${payment.block}, Lot ${payment.lotNumber}`
                : payment.block
                ? `Block ${payment.block}`
                : payment.lotNumber
                ? `Lot ${payment.lotNumber}`
                : '-'}
            </span>
          </div>

          {/* Bill / Violation Details */}
          {(payment.billType || payment.violationType || payment.description) && (
            <>
              <div className="vpm-receipt-divider" />
              <div className="vpm-section-tag">Bill Details</div>

              <div className="vpm-field-row">
                <span className="vpm-field-label">Bill Type</span>
                <span className="vpm-field-value" style={{ display: 'inline-block', padding: '2px 8px', borderRadius: '4px', backgroundColor: getBillTypeColor(payment.violationType || payment.billType).bg, color: getBillTypeColor(payment.violationType || payment.billType).text, fontWeight: '600', fontSize: '0.85rem' }}>
                  {payment.violationType || payment.billType || payment.description}
                </span>
              </div>

            </>
          )}

        </div>

        {/* Action Buttons for Admin when verification is pending */}
        {(isPending && (onVerify || onReject)) && (
          <div className="vpm-footer">
            {onVerify && (
              <button className="vpm-btn vpm-btn-verify" onClick={() => onVerify(payment)}>
                Verify Payment
              </button>
            )}
            {onReject && (
              <button className="vpm-btn vpm-btn-reject" onClick={() => onReject(payment)}>
                Reject Payment
              </button>
            )}
          </div>
        )}

      </div>
    </div>
  );
}

export default ViewPaymentModal;