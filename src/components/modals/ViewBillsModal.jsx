import React, { useState } from 'react';
import './ViewBillsModal.css';

const getMethodDisplayName = (method) => {
  if (!method) return '-';
  const m = String(method).toLowerCase();
  if (m.includes('gcash')) return 'GCash';
  if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
  if (m.includes('card')) return 'Credit / Debit Card';
  if (m.includes('cash')) return 'Cash Payment';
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

  const statusClass = isPaid ? 'paid' : isOverdue ? 'overdue' : 'unpaid';

  const blockLot = bill.block && bill.lotNumber
    ? `Block ${bill.block}, Lot ${bill.lotNumber}`
    : (bill.lotNumber ? `Lot ${bill.lotNumber}` : '—');

  return (
    <>
      <div id="sentrina-bill-modal" className="soa-document">
        <header className="soa-header">
          <div className="soa-brand">
            <span className="soa-brand-mark" aria-hidden="true">S</span>
            <span>Sentrina HOA</span>
          </div>
          {onClose && (
            <button onClick={onClose} type="button" aria-label="Close" className="soa-close no-print">✕</button>
          )}
        </header>

        <div className="soa-title-row">
          <div className="soa-title-copy">
            <span className="soa-eyebrow">{isPaid ? 'Official payment receipt' : 'Statement of account'}</span>
            <h2 className="soa-title">{bill.billType || 'Monthly Dues'}</h2>
          </div>
          <button
            type="button"
            className="soa-reference no-print"
            onClick={() => handleCopyRef(bill.billReference || bill.billNumber)}
            title="Copy reference"
            aria-label={`Copy bill reference ${bill.billReference || bill.billNumber || 'N/A'}`}
          >
            <span>REF</span>
            <strong>{bill.billReference || bill.billNumber || 'N/A'}</strong>
            <span className="soa-copy-feedback">{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>

        <section className={`soa-amount-card soa-amount-${statusClass}`}>
          <div className="soa-amount-heading">
            <span>{isPaid ? 'Total amount paid' : 'Grand total due'}</span>
            <span className={`soa-status soa-status-${statusClass}`}>
              <span className="soa-status-dot" />
              {isPaid ? 'Paid' : isOverdue ? 'Overdue' : 'Unpaid'}
            </span>
          </div>
          <div className="soa-amount">{peso(grandTotal)}</div>
          {!isPaid && bill.dueDate && (
            <div className="soa-due-caption">Due {formatDateFn(bill.dueDate)}</div>
          )}
        </section>

        {penaltyAmount > 0 && (
          <section className="soa-breakdown" aria-label="Amount breakdown">
            <div className="soa-breakdown-row">
              <span>Base assessment</span>
              <strong>{peso(baseAmount)}</strong>
            </div>
            <div className="soa-breakdown-row soa-penalty-row">
              <span>Late payment penalty</span>
              <strong>+{peso(penaltyAmount)}</strong>
            </div>
          </section>
        )}

        <section className="soa-details" aria-label="Bill details">
          <div className="soa-detail-card soa-detail-homeowner">
            <span className="soa-detail-label">Homeowner</span>
            <strong className="soa-detail-value">{displayName}</strong>
          </div>
          <div className="soa-detail-card">
            <span className="soa-detail-label">Property</span>
            <strong className="soa-detail-value">{blockLot}</strong>
          </div>
          <div className="soa-detail-card">
            <span className="soa-detail-label">Billing period</span>
            <strong className="soa-detail-value">{bill.billingPeriod || bill.period || '—'}</strong>
          </div>
          {bill.dateIssued && (
            <div className="soa-detail-card">
              <span className="soa-detail-label">Issued date</span>
              <strong className="soa-detail-value">{formatDateFn(bill.dateIssued)}</strong>
            </div>
          )}
          <div className="soa-detail-card">
            <span className="soa-detail-label">Due date</span>
            <strong className={`soa-detail-value ${isOverdue ? 'soa-text-overdue' : ''}`}>{formatDateFn(bill.dueDate)}</strong>
          </div>
          {(bill.paymentMethod || payment?.paymentMethod) && (
            <div className="soa-detail-card">
              <span className="soa-detail-label">Payment channel</span>
              <strong className="soa-detail-value">{getMethodDisplayName(bill.paymentMethod || payment?.paymentMethod)}</strong>
            </div>
          )}
          {(payment?.paymongoReferenceNumber || payment?.paymongoPaymentId) && (
            <div className="soa-detail-card">
              <span className="soa-detail-label">Transaction reference</span>
              <strong className="soa-detail-value soa-monospace">{payment.paymongoReferenceNumber || payment.paymongoPaymentId}</strong>
            </div>
          )}
          {(bill.datePaid || bill.paidDate || payment?.paymentDate) && (
            <div className="soa-detail-card">
              <span className="soa-detail-label">Date settled</span>
              <strong className="soa-detail-value soa-text-paid">{formatDateFn(bill.datePaid || bill.paidDate || payment?.paymentDate)}</strong>
            </div>
          )}
        </section>

        {!hideActions && (
          <footer className="soa-footer no-print">
            <span className="soa-footer-note">{isPaid ? 'This bill has been settled.' : 'Record the payment once it has been received.'}</span>
            <div className="soa-footer-actions">
              {onClose && (
                <button type="button" className="soa-button soa-button-secondary" onClick={onClose}>
                  Close
                </button>
              )}
              {isPaid && (
                <button type="button" className="soa-button soa-button-secondary" onClick={() => window.print()}>
                  Print receipt
                </button>
              )}
              {isUnpaid && onMarkAsPaid && (
                <button type="button" className="soa-button soa-button-primary" onClick={() => onMarkAsPaid(bill)}>
                  Settle bill
                </button>
              )}
            </div>
          </footer>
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
      <div className="vbm-modal soa-modal" onClick={(e) => e.stopPropagation()}>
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
