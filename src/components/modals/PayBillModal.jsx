import React, { useState } from 'react';
import './PayBillModal.css';
import { getBillTypeColor } from '../cards/OperationsCards';
import { useToast } from '../../contexts/ToastContext';

function PayBillModal({ show, bill, onClose, onSubmit, onSettledWithAdvance }) {
  const { showToast } = useToast();
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [isAdvanceSubmitting, setIsAdvanceSubmitting] = useState(false);

  if (!show || !bill) return null;

  const baseAmount = parseFloat(bill.amount || 0);
  const penaltyAmount = parseFloat(bill.penaltyAmount || bill.penalty_amount || 0);
  const grandTotal = baseAmount + penaltyAmount;
  const creditBalance = parseFloat(bill.creditBalance || bill.credit_balance || 0);
  const hasEnoughCredit = creditBalance >= grandTotal;

  const peso = (amount) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);
  };

  const handleConfirmCash = async (e) => {
    e.preventDefault();
    if (!confirmedCheck) return;
    setSubmitting(true);
    try {
      await onSubmit(bill, grandTotal, 0);
    } finally {
      setSubmitting(false);
    }
  };

  const handlePayViaAdvanceCredit = async () => {
    if (!hasEnoughCredit) {
      showToast('warning', `Insufficient credit balance. Required: ₱${grandTotal.toFixed(2)}, Available: ₱${creditBalance.toFixed(2)}`);
      return;
    }

    try {
      setIsAdvanceSubmitting(true);
      const res = await fetch(`/api/bills/${bill.id}/pay-advance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to settle bill via advance credit.');
      }
      showToast('success', 'Bill settled successfully via Advance Credit!');
      if (onSettledWithAdvance) {
        onSettledWithAdvance();
      }
      onClose();
    } catch (err) {
      console.error(err);
      showToast('error', err.message || 'Error settling bill.');
    } finally {
      setIsAdvanceSubmitting(false);
    }
  };

  return (
    <div className="pbm-modal-overlay" onClick={onClose}>
      <div className="pbm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="pbm-modal-header">
          <h3 className="pbm-modal-title">Settle Bill</h3>
          <button type="button" className="pbm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Advance Credit Settlement Banner (if homeowner has credit) */}
        {creditBalance > 0 && (
          <div style={{
            background: hasEnoughCredit ? '#ecfdf5' : '#fffbeb',
            borderBottom: '1px solid ' + (hasEnoughCredit ? '#a7f3d0' : '#fef3c7'),
            padding: '12px 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between'
          }}>
            <div>
              <div style={{ fontSize: 11, fontWeight: 700, color: hasEnoughCredit ? '#065f46' : '#92400e', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                Advance Credit Available
              </div>
              <div style={{ fontSize: 16, fontWeight: 800, color: hasEnoughCredit ? '#047857' : '#b45309', marginTop: 1 }}>
                {peso(creditBalance)}
              </div>
            </div>
            {hasEnoughCredit && (
              <button
                type="button"
                onClick={handlePayViaAdvanceCredit}
                disabled={isAdvanceSubmitting}
                style={{
                  background: '#059669',
                  border: 'none',
                  color: '#ffffff',
                  fontWeight: 600,
                  fontSize: 12,
                  padding: '7px 14px',
                  borderRadius: 6,
                  cursor: isAdvanceSubmitting ? 'not-allowed' : 'pointer',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                  transition: 'background 0.15s ease'
                }}
              >
                {isAdvanceSubmitting ? 'Settling...' : 'Settle'}
              </button>
            )}
          </div>
        )}

        {/* Form Body */}
        <form className="pbm-modal-form" onSubmit={handleConfirmCash}>
          <div className="pbm-form-body">
            
            {/* Resident Information Header Box */}
            <div className="pbm-resident-card">
              <div className="pbm-resident-info">
                <span className="pbm-resident-name">{bill.residentName || 'N/A'}</span>
                <span className="pbm-resident-lot">Block {bill.block} • Lot {bill.lotNumber}</span>
              </div>
              <span style={{
                display: 'inline-flex',
                alignItems: 'center',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '700',
                backgroundColor: getBillTypeColor(bill.billType).bg,
                color: getBillTypeColor(bill.billType).text
              }}>
                {bill.billType || 'Monthly Dues'}
              </span>
            </div>

            {/* Bill Summary Breakdown */}
            <div className="pbm-bill-summary">
              <div className="pbm-summary-row">
                <span>Base Assessment:</span>
                <span>{peso(baseAmount)}</span>
              </div>
              {penaltyAmount > 0 && (
                <div className="pbm-summary-row" style={{ color: '#dc2626' }}>
                  <span>Late Overdue Penalty:</span>
                  <span style={{ color: '#dc2626' }}>+{peso(penaltyAmount)}</span>
                </div>
              )}
              <div className="pbm-summary-row pbm-total-row">
                <span className="pbm-total-label">Grand Total Due:</span>
                <span className="pbm-total-value">{peso(grandTotal)}</span>
              </div>
            </div>

            {/* Exact Cash Verification Checkbox */}
            <div className="pbm-verify-box" onClick={() => setConfirmedCheck(!confirmedCheck)}>
              <input
                type="checkbox"
                id="confirmExactCash"
                checked={confirmedCheck}
                onChange={(e) => setConfirmedCheck(e.target.checked)}
                onClick={(e) => e.stopPropagation()}
              />
              <label htmlFor="confirmExactCash" onClick={(e) => e.stopPropagation()}>
                I confirm that I have collected and counted the exact cash of <strong>{peso(grandTotal)}</strong> from the resident.
              </label>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="pbm-modal-actions">
            <button
              type="button"
              className="pbm-cancel-btn"
              onClick={onClose}
              disabled={submitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="pbm-submit-btn"
              disabled={!confirmedCheck || submitting}
            >
              {submitting ? 'Recording...' : `Record ${peso(grandTotal)} cash`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PayBillModal;
