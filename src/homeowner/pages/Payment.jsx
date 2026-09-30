import React, { useState, useEffect } from 'react';
import PageHeader from '../../layouts/PageHeader';
import Button from '../../components/buttons/Button';
import './Payment.css';
import { useToast } from '../../contexts/ToastContext';


const CreditCardIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
    <line x1="1" y1="10" x2="23" y2="10" />
  </svg>
);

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
    <div className="hp-new-page" style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '40px' }}>
      <PageHeader 
        icon={<CreditCardIcon />}
        title="Pay Bills"
        subtitle="Select the items you want to settle today."
        infoNotice={{ label: 'Payment Note', text: 'Select one or more outstanding bills to pay. Payments will be submitted for verification.' }}
        actions={
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600' }}>Total Outstanding</span>
            <span style={{ fontSize: '24px', fontWeight: '700', color: '#1e293b' }}>{formatCurrency(totalDue)}</span>
          </div>
        }
      />

      {loading ? (
        <div style={{ textAlign: 'center', padding: '100px 0', color: '#64748b' }}>
          Loading your balances...
        </div>
      ) : !hasUnpaidItems ? (
        <section className="vt-table-section" style={{ marginTop: '24px' }}>
          <div className="vt-table-container">
            <table className="vt-table">
              <tbody>
                <tr>
                  <td className="vt-empty-row">
                    <div className="vt-empty-state-in-table">
                      <div className="vt-empty-check-icon">✓</div>
                      <div className="vt-empty-text">
                        <p className="vt-empty-title">You're all caught up!</p>
                        <p className="vt-empty-message">No outstanding bills to pay at this time.</p>
                      </div>
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 320px', gap: '24px', marginTop: '24px', alignItems: 'start' }}>
          
          <div className="vt-table-section" style={{ margin: 0 }}>
            <div className="vt-section-header">
              <h3 className="vt-section-title">Outstanding Bills</h3>
            </div>
            <div className="vt-table-container">
              <table className="vt-table">
                <thead>
                  <tr>
                    <th className="vt-th" style={{ width: '40px', textAlign: 'center' }}>
                      <input 
                        type="checkbox" 
                        checked={selectedItems.length === bills.length && bills.length > 0}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setSelectedItems(bills.map(b => ({ ...b, type: 'bill' })));
                          } else {
                            setSelectedItems([]);
                          }
                        }}
                        style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#1d4ed8' }}
                      />
                    </th>
                    <th className="vt-th">Bill Number</th>
                    <th className="vt-th">Details</th>
                    <th className="vt-th">Due Date</th>
                    <th className="vt-th">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {bills.map(bill => {
                    const key = `bill-${bill.id}`;
                    const isSelected = selectedItems.some(i => `${i.type}-${i.id}` === key);
                    const isBillOverdue = isOverdue(bill.dueDate);
                    
                    return (
                      <tr 
                        key={bill.id} 
                        className={`vt-tr ${isSelected ? 'vt-tr-selected' : ''}`}
                        onClick={() => handleItemToggle({ ...bill, type: 'bill' })}
                        style={{ cursor: 'pointer', backgroundColor: isSelected ? '#f8fafc' : 'white' }}
                      >
                        <td className="vt-td" style={{ textAlign: 'center' }}>
                          <input 
                            type="checkbox" 
                            checked={isSelected}
                            readOnly
                            style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#1d4ed8', pointerEvents: 'none' }}
                          />
                        </td>
                        <td className="vt-td" style={{ fontWeight: '600', color: '#1e293b' }}>
                          {bill.billNumber}
                        </td>
                        <td className="vt-td">
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: '500' }}>{bill.billType}</span>
                            <span style={{ fontSize: '12px', color: '#64748b' }}>{bill.billingPeriod ? `For ${bill.billingPeriod}` : '-'}</span>
                          </div>
                        </td>
                        <td className="vt-td">
                          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                            <span>{formatDate(bill.dueDate)}</span>
                            {isBillOverdue ? (
                              <span style={{ display: 'inline-block', padding: '2px 8px', fontSize: '11px', fontWeight: '600', color: '#ef4444', backgroundColor: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', marginTop: '4px' }}>Overdue</span>
                            ) : (
                              <span style={{ display: 'inline-block', padding: '2px 8px', fontSize: '11px', fontWeight: '600', color: '#f59e0b', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', marginTop: '4px' }}>Pending</span>
                            )}
                          </div>
                        </td>
                        <td className="vt-td" style={{ fontWeight: '700', color: '#1e293b' }}>
                          {formatCurrency(bill.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div style={{ background: '#ffffff', borderRadius: '12px', border: '1px solid #e2e8f0', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.05)', overflow: 'hidden', position: 'sticky', top: '24px' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid #f1f5f9', backgroundColor: '#f8fafc' }}>
              <h2 style={{ fontSize: '16px', fontWeight: '700', color: '#0f172a', margin: 0 }}>Payment Summary</h2>
            </div>
            
            <div style={{ padding: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', color: '#475569', fontSize: '14px' }}>
                <span>Selected Items ({selectedCount})</span>
                <span style={{ fontWeight: '600', color: '#1e293b' }}>{formatCurrency(selectedItemsTotal)}</span>
              </div>
              
              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '24px', paddingTop: '16px', borderTop: '1px dashed #cbd5e1', color: '#0f172a', fontSize: '16px', fontWeight: '700' }}>
                <span>Total Amount</span>
                <span>{formatCurrency(totalSelected)}</span>
              </div>
              
              <button
                disabled={selectedCount === 0 || processingPayment}
                onClick={handleConfirmPayment}
                style={{ 
                  marginTop: '28px', 
                  width: '100%', 
                  padding: '14px', 
                  backgroundColor: selectedCount === 0 ? '#cbd5e1' : '#1d4ed8', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '8px', 
                  fontSize: '15px', 
                  fontWeight: '600', 
                  cursor: selectedCount === 0 ? 'not-allowed' : 'pointer',
                  transition: 'background-color 0.2s',
                  boxShadow: selectedCount > 0 ? '0 4px 6px -1px rgba(29, 78, 216, 0.3)' : 'none'
                }}
              >
                {processingPayment ? 'Processing...' : 'Proceed to Payment'}
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );

}

export default Payment;
