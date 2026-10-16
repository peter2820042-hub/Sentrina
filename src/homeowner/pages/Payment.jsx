import React, { useState, useEffect } from 'react';
import PageHeader from '../../layouts/PageHeader';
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

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 10;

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
        const data = await response.json();
        const billsOnly = (data.bills || []).filter(item => 
          item.type !== 'violation' && 
          !String(item.billType || '').toLowerCase().includes('violation') &&
          !String(item.billNumber || '').toUpperCase().startsWith('VR-') &&
          !String(item.billNumber || '').toUpperCase().startsWith('VIO-')
        );
        setBills(billsOnly);
        setCurrentPage(1); // Reset to page 1 on new data
      } catch (err) {
        console.error('Payment fetch error:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    window.addEventListener('dashboard_update', fetchData);
    return () => window.removeEventListener('dashboard_update', fetchData);
  }, [lotNumber]);

  const totalDue = bills.reduce((sum, b) => sum + b.amount, 0);
  const selectedItemsTotal = selectedItems.reduce((sum, item) => sum + item.amount, 0);
  const totalSelected = selectedItemsTotal;
  const selectedCount = selectedItems.length;

  // Pagination Logic
  const totalItems = bills.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, totalItems);
  const paginatedBills = bills.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const getPageNumbers = (current, total) => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
    if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  const handleItemToggle = (item) => {
    const key = `${item.type}-${item.id}`;
    setSelectedItems(prev => {
      const exists = prev.find(i => `${i.type}-${i.id}` === key);
      if (exists) return prev.filter(i => `${i.type}-${i.id}` !== key);
      return [...prev, item];
    });
  };

  const handleSelectAllCurrentPage = () => {
    const currentPageItems = paginatedBills.map(b => ({ ...b, type: 'bill' }));
    const allSelectedOnPage = currentPageItems.every(pageItem => 
      selectedItems.some(sel => `${sel.type}-${sel.id}` === `${pageItem.type}-${pageItem.id}`)
    );

    if (allSelectedOnPage) {
      // Remove all current page items from selected
      setSelectedItems(prev => prev.filter(sel => 
        !currentPageItems.some(pageItem => `${pageItem.type}-${pageItem.id}` === `${sel.type}-${sel.id}`)
      ));
    } else {
      // Add all current page items to selected (avoiding duplicates)
      setSelectedItems(prev => {
        const newItems = [...prev];
        currentPageItems.forEach(pageItem => {
          if (!newItems.some(sel => `${sel.type}-${sel.id}` === `${pageItem.type}-${pageItem.id}`)) {
            newItems.push(pageItem);
          }
        });
        return newItems;
      });
    }
  };

  const isAllCurrentPageSelected = paginatedBills.length > 0 && paginatedBills.every(pageItem => {
    const itemType = pageItem.type || 'bill';
    return selectedItems.some(sel => `${sel.type}-${sel.id}` === `${itemType}-${pageItem.id}`);
  });



  const submitPayment = async (method) => {
    const items = selectedItems.map(item => {
      return { billId: item.id, billNumber: item.billNumber, amount: item.amount, type: item.type || 'bill', billType: item.billType, billingPeriod: item.billingPeriod };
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
          payment_method: method,
          items,
        }),
      });
      const data = await response.json();
      if (response.ok) {
        
         // If backend returned a checkout url for Paymongo, redirect!
         if (data.checkoutUrl) {
            sessionStorage.setItem('paymongoReturn', 'true');
            sessionStorage.setItem('lastPath', '/payment');
            console.log('[Payment] Set paymongoReturn flag, redirecting to:', data.checkoutUrl);
            window.location.href = data.checkoutUrl;
            return;
         }

        showToast('success', data.message || `Payment submitted successfully!`);
        const refreshResponse = await fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}/unpaid-items`);
        const refreshData = await refreshResponse.json();
        setBills(refreshData.bills || []);
        setSelectedItems([]);
        setCurrentPage(1);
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
        actions={
          <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
            <button
              type="button"
              onClick={() => window.location.href = '/payment-history'}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                padding: '9px 16px',
                background: '#ffffff',
                border: '1.5px solid #cbd5e1',
                borderRadius: '8px',
                color: '#334155',
                fontSize: '0.85rem',
                fontWeight: '600',
                cursor: 'pointer',
                transition: 'all 0.15s'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#2563eb';
                e.currentTarget.style.color = '#2563eb';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.color = '#334155';
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
              Payment History
            </button>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <span style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600' }}>Total Outstanding</span>
              <span style={{ fontSize: '24px', fontWeight: '700', color: '#1e293b' }}>{formatCurrency(totalDue)}</span>
            </div>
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
                        checked={isAllCurrentPageSelected}
                        onChange={handleSelectAllCurrentPage}
                        style={{ cursor: 'pointer', width: '16px', height: '16px', accentColor: '#1d4ed8' }}
                      />
                    </th>
                    <th className="vt-th">Status</th>
                    <th className="vt-th">Bill Number</th>
                    <th className="vt-th">Details</th>
                    <th className="vt-th">Due Date</th>
                    <th className="vt-th">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedBills.map((item) => {
                    const itemType = item.type || 'bill';
                    const key = `${itemType}-${item.id}`;
                    const isSelected = selectedItems.some(i => `${i.type}-${i.id}` === key);
                    
                    return (
                      <tr 
                        key={item.id} 
                        className={`vt-tr ${isSelected ? 'vt-tr-selected' : ''}`}
                        onClick={() => handleItemToggle({ ...item, type: itemType })}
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
                        <td className="vt-td">
                          <span style={{ display: 'inline-block', padding: '2px 8px', fontSize: '11px', fontWeight: '600', color: '#f59e0b', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', textTransform: 'capitalize' }}>{item.status || 'Unpaid'}</span>
                        </td>
                        <td className="vt-td" style={{ fontWeight: '600', color: '#1e293b' }}>
                          {item.billNumber}
                          {itemType === 'violation' && (
                            <span style={{ marginLeft: '8px', display: 'inline-block', padding: '2px 8px', fontSize: '10px', fontWeight: '700', color: '#dc2626', backgroundColor: '#fee2e2', borderRadius: '10px', textTransform: 'uppercase' }}>Violation</span>
                          )}
                        </td>
                        <td className="vt-td">
                          <div style={{ display: 'flex', flexDirection: 'column' }}>
                            <span style={{ fontWeight: '500' }}>{item.billType}</span>
                            <span style={{ fontSize: '12px', color: '#64748b' }}>{item.billingPeriod ? (itemType === 'violation' ? item.billingPeriod : `For ${item.billingPeriod}`) : '-'}</span>
                          </div>
                        </td>
                        <td className="vt-td">
                          <span>{formatDate(item.dueDate)}</span>
                        </td>
                        <td className="vt-td" style={{ fontWeight: '700', color: '#1e293b' }}>
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              
              {totalPages > 1 && (
                <div className="vt-pagination">
                  <div className="vt-pagination-info">
                    Showing {startEntry} to {endEntry} of {totalItems} entries
                  </div>
                  <div className="vt-pagination-controls">
                    <button
                      className="vt-pagination-btn"
                      onClick={() => setCurrentPage(currentPage - 1)}
                      disabled={currentPage === 1}
                    >
                      Previous
                    </button>
                    <div className="vt-pagination-pages">
                      {getPageNumbers(currentPage, totalPages).map((p, idx) =>
                        p === '...' ? (
                          <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                        ) : (
                          <button
                            key={p}
                            className={`vt-pagination-page ${currentPage === p ? 'vt-pagination-page-active' : ''}`}
                            onClick={() => setCurrentPage(p)}
                          >
                            {p}
                          </button>
                        )
                      )}
                    </div>
                    <button
                      className="vt-pagination-btn"
                      onClick={() => setCurrentPage(currentPage + 1)}
                      disabled={currentPage === totalPages}
                    >
                      Next
                    </button>
                  </div>
                </div>
              )}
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
                onClick={() => submitPayment('GCash')}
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
                {processingPayment ? 'Processing...' : 'Pay with GCash (PayMongo)'}
              </button>
            </div>
          </div>

        </div>
      )}
    </div>
  );

}

export default Payment;
