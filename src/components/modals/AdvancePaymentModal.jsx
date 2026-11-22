import React, { useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import './AdvancePaymentModal.css';

export default function AdvancePaymentModal({
  show,
  onClose,
  residents = [],
  onSuccess
}) {
  const { showToast } = useToast();
  const [selectedHomeownerId, setSelectedHomeownerId] = useState('');
  const [amount, setAmount] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmPhysicalCash, setConfirmPhysicalCash] = useState(false);

  if (!show) return null;

  const selectedResident = residents.find(r => String(r.id) === String(selectedHomeownerId));
  const currentCredit = selectedResident?.creditBalance || 0;
  const numAmount = parseFloat(amount) || 0;
  const projectedCredit = currentCredit + numAmount;

  const peso = (val) =>
    new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(val || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedHomeownerId) {
      showToast('Please select a homeowner.', 'warning');
      return;
    }
    if (numAmount <= 0) {
      showToast('Please enter a valid positive cash amount.', 'warning');
      return;
    }
    if (!confirmPhysicalCash) {
      showToast('Please confirm receipt of physical cash.', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const res = await fetch('/api/bills/advance-credit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify({
          homeowner_id: selectedHomeownerId,
          amount: numAmount
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to record advance payment.');
      }

      showToast(`₱${numAmount.toLocaleString('en-PH', { minimumFractionDigits: 2 })} Advance Credit added successfully!`, 'success');
      setSelectedHomeownerId('');
      setAmount('');
      setConfirmPhysicalCash(false);
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error(err);
      showToast(err.message || 'Error processing advance payment.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="apm-modal-overlay" onClick={onClose}>
      <div className="apm-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="apm-modal-header">
          <span className="apm-header-badge">OTC CASH ADVANCE</span>
          <h2 className="apm-modal-title">Accept Advance Payment</h2>
          <p className="apm-modal-subtitle">Directly top up resident credit wallet for automatic bill settlements.</p>
          <button type="button" className="apm-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit}>
          <div className="apm-modal-form">
            {/* Select Homeowner */}
            <div className="apm-form-group">
              <label htmlFor="advanceResident" className="apm-label">
                Select Resident Account <span className="req">*</span>
              </label>
              <select
                id="advanceResident"
                className="apm-select"
                value={selectedHomeownerId}
                onChange={(e) => setSelectedHomeownerId(e.target.value)}
                required
              >
                <option value="">-- Choose Homeowner (Block / Lot) --</option>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    Block {r.block} Lot {r.lotNumber} — {r.fullName || `${r.firstName || ''} ${r.lastName || ''}`.trim()}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Resident Profile Card & Credit Comparison */}
            {selectedResident && (
              <div className="apm-balance-card">
                <div className="apm-resident-header">
                  <div>
                    <div className="apm-resident-name">
                      {selectedResident.fullName || `${selectedResident.firstName || ''} ${selectedResident.lastName || ''}`.trim()}
                    </div>
                    <div className="apm-resident-lot">
                      Block {selectedResident.block} • Lot {selectedResident.lotNumber}
                    </div>
                  </div>
                  <span className="apm-resident-pill">
                    Active Resident
                  </span>
                </div>

                <div className="apm-balance-grid">
                  <div className="apm-balance-box">
                    <div className="apm-balance-title">Current Balance</div>
                    <div className="apm-balance-val">{peso(currentCredit)}</div>
                  </div>
                  <div className="apm-balance-box projected">
                    <div className="apm-balance-title">Projected Balance</div>
                    <div className="apm-balance-val">{peso(projectedCredit)}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Cash Amount Input */}
            <div className="apm-form-group">
              <label htmlFor="advanceAmount" className="apm-label">
                Cash Tendered Amount <span className="req">*</span>
              </label>
              <input
                id="advanceAmount"
                type="number"
                step="0.01"
                min="1"
                className="apm-input"
                placeholder="₱0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />

              {/* Quick Amount Suggestion Pills */}
              <div className="apm-quick-pills">
                {[1000, 2000, 3000, 5000, 10000].map((quickVal) => (
                  <button
                    key={quickVal}
                    type="button"
                    className={`apm-pill-btn ${String(amount) === String(quickVal) ? 'active' : ''}`}
                    onClick={() => setAmount(quickVal.toString())}
                  >
                    +₱{quickVal.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Exact Cash Verification Checkbox */}
            <div
              className="apm-verify-card"
              onClick={() => setConfirmPhysicalCash(!confirmPhysicalCash)}
            >
              <input
                type="checkbox"
                id="confirmCashAdvance"
                className="apm-verify-checkbox"
                checked={confirmPhysicalCash}
                onChange={(e) => setConfirmPhysicalCash(e.target.checked)}
                onClick={(e) => e.stopPropagation()}
              />
              <label htmlFor="confirmCashAdvance" className="apm-verify-text" onClick={(e) => e.stopPropagation()}>
                I confirm that I have collected and counted the exact physical cash of <strong>{peso(numAmount)}</strong> for advance credit wallet top-up.
              </label>
            </div>
          </div>

          {/* Action Footer */}
          <div className="apm-modal-footer">
            <button
              type="button"
              className="apm-btn-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="apm-btn-submit"
              disabled={isSubmitting || !confirmPhysicalCash || numAmount <= 0 || !selectedHomeownerId}
            >
              {isSubmitting ? 'Recording...' : 'Confirm Cash Top-up'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
