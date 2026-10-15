import React, { useState, useEffect } from 'react';
import './PayViolationModal.css';

const getViolationTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('noise')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('parking')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('trash')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('pet')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  return { bg: '#fee2e2', text: '#dc2626' };
};

function PayViolationModal({ show, violation, onClose, onSubmit }) {
  const [cashTendered, setCashTendered] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (!show) {
      setCashTendered('');
      setErrorMsg('');
      setProcessingPayment(false);
    }
  }, [show]);

  if (!show || !violation) return null;

  const penaltyAmount = parseFloat(violation.penalty || 0);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const cashValue = parseFloat(cashTendered);
    if (isNaN(cashValue) || cashValue <= 0) {
      setErrorMsg('Please enter a valid positive amount.');
    } else if (cashValue >= penaltyAmount) {
      setErrorMsg('');
      const change = cashValue - penaltyAmount;
      await handleCashPayment(cashValue, change);
    } else {
      setErrorMsg('Insufficient cash tendered!');
    }
  };

  const handleCashPayment = async (cashValue, changeAmount) => {
    try {
      setProcessingPayment(true);
      setErrorMsg('');

      const response = await fetch(`/api/violations/${violation.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          status: 'paid',
          cashTendered: cashValue,
          changeAmount: changeAmount
        }),
      });

      const data = await response.json();
      if (response.ok) {
        onSubmit?.({ success: true, message: 'Cash payment confirmed and recorded successfully!', data });
        onClose?.();
      } else {
        setErrorMsg(data.error || 'Payment failed');
      }
    } catch {
      setErrorMsg('Failed to submit payment');
    } finally {
      setProcessingPayment(false);
    }
  };

  const peso = (amount) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);
  };

  return (
    <div className="pvm-modal-overlay" onClick={onClose}>
      <div className="pvm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="pvm-modal-header">
          <h3 className="pvm-modal-title">Pay Violation</h3>
        </div>

        {/* Form Body */}
        <form className="pvm-modal-form" onSubmit={handleSubmit}>
          <div className="pvm-form-body">
            {/* Violation Summary */}
            <div className="pvm-violation-summary">
              <div className="pvm-summary-row">
                <span>Violation Type:</span>
                <strong style={{ display: 'inline-block', padding: '2px 6px', borderRadius: '4px', backgroundColor: getViolationTypeColor(violation.violationType).bg, color: getViolationTypeColor(violation.violationType).text }}>{violation.violationType || 'N/A'}</strong>
              </div>
              <div className="pvm-summary-row">
                <span>Reference:</span>
                <strong>{violation.referenceNumber || `V - ${violation.id.toString().padStart(2, '0')}`}</strong>
              </div>
              <div className="pvm-summary-row">
                <span>Date Issued:</span>
                <strong>{violation.dateIssued ? new Date(violation.dateIssued).toLocaleDateString('en-PH') : 'N/A'}</strong>
              </div>
              <div className="pvm-summary-row pvm-total-row">
                <span>Penalty Amount:</span>
                <strong className="pvm-amount-due">{peso(penaltyAmount)}</strong>
              </div>
            </div>

            {/* Cash Tendered */}
            <div className="pvm-form-group">
              <label htmlFor="cashTendered">Cash Tendered (₱) <span className="required">*</span></label>
              <input
                type="number"
                id="cashTendered"
                value={cashTendered}
                onChange={(e) => setCashTendered(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min={penaltyAmount}
                required
              />
            </div>

            {parseFloat(cashTendered) > 0 && (
              <div className="pvm-change-container">
                <span className="pvm-change-label">Change (Sukli):</span>
                <span className={`pvm-change-value ${parseFloat(cashTendered) < penaltyAmount ? 'pvm-insufficient' : 'pvm-sufficient'}`}>
                  {peso((parseFloat(cashTendered) || 0) - penaltyAmount)}
                </span>
              </div>
            )}

            {errorMsg && (
              <div className="pvm-error-message" style={{ color: 'red', marginTop: '10px', fontSize: '14px', textAlign: 'center' }}>
                {errorMsg}
              </div>
            )}
          </div>

          {/* Action Footer */}
          <div className="pvm-modal-actions">
            <button type="button" className="pvm-cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button
              type="submit"
              className="pvm-submit-btn"
              disabled={parseFloat(cashTendered) < penaltyAmount || !cashTendered || processingPayment}
            >
              {processingPayment ? 'Processing...' : 'Confirm'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PayViolationModal;
