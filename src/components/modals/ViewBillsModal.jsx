import React, { useState } from 'react';
import './ViewBillsModal.css';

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

function BillViewContent({ data: bill, payment, formatDateFn, peso, onClose, onMarkAsPaid, hideActions = false }) {
  const [copied, setCopied] = useState(false);
  const status = (bill.status || 'unpaid').toLowerCase();
  const isPaid = status === 'paid' || status === 'approved';
  const isOverdue = status === 'overdue';
  const isUnpaid = !isPaid;

  const baseAmount = parseFloat(bill.amount || 0);
  const penaltyAmount = parseFloat(bill.penaltyAmount || bill.penalty_amount || 0);
  const grandTotal = bill.grandTotal !== undefined ? parseFloat(bill.grandTotal) : (baseAmount + penaltyAmount);
  const displayName = bill.residentName || bill.recipientName || payment?.residentName || 'Resident';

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
            <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', letterSpacing: '0.5px', textTransform: 'uppercase' }}>
              Sentrina HOA • {isPaid ? 'Official Payment Receipt' : 'Statement of Account'}
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#0f172a', marginTop: '2px' }}>{bill.billType || 'Monthly Dues'}</div>
            <div onClick={() => handleCopyRef(bill.billReference || bill.billNumber)} title="Click to copy" style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '12px', color: '#2563eb', fontWeight: 600, cursor: 'pointer', marginTop: '4px', fontFamily: 'monospace' }}>
              Ref: {bill.billReference || bill.billNumber || 'N/A'} {copied && <span style={{ fontSize: '10px', color: '#16a34a' }}>(Copied!)</span>}
            </div>
          </div>
          {onClose && (
            <button onClick={onClose} type="button" aria-label="Close" className="no-print" style={{ background: 'none', border: 'none', fontSize: '20px', color: '#94a3b8', cursor: 'pointer', padding: '0 4px', lineHeight: 1 }}>✕</button>
          )}
        </div>

        {/* Amount & Status Center Box */}
        <div style={{ textAlign: 'center', padding: '18px 0', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ fontSize: '11px', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {isPaid ? 'Total Amount Paid' : 'Grand Total Due'}
          </div>
          <div style={{ fontSize: '30px', fontWeight: 800, color: '#0f172a', margin: '4px 0' }}>{peso(grandTotal)}</div>
          <div style={{ display: 'inline-block', background: statusBg, color: statusColor, fontSize: '11px', fontWeight: 700, padding: '3px 10px', borderRadius: '4px' }}>
            {isPaid ? 'PAID' : isOverdue ? 'OVERDUE' : 'UNPAID'}
          </div>
        </div>

        {/* Clean Key-Value List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '9px', padding: '16px 0', fontSize: '13px', borderBottom: '1px solid #e2e8f0' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Homeowner</span>
            <span style={{ fontWeight: 700, color: '#0f172a' }}>{displayName}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Property</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{blockLot}</span>
          </div>

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Billing Period</span>
            <span style={{ fontWeight: 600, color: '#0f172a' }}>{bill.billingPeriod || bill.period || '—'}</span>
          </div>

          {penaltyAmount > 0 && (
            <>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#64748b' }}>Base Assessment</span>
                <span style={{ fontWeight: 600, color: '#0f172a' }}>{peso(baseAmount)}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                <span style={{ color: '#dc2626' }}>Late Overdue Penalty</span>
                <span style={{ fontWeight: 700, color: '#dc2626' }}>+{peso(penaltyAmount)}</span>
              </div>
            </>
          )}

          {bill.dateIssued && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Issued Date</span>
              <span style={{ fontWeight: 600, color: '#0f172a' }}>{formatDateFn(bill.dateIssued)}</span>
            </div>
          )}

          <div style={{ display: 'flex', justifyContent: 'space-between' }}>
            <span style={{ color: '#64748b' }}>Due Date</span>
            <span style={{ fontWeight: 700, color: isOverdue ? '#dc2626' : '#0f172a' }}>{formatDateFn(bill.dueDate)}</span>
          </div>

          {(bill.paymentMethod || payment?.paymentMethod) && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Payment Channel</span>
              <span style={{ fontWeight: 600, color: '#0f172a' }}>{getMethodDisplayName(bill.paymentMethod || payment?.paymentMethod)}</span>
            </div>
          )}

          {(payment?.paymongoReferenceNumber || payment?.paymongoPaymentId) && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Transaction Ref</span>
              <span style={{ fontWeight: 600, color: '#0f172a', fontFamily: 'monospace' }}>
                {payment.paymongoReferenceNumber || payment.paymongoPaymentId}
              </span>
            </div>
          )}

          {(bill.datePaid || bill.paidDate || payment?.paymentDate) && (
            <div style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span style={{ color: '#64748b' }}>Date Settled</span>
              <span style={{ fontWeight: 600, color: '#16a34a' }}>{formatDateFn(bill.datePaid || bill.paidDate || payment?.paymentDate)}</span>
            </div>
          )}
        </div>

        {/* Footer / Actions - Available for Admin and Staff, hidden for Homeowners */}
        {!hideActions && (
          <div className="no-print" style={{ marginTop: '18px', padding: '12px 14px', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', flexDirection: 'column' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0f172a' }}>Statement Actions</span>
              <span style={{ fontSize: '11px', color: '#64748b' }}>{isPaid ? 'Print official receipt' : 'Settle or print SOA'}</span>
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
                Print {isPaid ? 'Receipt' : 'SOA'}
              </button>
              {isUnpaid && onMarkAsPaid && (
                <button
                  type="button"
                  style={{
                    padding: '7px 16px',
                    background: '#166534',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '12px',
                    fontWeight: 700,
                    cursor: 'pointer'
                  }}
                  onClick={() => onMarkAsPaid(bill)}
                >
                  Settle Bill
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      <style>{`@media print { body * { visibility: hidden; } #sentrina-bill-modal, #sentrina-bill-modal * { visibility: visible; } #sentrina-bill-modal { position: absolute; left: 0; top: 0; width: 100%; border: none !important; padding: 0 !important; } .no-print { display: none !important; } }`}</style>
    </>
  );
}

export default function ViewBillsModal(props) {
  const { show, onClose, bill, data, variant, formatDate, onMarkAsPaid, hideActions = false } = props;
  if (!show) return null;

  const targetData = bill || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString('en-PH', { year: 'numeric', month: 'short', day: 'numeric' }) : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '580px' }}>
        <BillViewContent
          data={targetData}
          payment={props.payment}
          formatDateFn={formatDateFn}
          peso={peso}
          onClose={onClose}
          onMarkAsPaid={onMarkAsPaid}
          variant={variant}
          hideActions={hideActions}
        />
      </div>
    </div>
  );
}

export { ViewBillsModal };
