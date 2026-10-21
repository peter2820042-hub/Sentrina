import React, { useState } from 'react';
import './PayBillModal.css';

const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association') || t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};

function PayBillModal({ show, bill, onClose, onSubmit }) {
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (!show || !bill) return null;

  const baseAmount = parseFloat(bill.amount || 0);
  const penaltyAmount = parseFloat(bill.penaltyAmount || bill.penalty_amount || 0);
  const grandTotal = baseAmount + penaltyAmount;

  const peso = (amount) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);
  };

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!confirmedCheck) return;
    setSubmitting(true);
    try {
      await onSubmit(bill, grandTotal, 0);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="pbm-modal-overlay" onClick={onClose}>
      <div className="pbm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="pbm-modal-header">
          <div>
            <h3 className="pbm-modal-title">Over-the-Counter Cash Payment</h3>
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>
              Policy Rule: Exact Cash Collection Only (No Change Dispensed)
            </span>
          </div>
        </div>

        {/* Form Body */}
        <form className="pbm-modal-form" onSubmit={handleConfirm}>
          <div className="pbm-form-body">
            
            <div className="pbm-bill-summary">
              <div className="pbm-summary-row">
                <span>Resident:</span>
                <strong>{bill.residentName || 'N/A'} (Blk {bill.block} Lot {bill.lotNumber})</strong>
              </div>
              <div className="pbm-summary-row">
                <span>Assessment Type:</span>
                <strong style={{ display: 'inline-block', padding: '2px 6px', borderRadius: '4px', backgroundColor: getBillTypeColor(bill.billType).bg, color: getBillTypeColor(bill.billType).text }}>
                  {bill.billType || 'Monthly Dues'}
                </strong>
              </div>
              <div className="pbm-summary-row">
                <span>Base Assessment Amount:</span>
                <span style={{ fontWeight: 600 }}>{peso(baseAmount)}</span>
              </div>
              {penaltyAmount > 0 && (
                <div className="pbm-summary-row" style={{ color: '#dc2626' }}>
                  <span>Late Overdue Penalty Surcharge:</span>
                  <strong style={{ fontWeight: 700 }}>+ {peso(penaltyAmount)}</strong>
                </div>
              )}
              <div className="pbm-summary-row pbm-total-row" style={{ marginTop: '6px', paddingTop: '8px', borderTop: '2px solid #e2e8f0' }}>
                <span style={{ fontSize: '14px', fontWeight: 700 }}>Grand Total Payable:</span>
                <strong className="pbm-amount-due" style={{ fontSize: '18px', color: '#0B2239' }}>{peso(grandTotal)}</strong>
              </div>
            </div>

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '14px', marginTop: '12px' }}>
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                <input
                  type="checkbox"
                  id="verifyExactCash"
                  checked={confirmedCheck}
                  onChange={(e) => setConfirmedCheck(e.target.checked)}
                  style={{ width: '18px', height: '18px', marginTop: '2px', cursor: 'pointer' }}
                  required
                />
                <label htmlFor="verifyExactCash" style={{ fontSize: '13px', color: '#1e293b', fontWeight: 600, cursor: 'pointer', lineHeight: '1.4' }}>
                  I verify that the resident has handed over the EXACT cash amount of {peso(grandTotal)}.
                  <span style={{ display: 'block', fontSize: '11.5px', color: '#64748b', fontWeight: 400, marginTop: '2px' }}>
                    Confirming this will immediately mark the bill as PAID and record the transaction in the financial ledger.
                  </span>
                </label>
              </div>
            </div>

          </div>

          {/* Action Footer */}
          <div className="pbm-modal-actions" style={{ marginTop: '16px', display: 'flex', gap: '10px' }}>
            <button type="button" className="pbm-cancel-btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button 
              type="submit" 
              className="pbm-submit-btn"
              disabled={!confirmedCheck || submitting}
              style={{
                flex: 1,
                background: confirmedCheck ? '#059669' : '#94a3b8',
                cursor: confirmedCheck ? 'pointer' : 'not-allowed',
                fontWeight: 700
              }}
            >
              {submitting ? 'Recording Payment...' : 'Confirm Exact Cash Payment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PayBillModal;
