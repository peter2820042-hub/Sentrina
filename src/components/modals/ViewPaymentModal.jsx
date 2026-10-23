import React, { useState } from 'react';
import './ViewPaymentModal.css';

const getMethodDisplayName = (method) => {
  if (!method) return '-';
  const m = String(method).toLowerCase();
  if (m.includes('gcash')) return 'GCash';
  if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
  if (m.includes('card')) return 'Credit / Debit Card';
  if (m.includes('cash')) return 'Cash Payment';
  if (m.includes('advance')) return 'Advance Credit Wallet';
  return method;
};

function PaymentViewContent({ data: payment, peso, formatDateFn, onClose, variant }) {
  const [copied, setCopied] = useState(false);
  const status = (payment.status || 'default').toLowerCase();
  const isPaid = status === 'paid' || status === 'approved';
  const isRejected = status === 'rejected' || status === 'failed' || status === 'cancelled';

  const isStaffOrAdmin = variant === 'admin' || variant === 'staff';
  const hasGatewayFee = isStaffOrAdmin && (payment.feeAmount > 0 || payment.paymongoFeeAmount > 0);

  const rawPaymentId = payment.paymentId || (String(payment.id).includes('-') ? String(payment.id).split('-')[0] : payment.id);
  const refCode = payment.paymongoReferenceNumber || `P-${String(rawPaymentId).padStart(2, '0')}`;

  const gross = parseFloat(payment.grossAmount || payment.totalAmount || payment.amount || 0);
  const cashTendered = payment.cashTendered != null ? parseFloat(payment.cashTendered) : null;
  const change = payment.changeAmount != null ? parseFloat(payment.changeAmount) : null;
  const method = getMethodDisplayName(payment.paymentMethod);
  const billRef = payment.billReference || payment.itemReference;
  const billType = payment.billType || (payment.itemType === 'violation' ? 'Violation Fine' : payment.paymentType === 'advance_credit_topup' ? 'Advance Credit Top-Up' : 'Association Dues');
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
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>Official Payment Receipt</div>
            <div onClick={handleCopyRef} title="Click to copy" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#2563eb', fontWeight: 600, cursor: 'pointer', marginTop: '4px', fontFamily: 'monospace' }}>
              Ref: {refCode} {copied && <span style={{ fontSize: '10px', color: '#16a34a' }}>(Copied!)</span>}
            </div>
          </div>
          {onClose && (
            <button onClick={onClose} type="button" aria-label="Close" className="no-print" style={{ background: 'none', border: 'none', fontSize: '20px', color: '#94a3b8', cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>✕</button>
          )}
        </div>

        {/* Amount & Status Center Box */}
        <div style={{ textAlign: 'center', padding: '18px 0', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {hasGatewayFee ? 'Net Amount Deposited (After Gateway Fee)' : 'Total Amount Paid'}
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>
            {peso(hasGatewayFee ? (payment.netAmount ?? (gross - (payment.feeAmount || payment.paymongoFeeAmount))) : gross)}
          </div>
          {hasGatewayFee && (
            <div style={{ fontSize: '11.5px', color: '#64748b', marginBottom: '6px' }}>
              Gross Paid by Resident: <strong>{peso(gross)}</strong> • <span style={{ color: '#dc2626', fontWeight: 600 }}>- {peso(payment.feeAmount || payment.paymongoFeeAmount)} PayMongo Fee</span>
            </div>
          )}
          <div style={{ display: 'inline-block', background: statusBg, color: statusColor, fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '4px' }}>
            {isPaid ? 'PAID' : isRejected ? 'FAILED' : 'PENDING'}
          </div>
        </div>

        {/* Clean Key-Value List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', padding: '16px 0', fontSize: '13px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Homeowner</span>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>{payment.residentName || payment.payerName || 'Homeowner'}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Property</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{blockLot}</span>
          </div>

          {billRef && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Reference No.</span>
              <span style={{ fontWeight: 700, color: '#2563eb', fontFamily: 'monospace' }}>{billRef}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Particulars</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{billType}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Payment Channel</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{method}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Date Settled</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{formatDateFn(payment.paymentDate || payment.createdAt)}</span>
          </div>

          {hasGatewayFee && (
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
              <span style={{ color: '#64748b' }}>Change Returned</span>
              <span style={{ fontWeight: 600, color: '#0f172a' }}>{peso(change)}</span>
            </div>
          )}
        </div>

        {/* Simple Footer / Actions */}
        <div className="no-print" style={{ marginTop: '18px', padding: '12px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column' }}>
            <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>Receipt Actions</span>
            <span style={{ fontSize: '11px', color: '#64748b' }}>Print or save official copy</span>
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button
              type="button"
              onClick={() => window.print()}
              style={{
                padding: '7px 14px',
                background: '#ffffff',
                color: '#0f172a',
                border: '1px solid #cbd5e1',
                borderRadius: '6px',
                fontWeight: 600,
                fontSize: '12px',
                cursor: 'pointer'
              }}
            >
              Print Receipt
            </button>
          </div>
        </div>
      </div>

      <style>{`@media print { body * { visibility: hidden; } #sentrina-receipt, #sentrina-receipt * { visibility: visible; } #sentrina-receipt { position: absolute; left: 0; top: 0; width: 100%; border: none !important; padding: 0 !important; } .no-print { display: none !important; } }`}</style>
    </>
  );
}

export default function ViewPaymentModal(props) {
  const { show, onClose, payment, data, variant, formatDate, onMarkAsPaid } = props;
  if (!show) return null;

  const targetData = payment || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
        <PaymentViewContent
          data={targetData}
          payment={props.payment}
          formatDateFn={formatDateFn}
          peso={peso}
          onClose={onClose}
          onMarkAsPaid={onMarkAsPaid}
          variant={variant}
        />
      </div>
    </div>
  );
}

export { ViewPaymentModal };
