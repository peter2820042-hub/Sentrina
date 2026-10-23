import React, { useState } from 'react';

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
  const m = String(method).toLowerCase();
  if (m.includes('gcash')) return 'GCash';
  if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
  if (m.includes('card')) return 'Credit / Debit Card';
  if (m.includes('cash')) return 'Cash Payment';
  return method;
};

import './ViewBillsModal.css';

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

export default function ViewBillsModal(props) {
  const { show, onClose, bill, data, variant, formatDate, onMarkAsPaid, onSendNotice, onReject } = props;
  if (!show) return null;

  const targetData = bill || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <BillViewContent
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

export { ViewBillsModal };
