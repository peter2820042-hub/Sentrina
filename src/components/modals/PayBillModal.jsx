import React, { useState, useEffect } from 'react';
import './PayBillModal.css';
import { getBillTypeColor } from '../cards/OperationsCards';

function PayBillModal({ show, bill, onClose, onSubmit, isAdmin = false, onWaivePenalty }) {
  const [confirmedCheck, setConfirmedCheck] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [waivingPenalty, setWaivingPenalty] = useState(false);
  const [cashTendered, setCashTendered] = useState('');

  const baseAmount = parseFloat(bill?.amount || 0);
  const penaltyAmount = parseFloat(bill?.penaltyAmount || bill?.penalty_amount || 0);
  const grandTotal = baseAmount + penaltyAmount;

  useEffect(() => {
    if (show && bill) {
      const b = parseFloat(bill.amount || 0);
      const p = parseFloat(bill.penaltyAmount || bill.penalty_amount || 0);
      setCashTendered(String(b + p));
      setConfirmedCheck(false);
    }
  }, [show, bill]);

  if (!show || !bill) return null;

  const numCash = parseFloat(cashTendered);
  const isCashValid = !isNaN(numCash) && numCash >= grandTotal;
  const changeDue = isCashValid ? Math.max(0, numCash - grandTotal) : 0;

  const peso = (amount) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);
  };

  const handleConfirmCash = async (e) => {
    e.preventDefault();
    if (!confirmedCheck || !isCashValid) return;
    setSubmitting(true);
    try {
      await onSubmit(bill, numCash, Number(changeDue.toFixed(2)));
    } finally {
      setSubmitting(false);
    }
  };

  const handleWaive = async () => {
    if (!onWaivePenalty || penaltyAmount <= 0 || waivingPenalty) return;
    setWaivingPenalty(true);
    try {
      await onWaivePenalty(bill);
    } finally {
      setWaivingPenalty(false);
    }
  };

  const quickAmounts = Array.from(new Set([grandTotal, Math.ceil(grandTotal / 500) * 500, 1000, 1500, 2000]))
    .filter((v) => v >= grandTotal)
    .sort((a, b) => a - b)
    .slice(0, 4);

  return (
    <div className="pbm-modal-overlay" onClick={onClose}>
      <div className="pbm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="pbm-modal-header">
          <h3 className="pbm-modal-title">Cash Payment</h3>
          <button type="button" className="pbm-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form className="pbm-modal-form" onSubmit={handleConfirmCash}>
          <div className="pbm-form-body">
            {/* Resident Information Header Box */}
            <div className="pbm-resident-card">
              <div className="pbm-resident-info">
                <span className="pbm-resident-name">{bill.residentName || bill.recipientName || 'N/A'}</span>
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
                <div className="pbm-summary-row" style={{ color: '#dc2626', alignItems: 'center' }}>
                  <span>Late Overdue Penalty:</span>
                  <span style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#dc2626' }}>
                    +{peso(penaltyAmount)}
                    {isAdmin && onWaivePenalty && (
                      <button
                        type="button"
                        onClick={handleWaive}
                        disabled={waivingPenalty}
                        style={{
                          padding: '2px 8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          color: '#b91c1c',
                          background: '#fee2e2',
                          border: '1px solid #fecaca',
                          borderRadius: '4px',
                          cursor: waivingPenalty ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {waivingPenalty ? 'Waiving...' : 'Waive Penalty'}
                      </button>
                    )}
                  </span>
                </div>
              )}
              <div className="pbm-summary-row pbm-total-row">
                <span className="pbm-total-label">Grand Total Due:</span>
                <span className="pbm-total-value">{peso(grandTotal)}</span>
              </div>
            </div>

            {/* Cash Received & Change Calculator */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label htmlFor="cashTenderedInput" style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>
                  Cash Received (₱)
                </label>
                <input
                  id="cashTenderedInput"
                  type="number"
                  step="0.01"
                  min={grandTotal}
                  value={cashTendered}
                  onChange={(e) => setCashTendered(e.target.value)}
                  required
                  style={{
                    height: '38px',
                    padding: '0 10px',
                    borderRadius: '6px',
                    border: isCashValid ? '1px solid #cbd5e1' : '1px solid #ef4444',
                    fontSize: '14px',
                    fontWeight: 700,
                    color: '#0f172a'
                  }}
                />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <label style={{ fontSize: '12px', fontWeight: 700, color: '#334155' }}>
                  Change Due (Sukli)
                </label>
                <div style={{
                  height: '38px',
                  padding: '0 10px',
                  borderRadius: '6px',
                  border: '1px solid #e2e8f0',
                  background: '#f8fafc',
                  display: 'flex',
                  alignItems: 'center',
                  fontSize: '14px',
                  fontWeight: 800,
                  color: changeDue > 0 ? '#059669' : '#64748b'
                }}>
                  {peso(changeDue)}
                </div>
              </div>
            </div>

            {/* Quick Cash Buttons */}
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {quickAmounts.map((amt) => (
                <button
                  key={amt}
                  type="button"
                  onClick={() => setCashTendered(String(amt))}
                  style={{
                    padding: '4px 10px',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    borderRadius: '6px',
                    border: Number(cashTendered) === amt ? '1px solid #0B2239' : '1px solid #cbd5e1',
                    background: Number(cashTendered) === amt ? '#0B2239' : '#ffffff',
                    color: Number(cashTendered) === amt ? '#ffffff' : '#334155',
                    cursor: 'pointer'
                  }}
                >
                  {amt === grandTotal ? `Exact (${peso(amt)})` : peso(amt)}
                </button>
              ))}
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
                I confirm that I have collected <strong>{peso(isCashValid ? numCash : grandTotal)}</strong> cash{changeDue > 0 ? ` and returned ${peso(changeDue)} change` : ''}.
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
              disabled={!confirmedCheck || !isCashValid || submitting}
            >
              {submitting ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PayBillModal;
