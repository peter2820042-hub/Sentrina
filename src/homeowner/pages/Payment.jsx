import React, { useState, useEffect } from 'react';
import './Payment.css';
import { useToast } from '../../contexts/ToastContext';

function Payment({ user }) {
  const { showToast } = useToast();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedItems, setSelectedItems] = useState([]);
  const [processingPayment, setProcessingPayment] = useState(false);

  const lotNumber = user?.lotNumber;
  const residentName = user?.fullName || 'Resident';

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const isOverdue = (dueDate) => dueDate && new Date(dueDate) < new Date();

  function CheckIcon() {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" width="14" height="14">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    );
  }
  function BillIcon() {
    return (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="22" height="22">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
      </svg>
    );
  }

  useEffect(() => {
    const fetchData = async () => {
      if (!lotNumber) {
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const response = await fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}/unpaid-items`);
        if (!response.ok) throw new Error('Failed to fetch items');
        const data = await response.json();
        setBills(data.bills || []);
      } catch (err) {
        showToast('error', err.message || 'Failed to connect to server');
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [lotNumber, showToast]);

  const totalDue = bills.reduce((sum, b) => sum + b.amount, 0);
  const selectedItemsTotal = selectedItems.reduce((sum, item) => sum + item.amount, 0);
  const totalSelected = selectedItemsTotal;
  const selectedCount = selectedItems.length;

  const handleItemToggle = (item) => {
    const key = `${item.type}-${item.id}`;
    setSelectedItems(prev => {
      const exists = prev.find(i => `${i.type}-${i.id}` === key);
      if (exists) return prev.filter(i => `${i.type}-${i.id}` !== key);
      return [...prev, item];
    });
  };

  const handleSelectAllBills = () => {
    const allItems = bills.map(b => ({ ...b, type: 'bill' }));
    if (selectedItems.length === allItems.length && allItems.length > 0) setSelectedItems([]);
    else setSelectedItems(allItems);
  };

  const handleConfirmPayment = async () => {
    const items = selectedItems.map(item => {
      return { billId: item.id, billNumber: item.billNumber, amount: item.amount, type: 'bill', billType: item.billType, billingPeriod: item.billingPeriod };
    });

    try {
      setProcessingPayment(true);
      const response = await fetch('/api/payments/multi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_number: lotNumber,
          resident_name: residentName,
          amount: totalSelected,
          payment_method: 'Cash',
          items,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        showToast('success', data.message || `Payment submitted successfully!`);
        const refreshResponse = await fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}/unpaid-items`);
        const refreshData = await refreshResponse.json();
        setBills(refreshData.bills || []);
        setSelectedItems([]);
      } else {
        showToast('error', data.error || 'Payment failed');
      }
    } catch {
      showToast('error', 'Failed to submit payment');
    } finally {
      setProcessingPayment(false);
    }
  };

  const hasUnpaidItems = bills.length > 0;

  return (
    <div className="hp-new-page">
      <div className="hp-new-header">
        <div>
          <h1 className="hp-new-title">Pay Bills</h1>
          <p className="hp-new-subtitle">Select the items you want to settle today.</p>
        </div>
        <div className="hp-new-total-badge">
          <span className="label">Total Outstanding</span>
          <span className="amount">{formatCurrency(totalDue)}</span>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '100px 0', color: '#64748b' }}>
          Loading your balances...
        </div>
      ) : !hasUnpaidItems ? (
        <div className="hp-empty-state">
          <div className="hp-empty-icon">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="40" height="40">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <h2>All caught up!</h2>
          <p>You have no unpaid bills. Great job!</p>
        </div>
      ) : (
        <div className="hp-new-layout">
          <div className="hp-new-left">
            {bills.length > 0 && (
              <div className="hp-list-section">
                <div className="hp-list-header">
                  <div className="hp-list-title-wrap">
                    <div className="hp-list-icon bills"><BillIcon /></div>
                    <div>
                      <h3 className="hp-list-title">Association Bills</h3>
                      <span className="hp-list-count">{bills.length} unpaid items</span>
                    </div>
                  </div>
                  <button className="hp-select-all" onClick={handleSelectAllBills}>
                    {selectedItems.length === bills.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>
                <div className="hp-list-body">
                  {bills.map(bill => {
                    const key = `bill-${bill.id}`;
                    const isSelected = selectedItems.some(i => `${i.type}-${i.id}` === key);
                    const isBillOverdue = isOverdue(bill.dueDate);
                    return (
                      <div
                        key={bill.id}
                        className={`hp-item-row ${isSelected ? 'selected' : ''}`}
                        onClick={() => handleItemToggle({ ...bill, type: 'bill' })}
                      >
                        <div className="hp-checkbox">
                          {isSelected && <CheckIcon />}
                        </div>
                        <div className="hp-item-details">
                          <div className="hp-item-top">
                            <span className="hp-item-name">{bill.billNumber}</span>
                            <span className={`hp-item-tag ${isBillOverdue ? 'overdue' : 'pending'}`}>
                              {isBillOverdue ? 'Overdue' : bill.status}
                            </span>
                          </div>
                          <div className="hp-item-meta">
                            {bill.billType} {bill.billingPeriod ? `· ${bill.billingPeriod}` : ''} · Due {formatDate(bill.dueDate)}
                          </div>
                        </div>
                        <div className="hp-item-amount">{formatCurrency(bill.amount)}</div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="hp-new-right">
            <div className="hp-summary-sidebar">
              <h2 className="hp-summary-title">Payment Summary</h2>

              <div className="hp-summary-line">
                <span>Selected Items ({selectedCount})</span>
                <span className="val">{formatCurrency(selectedItemsTotal)}</span>
              </div>

              <div className="hp-summary-total">
                <span>Total Amount</span>
                <span className="val">{formatCurrency(totalSelected)}</span>
              </div>

              <button
                className="hp-checkout-btn"
                disabled={selectedCount === 0}
                onClick={handleConfirmPayment}
              >
                {processingPayment ? 'Processing...' : 'Pay Cash'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payment;
