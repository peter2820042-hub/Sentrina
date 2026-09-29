import React, { useState, useEffect } from 'react';
import './PayCashModal.css';


const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association') || t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


function PayCashModal({ show, bill, onClose, onSubmit }) {
  const [cashTendered, setCashTendered] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  
  useEffect(() => {
    if (!show) {
      setCashTendered('');
      setErrorMsg('');
    }
  }, [show]);

  if (!show || !bill) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    const cashValue = parseFloat(cashTendered);
    if (isNaN(cashValue) || cashValue <= 0) {
      setErrorMsg('Please enter a valid positive amount.');
    } else if (cashValue >= parseFloat(bill.amount)) {
      setErrorMsg('');
      const change = cashValue - parseFloat(bill.amount);
      onSubmit(bill, cashValue, change);
    } else {
      setErrorMsg('Insufficient cash tendered!');
    }
  };

  const peso = (amount) => {
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);
  };

  return (
    <div className="pcm-modal-overlay" onClick={onClose}>
      <div className="pcm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="pcm-modal-header">
          <h3 className="pcm-modal-title">Process Cash Payment</h3>
        </div>

        {/* Form Body */}
        <form className="pcm-modal-form" onSubmit={handleSubmit}>
          <div className="pcm-form-body">
            
            <div className="pcm-bill-summary">
              <div className="pcm-summary-row">
                <span>Resident:</span>
                <strong>{bill.residentName || 'N/A'} (Blk {bill.block} Lot {bill.lotNumber})</strong>
              </div>
              <div className="pcm-summary-row">
                <span>Bill Type:</span>
                <strong style={{ display: 'inline-block', padding: '2px 6px', borderRadius: '4px', backgroundColor: getBillTypeColor(bill.billType).bg, color: getBillTypeColor(bill.billType).text }}>{bill.billType || 'N/A'}</strong>
              </div>
              <div className="pcm-summary-row pcm-total-row">
                <span>Total Amount Due:</span>
                <strong className="pcm-amount-due">{peso(bill.amount)}</strong>
              </div>
            </div>

            <div className="pcm-form-group">
              <label htmlFor="cashTendered">Cash Tendered (₱) <span className="required">*</span></label>
              <input
                type="number"
                id="cashTendered"
                value={cashTendered}
                onChange={(e) => setCashTendered(e.target.value)}
                placeholder="0.00"
                step="0.01"
                min={bill.amount}
                required
              />
            </div>

            {parseFloat(cashTendered) > 0 && (
              <div className="pcm-change-container">
                <span className="pcm-change-label">Change (Sukli):</span>
                <span className={`pcm-change-value ${parseFloat(cashTendered) < parseFloat(bill.amount) ? 'pcm-insufficient' : 'pcm-sufficient'}`}>
                  {peso((parseFloat(cashTendered) || 0) - parseFloat(bill.amount))}
                </span>
              </div>
            )}
            
            {errorMsg && (
              <div className="pcm-error-message" style={{ color: 'red', marginTop: '10px', fontSize: '14px', textAlign: 'center' }}>
                {errorMsg}
              </div>
            )}

          </div>

          {/* Action Footer */}
          <div className="pcm-modal-actions">
            <button type="button" className="pcm-cancel-btn" onClick={onClose}>
              Cancel
            </button>
            <button 
              type="submit" 
              className="pcm-submit-btn"
              disabled={parseFloat(cashTendered) < parseFloat(bill.amount) || !cashTendered}
            >
              Confirm
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PayCashModal;
