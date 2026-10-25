import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import SearchFilter from '../../components/shared/SearchFilter';
import Button from '../../components/buttons/Button';
import ViewBillsModal from '../../components/modals/ViewBillsModal';
import '../../components/table/Table.css';
import '../../admin/pages/Reports.css';
import '../../components/cards/OperationsCards.css';
import '../../components/cards/AccountsCards.css';
import './HomeownerBills.css';
import { useToast } from '../../contexts/ToastContext';
import { getBillTypeColor } from '../../components/cards/OperationsCards';
import BillCountdownBadge from '../../components/cards/BillCountdownBadge';

function Bills({ user }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedBillForSoa, setSelectedBillForSoa] = useState(null);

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

  const STATUS_LABELS = { overdue: 'Overdue', unpaid: 'Unpaid', pending: 'Unpaid', processing: 'Processing' };

  const fetchData = useCallback(async () => {
    if (!lotNumber) {
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetch(`/api/bills/user/${encodeURIComponent(lotNumber)}`);
      if (!res.ok) throw new Error('Failed to fetch bills');
      const data = await res.json();
      const activeBills = (Array.isArray(data) ? data : []).filter((b) => {
        const s = (b.status || '').toLowerCase();
        return s !== 'paid' && s !== 'approved';
      });
      setBills(activeBills);
    } catch (err) {
      console.error('Error fetching bills:', err);
      showToast('error', 'Could not load your bills. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [lotNumber, showToast]);

  useEffect(() => {
    fetchData();
    window.addEventListener('dashboard_update', fetchData);
    return () => window.removeEventListener('dashboard_update', fetchData);
  }, [fetchData]);

  const creditBalance = useMemo(() => {
    if (bills.length > 0 && bills[0].creditBalance !== undefined) {
      return parseFloat(bills[0].creditBalance || 0);
    }
    return parseFloat(user?.creditBalance || 0);
  }, [bills, user]);

  const totalUnpaidAmount = useMemo(() => {
    return bills.reduce((sum, b) => sum + getBillTotal(b), 0);
  }, [bills]);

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
        const matchPeriod = (bill.billingPeriod || bill.period || '').toLowerCase().includes(q);
        if (!matchRef && !matchType && !matchPeriod) return false;
      }
      if (filterType && bill.billType !== filterType) return false;
      if (filterStatus) {
        const overdue = isOverdue(bill.dueDate);
        const rawStatus = (bill.status || 'unpaid').toLowerCase();
        const effectiveStatus = overdue || rawStatus === 'overdue' ? 'overdue' : 'unpaid';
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
  const [payingAll, setPayingAll] = useState(false);
  const [settlingAdvanceId, setSettlingAdvanceId] = useState(null);

  // Reset the "connecting" state when the user comes back from the gateway via Back button (bfcache)
  useEffect(() => {
    const reset = () => {
      setPayingBillId(null);
      setPayingAll(false);
    };
    window.addEventListener('pageshow', reset);
    return () => window.removeEventListener('pageshow', reset);
  }, []);

  // Feedback when returning from PayMongo checkout
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('payment_success') === 'true') {
      showToast('success', 'Payment successful! Your bill payment has been verified and settled.');
      navigate('/bills', { replace: true });
      fetchData();
    } else if (params.get('payment_cancelled') === 'true') {
      showToast('info', 'Payment cancelled. You were not charged — you can try again anytime.');
      navigate('/bills', { replace: true });
    } else if (params.get('payment_error') === 'true') {
      showToast('error', "We couldn't confirm your payment immediately. Please check back shortly or view payment history.");
      navigate('/bills', { replace: true });
    }
  }, [navigate, showToast, fetchData]);

  const handlePayBill = async (bill) => {
    if (payingBillId || payingAll) return;
    try {
      setPayingBillId(bill.id);
      showToast('info', 'Preparing secure payment. You will be redirected to PayMongo.');

      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const billAmount = getBillTotal(bill);
      const billNum = bill.billReference || ('BILL-' + bill.id);

      const currentOrigin = window.location.origin;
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
          origin: currentOrigin,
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

  const handlePayAllBills = async () => {
    if (payingAll || payingBillId || bills.length === 0) return;
    try {
      setPayingAll(true);
      showToast('info', `Preparing single checkout for ${bills.length} bill(s)...`);

      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const items = bills.map((b) => ({
        billNumber: b.billReference || `BILL-${b.id}`,
        type: 'bill',
        amount: getBillTotal(b),
        billId: b.id,
        billType: b.billType || 'Association Dues'
      }));

      const currentOrigin = window.location.origin;
      const res = await fetch('/api/payments/multi', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          lot_number: lotNumber,
          resident_name: residentName,
          amount: totalUnpaidAmount,
          payment_method: 'Paymongo',
          origin: currentOrigin,
          items
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to initiate batch checkout');
      }

      if (data.checkoutUrl) {
        window.location.href = data.checkoutUrl;
      } else {
        throw new Error(data.message || 'Payment initiated without checkout redirect');
      }
    } catch (err) {
      console.error('Batch pay error:', err);
      showToast('error', err.message || 'Batch payment initiation failed.');
      setPayingAll(false);
    }
  };

  const handleSettleWithAdvance = async (bill) => {
    if (settlingAdvanceId) return;
    const total = getBillTotal(bill);
    if (creditBalance < total) {
      showToast('warning', `Insufficient Advance Credit. Required: ${formatCurrency(total)}`);
      return;
    }

    try {
      setSettlingAdvanceId(bill.id);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch(`/api/bills/${bill.id}/pay-advance`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to settle bill with Advance Credit');
      }
      showToast('success', 'Bill settled immediately using your Advance Credit Wallet!');
      await fetchData();
    } catch (err) {
      console.error('Advance credit settle error:', err);
      showToast('error', err.message || 'Could not settle bill via Advance Credit');
    } finally {
      setSettlingAdvanceId(null);
    }
  };

  return (
    <div className="adm-reports-container">
      {/* Summary & Advance Credit Banner */}
      {!loading && (bills.length > 0 || creditBalance > 0) && (
        <div className="ho-bills-summary-grid">
          <div className="ho-summary-card">
            <div className="ho-summary-label">Total Outstanding Balance</div>
            <div className="ho-summary-amount" style={{ color: totalUnpaidAmount > 0 ? '#DC2626' : '#059669' }}>
              {formatCurrency(totalUnpaidAmount)}
            </div>
            <div className="ho-summary-sub">{bills.length} pending statement(s) to pay</div>
          </div>
          <div className="ho-summary-card">
            <div className="ho-summary-label">Advance Credit Wallet</div>
            <div className="ho-summary-amount" style={{ color: creditBalance > 0 ? '#059669' : '#0F172A' }}>
              {formatCurrency(creditBalance)}
            </div>
            <div className="ho-summary-sub">
              {creditBalance > 0 ? 'Can be used to pay your bills directly' : 'Top up at HOA Clubhouse office anytime'}
            </div>
          </div>
        </div>
      )}

      {/* Pay All Quick Checkout Action Banner */}
      {bills.length > 1 && (
        <div className="ho-pay-all-banner">
          <div>
            <div className="ho-pay-all-title">Fast 1-Click Checkout</div>
            <div className="ho-pay-all-desc">Pay all your {bills.length} outstanding dues in a single GCash or Card transaction.</div>
          </div>
          <button
            type="button"
            className="ho-btn-pay-all"
            onClick={handlePayAllBills}
            disabled={payingAll || !!payingBillId}
          >
            {payingAll ? 'Connecting to PayMongo...' : `Pay All Now (${formatCurrency(totalUnpaidAmount)})`}
          </button>
        </div>
      )}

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
          <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '14px' }}>
            <h3 className="vt-section-title">My Unpaid Statements ({bills.length})</h3>
          </div>

          {/* User-Friendly Bill Cards Grid */}
          {paginatedBills.length === 0 ? (
            <div className="acc-empty-card-container">
              <div className="acc-empty-check">✓</div>
              <h4 className="acc-empty-title">No matching bills</h4>
              <p className="acc-empty-desc">Try clearing your filters or search keywords.</p>
            </div>
          ) : (
            <div className="ho-cards-grid">
              {paginatedBills.map((bill) => {
                const overdue = isOverdue(bill.dueDate) || (bill.status || '').toLowerCase() === 'overdue';
                const status = overdue ? 'overdue' : 'unpaid';
                const lotInfo = bill.block && bill.lotNumber
                  ? `Blk ${bill.block}, Lot ${bill.lotNumber}`
                  : user?.block
                  ? `Blk ${user.block}, Lot ${lotNumber}`
                  : `Lot ${lotNumber || '-'}`;
                const isCurrentPaying = payingBillId === bill.id;
                const isCurrentSettlingAdvance = settlingAdvanceId === bill.id;
                const billTotal = getBillTotal(bill);
                const canUseAdvance = creditBalance >= billTotal;
                const penalty = getBillPenalty(bill);

                return (
                  <div key={bill.id} className="ho-bill-card">
                    <div>
                      {/* Top Header: Ref & Status */}
                      <div className="ho-bill-card-top">
                        <div>
                          <span className="ho-bill-ref">
                            {bill.billReference || ('B-' + String(bill.id).padStart(2, '0'))}
                          </span>
                          <div className="ho-bill-lot-sub">{lotInfo}</div>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <BillCountdownBadge dueDate={bill.dueDate} status={status} />
                          <span
                            style={{
                              fontSize: '11px',
                              fontWeight: 700,
                              textTransform: 'uppercase',
                              padding: '2px 8px',
                              borderRadius: '4px',
                              backgroundColor: overdue ? '#FEE2E2' : '#FEF3C7',
                              color: overdue ? '#B91C1C' : '#92400E'
                            }}
                          >
                            {STATUS_LABELS[status] || status}
                          </span>
                        </div>
                      </div>

                      {/* Prominent Amount Due Box */}
                      <div className="ho-bill-price-box">
                        <div className="ho-bill-price-label">Total Amount Due</div>
                        <div className="ho-bill-price-val" style={{ color: overdue ? '#DC2626' : '#0F172A' }}>
                          {formatCurrency(billTotal)}
                        </div>
                        {penalty > 0 && (
                          <div style={{ fontSize: '11px', color: '#DC2626', fontWeight: 600, marginTop: '2px' }}>
                            Includes +{formatCurrency(penalty)} late payment fee
                          </div>
                        )}
                      </div>

                      {/* Info List */}
                      <div className="ho-bill-info-list">
                        <div className="ho-bill-info-row">
                          <span className="ho-bill-info-label">Bill Type:</span>
                          <span
                            style={{
                              backgroundColor: getBillTypeColor(bill.billType).bg,
                              color: getBillTypeColor(bill.billType).text,
                              padding: '2px 8px',
                              borderRadius: '4px',
                              fontWeight: 700,
                              fontSize: '11.5px'
                            }}
                          >
                            {bill.billType || 'Monthly Dues'}
                          </span>
                        </div>
                        <div className="ho-bill-info-row">
                          <span className="ho-bill-info-label">Billing Period:</span>
                          <span className="ho-bill-info-val" style={{ color: '#16A34A' }}>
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
                        <div className="ho-bill-info-row">
                          <span className="ho-bill-info-label">Due Date:</span>
                          <span className="ho-bill-info-val" style={{ color: overdue ? '#DC2626' : '#0F172A' }}>
                            {formatDate(bill.dueDate)}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Action Buttons */}
                    <div className="ho-card-actions">
                      <div className="ho-card-action-btns-row">
                        <button
                          type="button"
                          onClick={() => setSelectedBillForSoa(bill)}
                          className="ho-card-btn-soa"
                          title="View Statement of Account"
                        >
                          SOA
                        </button>
                        <button
                          type="button"
                          disabled={isCurrentPaying || payingAll}
                          onClick={() => handlePayBill(bill)}
                          className="ho-card-btn-pay"
                        >
                          {isCurrentPaying ? 'Connecting...' : `Pay ${formatCurrency(billTotal)}`}
                        </button>
                      </div>

                      {canUseAdvance && (
                        <button
                          type="button"
                          disabled={isCurrentSettlingAdvance}
                          onClick={() => handleSettleWithAdvance(bill)}
                          className="ho-card-btn-credit"
                        >
                          {isCurrentSettlingAdvance ? 'Paying with Credit...' : 'Use Advance Credit Wallet'}
                        </button>
                      )}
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

      {/* Statement of Account (SOA) Modal */}
      <ViewBillsModal
        show={!!selectedBillForSoa}
        bill={selectedBillForSoa}
        formatDate={formatDate}
        onClose={() => setSelectedBillForSoa(null)}
        hideActions={true}
      />
    </div>
  );
}

export default Bills;
