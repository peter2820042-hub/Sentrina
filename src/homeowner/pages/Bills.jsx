import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import Button from '../../components/buttons/Button';
import '../../components/table/Table.css';
import '../../admin/pages/Reports.css';
import '../../components/cards/OperationsCards.css';
import '../../components/cards/AccountsCards.css';
import { useToast } from '../../contexts/ToastContext';
import { getBillTypeColor } from '../../components/cards/OperationsCards';
import BillCountdownBadge from '../../components/cards/BillCountdownBadge';
import { BillingIcon } from '../../assets/Icons';

function Bills({ user }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  // Pagination State - 20 items standard
  const [currentPage, setCurrentPage] = useState(1);
  const rowsPerPage = 20;

  const lotNumber = user?.lotNumber;
  const residentName = user?.fullName || 'Resident';

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(amount || 0);

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  // A bill is overdue only after the END of its due date (not from midnight of that day)
  const isOverdue = (dueDate) => {
    if (!dueDate) return false;
    const end = new Date(dueDate);
    if (isNaN(end.getTime())) return false;
    end.setHours(23, 59, 59, 999);
    return end < new Date();
  };

  // Total payable = base amount + late penalty (server provides grandTotal)
  const getBillTotal = (bill) => {
    const base = parseFloat(bill.amount || 0);
    const penalty = parseFloat(bill.penaltyAmount || bill.penalty_amount || 0);
    const grand = parseFloat(bill.grandTotal);
    return !isNaN(grand) && grand > 0 ? grand : base + penalty;
  };
  const getBillPenalty = (bill) => parseFloat(bill.penaltyAmount || bill.penalty_amount || 0);

  const STATUS_LABELS = { overdue: '⚠ Overdue', unpaid: 'Unpaid', processing: '⏳ Processing' };

  useEffect(() => {
    const fetchData = async () => {
      if (!lotNumber) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        const res = await fetch(`/api/bills/user/${encodeURIComponent(lotNumber)}`);
        if (!res.ok) throw new Error('Failed to fetch bills');
        const data = await res.json();
        const activeBills = (Array.isArray(data) ? data : []).filter(
          (b) => {
            const s = (b.status || '').toLowerCase();
            return s !== 'paid' && s !== 'pending';
          }
        );
        setBills(activeBills);
      } catch (err) {
        console.error('Error fetching bills:', err);
        showToast('error', 'Could not load your bills. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [lotNumber]);

  const uniqueBillTypes = useMemo(() => {
    const types = new Set(bills.map((b) => b.billType).filter(Boolean));
    return Array.from(types).sort();
  }, [bills]);

  const filteredBills = useMemo(() => {
    return bills.filter((bill) => {
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const matchRef = (bill.billReference || `BILL-${bill.id}`).toLowerCase().includes(q);
        const matchType = (bill.billType || '').toLowerCase().includes(q);
        const matchPeriod = (bill.period || '').toLowerCase().includes(q);
        if (!matchRef && !matchType && !matchPeriod) return false;
      }
      if (filterType && bill.billType !== filterType) return false;
      if (filterStatus) {
        const overdue = isOverdue(bill.dueDate);
        const effectiveStatus = overdue ? 'overdue' : (bill.status || 'unpaid').toLowerCase();
        if (effectiveStatus !== filterStatus.toLowerCase()) return false;
      }
      if (filterDate) {
        if (!bill.dueDate) return false;
        const billMonth = bill.dueDate.substring(0, 7);
        if (billMonth !== filterDate) return false;
      }
      return true;
    });
  }, [bills, searchQuery, filterType, filterStatus, filterDate]);

  const totalItems = filteredBills.length;
  const totalPages = Math.ceil(totalItems / rowsPerPage) || 1;
  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, totalItems);

  const paginatedBills = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredBills.slice(start, start + rowsPerPage);
  }, [filteredBills, currentPage, rowsPerPage]);

  const [payingBillId, setPayingBillId] = useState(null);

  // Reset the "connecting" state when the user comes back from the gateway via Back button (bfcache)
  useEffect(() => {
    const reset = () => setPayingBillId(null);
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  // Feedback when the user cancels on the PayMongo page
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment_cancelled') === 'true') {
      showToast('info', 'Payment cancelled. You were not charged — you can try again anytime.');
      navigate('/bills', { replace: true });
    }
  }, []);

  const handlePayBill = async (bill) => {
    if (payingBillId) return;
    try {
      setPayingBillId(bill.id);
      showToast('info', 'Preparing secure payment. You will be redirected to PayMongo to pay via GCash.');

      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const billAmount = getBillTotal(bill);
      const billNum = bill.billReference || ('BILL-' + bill.id);

      const res = await fetch('/api/payments/multi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          lot_number: lotNumber,
          resident_name: residentName,
          amount: billAmount,
          payment_method: 'Paymongo',
          items: [
            {
              billNumber: billNum,
              type: 'bill',
              amount: billAmount,
              billId: bill.id,
              billType: bill.billType || 'Association Dues'
            }
          ]
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initiate checkout');
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.message || 'Payment initiated without checkout redirect');
      }
    } catch (err) {
      console.error('Pay error:', err);
      showToast('error', err.message || 'Payment initiation failed. Please try again.');
      setPayingBillId(null);
    }
  };

  return (
    <div className="adm-reports-container">
      {/* Search and Filters — only shown when there are enough bills to need them (Hick's Law) */}
      {bills.length > 5 && (
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={(val) => { setSearchQuery(val); setCurrentPage(1); }}
        searchPlaceholder="Search bills by reference, bill type, or period..."
        filters={[
          {
            label: 'Bill Type',
            type: 'select',
            value: filterType,
            onChange: (val) => { setFilterType(val); setCurrentPage(1); },
            options: [
              { label: 'All Bill Types', value: '' },
              ...uniqueBillTypes.map((t) => ({ label: t, value: t }))
            ]
          },
          {
            label: 'Status',
            type: 'select',
            value: filterStatus,
            onChange: (val) => { setFilterStatus(val); setCurrentPage(1); },
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Unpaid', value: 'unpaid' },
              { label: 'Overdue', value: 'overdue' }
            ]
          },
          {
            label: 'Due Month',
            type: 'month',
            value: filterDate,
            onChange: (val) => { setFilterDate(val); setCurrentPage(1); }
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
      )}

      {/* Main Content Area */}
      {loading ? (
        <section className="vt-table-section">
          <div className="vt-loading-state" style={{ padding: '40px' }}>
            <div className="vt-spinner"></div>
            <span>Loading statement of accounts...</span>
          </div>
        </section>
      ) : bills.length === 0 ? (
        <section className="vt-table-section">
          <div className="acc-empty-card-container">
            <div className="acc-empty-check">✓</div>
            <h4 className="acc-empty-title">You're all caught up!</h4>
            <p className="acc-empty-desc">No outstanding bills to pay at this time. Thank you for being a responsible resident.</p>
          </div>
        </section>
      ) : (
        <section className="vt-table-section">
          {/* Top Section Header with exact styling of Admin Billing */}
          <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
            <h3 className="vt-section-title">Outstanding Bills</h3>
          </div>

          {/* Cards Grid - 100% Identical Architecture as Admin Billing Cards */}
          {paginatedBills.length === 0 ? (
            <div className="acc-empty-card-container">
              <div className="acc-empty-check">✓</div>
              <h4 className="acc-empty-title">No matching bills</h4>
              <p className="acc-empty-desc">Try clearing your filters or search keywords.</p>
            </div>
          ) : (
            <div className="bv-cards-grid">
              {paginatedBills.map((bill) => {
                const overdue = isOverdue(bill.dueDate);
                const status = overdue ? 'overdue' : (bill.status || 'unpaid').toLowerCase();
                const lotInfo = bill.block && bill.lotNumber
                  ? `Blk ${bill.block}, Lot ${bill.lotNumber}`
                  : user?.block
                  ? `Blk ${user.block}, Lot ${lotNumber}`
                  : `Lot ${lotNumber || '-'}`;
                const isCurrentPaying = payingBillId === bill.id;

                return (
                  <div key={bill.id} className="bv-card">
                    <div>
                      {/* Top Header: Resident & Lot */}
                      <div className="bv-card-header">
                        <div className="bv-card-title-group">
                          <h4 className="bv-card-primary-title" title={bill.billReference || ('B - ' + String(bill.id).padStart(2, '0'))}>
                            {bill.billReference || ('B - ' + String(bill.id).padStart(2, '0'))}
                          </h4>
                          <p className="bv-card-sub">{lotInfo}</p>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <BillCountdownBadge dueDate={bill.dueDate} status={status} />
                          <span className={`bv-status-badge ${status}`}>
                            {STATUS_LABELS[status] || status}
                          </span>
                        </div>
                      </div>

                      {/* Amount Due Box */}
                      <div className="bv-amount-box">
                        <span className="bv-amount-label">Amount Due</span>
                        <span className="bv-amount-value">{formatCurrency(getBillTotal(bill))}</span>
                        {getBillPenalty(bill) > 0 && (
                          <span className="bv-amount-label" style={{ color: '#b91c1c', textTransform: 'none' }}>
                            Includes {formatCurrency(getBillPenalty(bill))} late penalty
                          </span>
                        )}
                      </div>

                      {/* Details List */}
                      <div className="bv-details-list">
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Bill Type:</span>
                          <span
                            className="bv-detail-val"
                            style={{
                              backgroundColor: getBillTypeColor(bill.billType).bg,
                              color: getBillTypeColor(bill.billType).text,
                              padding: '2px 8px',
                              borderRadius: '6px',
                              fontWeight: '700',
                              fontSize: '11.5px',
                              display: 'inline-block'
                            }}
                          >
                            {bill.billType || 'Monthly Dues'}
                          </span>
                        </div>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Billing Period:</span>
                          <span className="bv-detail-val" style={{ color: '#16a34a', fontWeight: '700' }}>
                            {(() => {
                              const p = bill.billingPeriod || bill.period;
                              if (!p) return '-';
                              const parts = String(p).split('-');
                              if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                                const date = new Date(parts[0], parseInt(parts[1], 10) - 1);
                                return date.toLocaleDateString('en-US', { month: 'short' }) + ' ' + parts[0];
                              }
                              return p;
                            })()}
                          </span>
                        </div>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Due Date:</span>
                          <span className="bv-detail-val" style={{ color: overdue ? '#dc2626' : '#0B2239', fontWeight: overdue ? '700' : '600' }}>
                            {formatDate(bill.dueDate)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Footer Action - Direct Gateway Pay Button with Admin-style button */}
                    <div className="bv-card-footer">
                      <button
                        type="button"
                        disabled={isCurrentPaying}
                        onClick={() => handlePayBill(bill)}
                        className="table-action-btn table-action-view-btn"
                        style={{
                          width: '100%',
                          minHeight: '44px',
                          opacity: isCurrentPaying ? 0.6 : 1,
                          cursor: isCurrentPaying ? 'not-allowed' : 'pointer'
                        }}
                      >
                        {isCurrentPaying ? 'Preparing secure payment...' : `Pay ${formatCurrency(getBillTotal(bill))}`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Integrated Pagination Controls */}
          {totalPages > 1 && (
            <div className="vt-pagination">
              <div className="vt-pagination-info">
                Showing {startEntry} to {endEntry} of {totalItems} entries
              </div>
              <div className="vt-pagination-controls">
                <button
                  className="vt-pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                >
                  Previous
                </button>
                <div className="vt-pagination-pages">
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      className={`vt-pagination-page ${currentPage === p ? 'vt-pagination-page-active' : ''}`}
                      onClick={() => setCurrentPage(p)}
                    >
                      {p}
                    </button>
                  ))}
                </div>
                <button
                  className="vt-pagination-btn"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default Bills;
