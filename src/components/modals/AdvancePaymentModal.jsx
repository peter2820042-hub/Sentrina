import React, { useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import './PayBillModal.css';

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
    <div className="pbm-modal-overlay" onClick={onClose}>
      <div className="pbm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header - Sentrina Navy #0B2239 */}
        <div className="pbm-modal-header">
          <h3 className="pbm-modal-title">Accept Advance Payment</h3>
          <button type="button" className="pbm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form className="pbm-modal-form" onSubmit={handleSubmit}>
          <div className="pbm-form-body">
            
            {/* Select Homeowner */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="advanceResident" style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
                Select Resident Account <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <select
                id="advanceResident"
                value={selectedHomeownerId}
                onChange={(e) => setSelectedHomeownerId(e.target.value)}
                required
                style={{
                  height: 44,
                  borderRadius: 10,
                  border: '1px solid #cbd5e1',
                  padding: '0 12px',
                  fontSize: 14,
                  fontWeight: 500,
                  color: '#0f172a',
                  background: '#ffffff',
                  outline: 'none',
                  boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                }}
              >
                <option value="">-- Choose Homeowner (Block / Lot) --</option>
                {residents.map((r) => (
                  <option key={r.id} value={r.id}>
                    Block {r.block} Lot {r.lotNumber} — {r.fullName || `${r.firstName} ${r.lastName}`}
                  </option>
                ))}
              </select>
            </div>

            {/* Selected Resident Profile Card & Credit Comparison */}
            {selectedResident && (
              <div style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                borderRadius: 12,
                padding: '16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 12
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #e2e8f0', paddingBottom: 10 }}>
                  <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: '#0f172a' }}>
                      {selectedResident.fullName || `${selectedResident.firstName} ${selectedResident.lastName}`}
                    </div>
                    <div style={{ fontSize: 12, fontWeight: 600, color: '#64748b' }}>
                      Block {selectedResident.block} • Lot {selectedResident.lotNumber}
                    </div>
                  </div>
                  <span style={{
                    background: '#e0f2fe',
                    color: '#0369a1',
                    fontSize: 11,
                    fontWeight: 700,
                    padding: '3px 8px',
                    borderRadius: 6
                  }}>
                    ACTIVE RESIDENT
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                  <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: 8, padding: '10px 12px' }}>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#64748b', textTransform: 'uppercase' }}>Current Balance</div>
                    <div style={{ fontSize: 16, fontWeight: 700, color: '#334155', marginTop: 2 }}>{peso(currentCredit)}</div>
                  </div>
                  <div style={{ background: '#ecfdf5', border: '1px solid #a7f3d0', borderRadius: 8, padding: '10px 12px', textAlign: 'right' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: '#065f46', textTransform: 'uppercase' }}>Projected Balance</div>
                    <div style={{ fontSize: 16, fontWeight: 800, color: '#059669', marginTop: 2 }}>{peso(projectedCredit)}</div>
                  </div>
                </div>
              </div>
            )}

            {/* Cash Amount Input */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label htmlFor="advanceAmount" style={{ fontSize: 13, fontWeight: 700, color: '#334155' }}>
                Cash Tendered Amount <span style={{ color: '#ef4444' }}>*</span>
              </label>
              <div style={{ position: 'relative' }}>
                <span style={{
                  position: 'absolute',
                  left: 14,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  fontSize: 16,
                  fontWeight: 700,
                  color: '#64748b'
                }}>
                  ₱
                </span>
                <input
                  id="advanceAmount"
                  type="number"
                  step="0.01"
                  min="1"
                  placeholder="0.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    height: 46,
                    borderRadius: 10,
                    border: '1px solid #cbd5e1',
                    paddingLeft: 32,
                    paddingRight: 14,
                    fontSize: 17,
                    fontWeight: 700,
                    color: '#0f172a',
                    outline: 'none',
                    boxShadow: '0 1px 2px rgba(0,0,0,0.03)'
                  }}
                />
              </div>

              {/* Quick Amount Suggestion Pills */}
              <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                {[1000, 2000, 3000, 6000, 12000].map((quickVal) => (
                  <button
                    key={quickVal}
                    type="button"
                    onClick={() => setAmount(quickVal.toString())}
                    style={{
                      background: String(amount) === String(quickVal) ? '#0B2239' : '#f1f5f9',
                      color: String(amount) === String(quickVal) ? '#ffffff' : '#475569',
                      border: 'none',
                      borderRadius: 6,
                      padding: '4px 8px',
                      fontSize: 11,
                      fontWeight: 600,
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    +₱{quickVal.toLocaleString()}
                  </button>
                ))}
              </div>
            </div>

            {/* Exact Cash Verification Checkbox */}
            <div
              className="pbm-verify-box"
              onClick={() => setConfirmPhysicalCash(!confirmPhysicalCash)}
              style={{ marginTop: 4 }}
            >
              <input
                type="checkbox"
                id="confirmCashAdvance"
                checked={confirmPhysicalCash}
                onChange={(e) => setConfirmPhysicalCash(e.target.checked)}
                onClick={(e) => e.stopPropagation()}
              />
              <label htmlFor="confirmCashAdvance" onClick={(e) => e.stopPropagation()}>
                I confirm that I have collected and counted the exact physical cash of <strong>{peso(numAmount)}</strong> for advance credit top-up.
              </label>
            </div>

          </div>

          {/* Action Footer */}
          <div className="pbm-modal-actions">
            <button
              type="button"
              className="pbm-cancel-btn"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="pbm-submit-btn"
              disabled={isSubmitting || !confirmPhysicalCash || numAmount <= 0 || !selectedHomeownerId}
            >
              {isSubmitting ? 'Recording...' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
