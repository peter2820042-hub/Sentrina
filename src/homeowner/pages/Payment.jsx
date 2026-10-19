import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import '../../components/table/Table.css';
import './Payment.css';
import { useToast } from '../../contexts/ToastContext';

const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association')) return { bg: '#e0e7ff', text: '#4338ca' };
  if (t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};

const CreditCardIcon = () => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
    <line x1="1" y1="10" x2="23" y2="10" />
  </svg>
);

function Payment({ user }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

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
  const [payingBillId, setPayingBillId] = useState(null);

  // Extract unique bill types for select filter
  const billTypeOptions = useMemo(() => {
    const types = Array.from(new Set(bills.map(b => b.billType).filter(Boolean)));
    return [
      { label: 'All Bill Types', value: '' },
      ...types.map(t => ({ label: t, value: t }))
    ];
  }, [bills]);

  // Filtered Bills
  const filteredBills = useMemo(() => {
    return bills.filter((b) => {
      const q = searchQuery.toLowerCase().trim();
      const matchSearch =
        !q ||
        (b.billNumber && b.billNumber.toLowerCase().includes(q)) ||
        (b.billType && b.billType.toLowerCase().includes(q)) ||
        (b.billingPeriod && b.billingPeriod.toLowerCase().includes(q)) ||
        (b.description && b.description.toLowerCase().includes(q));

      const matchType = !filterType || b.billType?.toLowerCase() === filterType.toLowerCase();

      const overdue = isOverdue(b.dueDate);
      const matchStatus =
        !filterStatus ||
        (filterStatus === 'overdue' && overdue) ||
        (filterStatus === 'unpaid' && !overdue);

      const matchDate = !filterDate || (() => {
        const dateToCheck = b.dueDate || b.billingPeriod || b.created_at;
        if (!dateToCheck) return false;
        const d = new Date(dateToCheck);
        if (isNaN(d.getTime())) {
          const parsed = new Date(`${dateToCheck} 1`);
          if (!isNaN(parsed.getTime())) {
            const ym = `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}`;
            return ym === filterDate;
          }
          return false;
        }
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchType && matchStatus && matchDate;
    });
  }, [bills, searchQuery, filterType, filterStatus, filterDate]);

  // Pagination Logic
  const totalItems = filteredBills.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, totalItems);
  const paginatedBills = filteredBills.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const getPageNumbers = (current, total) => {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    if (current <= 4) return [1, 2, 3, 4, 5, '...', total];
    if (current >= total - 3) return [1, '...', total - 4, total - 3, total - 2, total - 1, total];
    return [1, '...', current - 1, current, current + 1, '...', total];
  };

  const handlePayBill = async (bill) => {
    try {
      setPayingBillId(bill.id);
      const items = [{
        billId: bill.id,
        billNumber: bill.billNumber,
        amount: bill.amount,
        type: bill.type || 'bill',
        billType: bill.billType,
        billingPeriod: bill.billingPeriod
      }];

      const response = await fetch('/api/payments/multi', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lot_number: lotNumber,
          resident_name: residentName,
          amount: bill.amount,
          payment_method: 'GCash',
          items,
        }),
      });
      const data = await response.json();
      if (response.ok) {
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
        setCurrentPage(1);
      } else {
        showToast('error', data.error || 'Payment failed');
      }
    } catch {
      showToast('error', 'Failed to submit payment');
    } finally {
      setPayingBillId(null);
    }
  };

  const hasUnpaidItems = bills.length > 0;

  return (
    <div className="hp-new-page" style={{ maxWidth: '1200px', margin: '0 auto', paddingBottom: '40px' }}>
      <PageHeader 
        icon={<CreditCardIcon />}
        title="Pay Bills"
        subtitle="Manage and settle your outstanding community bills."
        actions={
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
            <span style={{ fontSize: '12px', color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.05em', fontWeight: '600' }}>Total Outstanding</span>
            <span style={{ fontSize: '24px', fontWeight: '700', color: '#1e293b' }}>{formatCurrency(totalDue)}</span>
          </div>
        }
      />

      {/* Search and Filters */}
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search bill number, type, period..."
        filters={[
          {
            type: 'select',
            label: 'Bill Type',
            value: filterType,
            onChange: (val) => {
              setFilterType(val);
              setCurrentPage(1);
            },
            options: billTypeOptions
          },
          {
            type: 'select',
            label: 'Status',
            value: filterStatus,
            onChange: (val) => {
              setFilterStatus(val);
              setCurrentPage(1);
            },
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Unpaid (Upcoming)', value: 'unpaid' },
              { label: 'Overdue', value: 'overdue' }
            ]
          },
          {
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: (val) => {
              setFilterDate(val);
              setCurrentPage(1);
            }
          }
        ]}
        onClear={() => {
          setSearchQuery('');
          setFilterType('');
          setFilterStatus('');
          setFilterDate('');
          setCurrentPage(1);
        }}
      />

      {loading ? (
        <div style={{ textAlign: 'center', padding: '100px 0', color: '#64748b' }}>
          Loading your balances...
        </div>
      ) : !hasUnpaidItems ? (
        <section className="vt-table-section" style={{ marginTop: '16px' }}>
          <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <h3 className="vt-section-title">Outstanding Bills</h3>
            <button
              type="button"
              onClick={() => navigate('/payment-history')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#94a3b8';
                e.currentTarget.style.backgroundColor = '#f8fafc';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.backgroundColor = '#ffffff';
              }}
              title="View your payment history"
            >
              <span>Payment History</span>
            </button>
          </div>
          <div className="vt-table-container vt-desktop-only">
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
          <div className="vt-mobile-cards">
            <div className="vt-mobile-card">
              <div className="vt-empty-state-in-table">
                <div className="vt-empty-check-icon">✓</div>
                <div className="vt-empty-text">
                  <p className="vt-empty-title">You're all caught up!</p>
                  <p className="vt-empty-message">No outstanding bills to pay at this time.</p>
                </div>
              </div>
            </div>
          </div>
        </section>
      ) : (
        <div className="vt-table-section" style={{ marginTop: '16px' }}>
          <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
            <h3 className="vt-section-title">Outstanding Bills ({totalItems})</h3>
            <button
              type="button"
              onClick={() => navigate('/payment-history')}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#94a3b8';
                e.currentTarget.style.backgroundColor = '#f8fafc';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.backgroundColor = '#ffffff';
              }}
              title="View your payment history"
            >
              <span>Payment History</span>
            </button>
          </div>
          <div className="vt-table-container vt-desktop-only">
            <table className="vt-table">
              <thead>
                <tr>
                  <th className="vt-th">Status</th>
                  <th className="vt-th">Bill Number</th>
                  <th className="vt-th">Details</th>
                  <th className="vt-th">Due Date</th>
                  <th className="vt-th">Amount</th>
                  <th className="vt-th" style={{ textAlign: 'center', width: '130px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {paginatedBills.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="vt-empty-row">
                      <div className="vt-empty-state-in-table">
                        <div className="vt-empty-check-icon">🔍</div>
                        <div className="vt-empty-text">
                          <p className="vt-empty-title">No matching bills found</p>
                          <p className="vt-empty-message">Try adjusting your search or filter criteria.</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                ) : (
                  paginatedBills.map((item) => {
                  const isCurrentPaying = payingBillId === item.id;
                  return (
                    <tr key={item.id} className="vt-tr">
                      <td className="vt-td">
                        <span style={{ display: 'inline-block', padding: '2px 8px', fontSize: '11px', fontWeight: '600', color: '#f59e0b', backgroundColor: '#fffbeb', border: '1px solid #fde68a', borderRadius: '12px', textTransform: 'capitalize' }}>
                          {item.status || 'Unpaid'}
                        </span>
                      </td>
                      <td className="vt-td" style={{ fontWeight: '600', color: '#1e293b' }}>
                        {item.billNumber}
                      </td>
                      <td className="vt-td">
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                          <span style={{ fontWeight: '500' }}>{item.billType}</span>
                          <span style={{ fontSize: '12px', color: '#64748b' }}>{item.billingPeriod ? `For ${item.billingPeriod}` : '-'}</span>
                        </div>
                      </td>
                      <td className="vt-td">
                        <span>{formatDate(item.dueDate)}</span>
                      </td>
                      <td className="vt-td" style={{ fontWeight: '700', color: '#1e293b' }}>
                        {formatCurrency(item.amount)}
                      </td>
                      <td className="vt-td" style={{ textAlign: 'center' }}>
                        <button
                          type="button"
                          disabled={isCurrentPaying}
                          onClick={() => handlePayBill(item)}
                          style={{
                            padding: '6px 16px',
                            background: isCurrentPaying ? '#94a3b8' : '#1d4ed8',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: '6px',
                            fontWeight: '600',
                            fontSize: '0.85rem',
                            cursor: isCurrentPaying ? 'not-allowed' : 'pointer',
                            transition: 'all 0.15s ease'
                          }}
                          onMouseEnter={(e) => {
                            if (!isCurrentPaying) e.currentTarget.style.backgroundColor = '#1e40af';
                          }}
                          onMouseLeave={(e) => {
                            if (!isCurrentPaying) e.currentTarget.style.backgroundColor = '#1d4ed8';
                          }}
                        >
                          {isCurrentPaying ? 'Processing...' : 'Pay'}
                        </button>
                      </td>
                    </tr>
                  );
                }))}
              </tbody>
            </table>
          </div>

          {/* Mobile Stackable Cards View (Same design as Billing Page) */}
          <div className="vt-mobile-cards">
            {paginatedBills.length === 0 ? (
              <div className="vt-mobile-card">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">🔍</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No matching bills found</p>
                    <p className="vt-empty-message">Try adjusting your search or filter criteria.</p>
                  </div>
                </div>
              </div>
            ) : (
              paginatedBills.map((item) => {
                const isCurrentPaying = payingBillId === item.id;
                const overdue = isOverdue(item.dueDate);
                const statusLabel = overdue ? 'Overdue' : (item.status || 'Unpaid');
                const statusBadgeClass = overdue ? 'vt-status-overdue' : `vt-status-${(item.status || 'unpaid').toLowerCase()}`;
                return (
                  <div key={`mob-pay-${item.id}`} className="vt-mobile-card">
                    <div className="vt-card-header">
                      <span className="vt-ref-number">{item.billNumber || `BILL-${item.id}`}</span>
                      <span className={`vt-status-badge ${statusBadgeClass}`} style={{ textTransform: 'capitalize' }}>
                        {statusLabel}
                      </span>
                    </div>

                    <div className="vt-card-title-wrap">
                      <strong className="vt-card-title">{item.billType || 'Community Bill'}</strong>
                      <span style={{ fontSize: '12px', color: '#64748b' }}>
                        {item.billingPeriod ? `Billing Period: ${item.billingPeriod}` : (lotNumber ? `Lot ${lotNumber}` : '-')}
                      </span>
                    </div>

                    <div className="vt-card-grid">
                      <div className="vt-card-item">
                        <span className="vt-card-label">Bill Type</span>
                        <span className="vt-card-val">
                          <span
                            className="vt-type-badge"
                            style={{
                              backgroundColor: getBillTypeColor(item.billType).bg,
                              color: getBillTypeColor(item.billType).text
                            }}
                          >
                            {item.billType || '-'}
                          </span>
                        </span>
                      </div>
                      <div className="vt-card-item">
                        <span className="vt-card-label">Amount</span>
                        <span className="vt-card-val vt-amount">{formatCurrency(item.amount)}</span>
                      </div>
                      <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                        <span className="vt-card-label">Due Date</span>
                        <span className="vt-card-val">{formatDate(item.dueDate)}</span>
                      </div>
                    </div>

                    <div className="vt-card-actions">
                      <button
                        type="button"
                        disabled={isCurrentPaying}
                        onClick={() => handlePayBill(item)}
                        style={{
                          padding: '6px 16px',
                          background: isCurrentPaying ? '#94a3b8' : '#1d4ed8',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          fontWeight: '600',
                          fontSize: '12px',
                          cursor: isCurrentPaying ? 'not-allowed' : 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                      >
                        {isCurrentPaying ? 'Processing...' : 'Pay'}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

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
      )}
    </div>
  );
}

export default Payment;
