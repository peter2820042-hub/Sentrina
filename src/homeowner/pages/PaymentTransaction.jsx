import React, { useState, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useToast } from '../../contexts/ToastContext';
import SearchFilter from '../../components/shared/SearchFilter';
import ViewPaymentModal from '../../components/modals/ViewPaymentModal';
import PaymentTable from '../../components/table/PaymentTable';
import { ViewModeToggle } from '../../components/buttons/Button';
import '../../components/table/Table.css';
import '../../components/cards/OperationsCards.css';
import '../../components/cards/AccountsCards.css';
import './Payment.css';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(amount || 0);
};

const formatDate = (dateString) => {
  if (!dateString) return '-';
  return new Date(dateString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric'
  });
};

function PaymentTransaction({ user }) {
  const location = useLocation();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const hasNotifiedRef = React.useRef(false);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (!hasNotifiedRef.current) {
      if (params.get('payment_success') === 'true') {
        hasNotifiedRef.current = true;
        showToast('success', 'Payment successful! Your transaction has been recorded.');
        navigate('/payment-history', { replace: true });
      } else if (params.get('payment_error') === 'true') {
        hasNotifiedRef.current = true;
        showToast('error', "We couldn't confirm your payment yet. Please don't pay again — check back in 5 minutes or contact the admin.", { duration: 8000 });
        navigate('/payment-history', { replace: true });
      }
    }
  }, [location.search, navigate, showToast]);
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [viewMode, setViewMode] = useState('table');

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(20);

  // View Modal
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [showViewModal, setShowViewModal] = useState(false);

  const lotNumber = user?.lotNumber;
  const userBlock = user?.block;
  const userName = user?.fullName || user?.full_name;

  const fetchPayments = async () => {
    if (!lotNumber) {
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const queryParams = new URLSearchParams({ limit: '100', lotNumber: String(lotNumber) });
      if (userBlock) queryParams.set('block', String(userBlock));
      const res = await fetch(`/api/payments?${queryParams.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const allPayments = Array.isArray(data?.data) ? data.data : [];
        const userRows = allPayments.filter((p) => {
          const matchLot = String(p.lotNumber || '').trim() === String(lotNumber || '').trim();
          const matchBlock = userBlock ? String(p.block || '').trim() === String(userBlock || '').trim() : true;
          const notPending = (p.status || '').toLowerCase() !== 'pending';
          return matchLot && matchBlock && notPending;
        });

        if (userRows.length > 0) {
          const normalized = userRows.map((item) => ({
            ...item,
            id: item.id || item.paymentId,
            paymentId: item.paymentId,
            amount: parseFloat(item.grossAmount || item.totalAmount || item.amount || 0),
            billReference: item.itemReference || item.billReference || (item.itemId ? `B-${String(item.itemId).padStart(4, '0')}` : null),
            paymentReference: item.paymongoReferenceNumber || `P-${String(item.paymentId || String(item.id).split('-')[0]).padStart(2, '0')}`,
            paymongoReferenceNumber: item.paymongoReferenceNumber || `P-${String(item.paymentId || String(item.id).split('-')[0]).padStart(2, '0')}`,
            paymongoPaymentId: item.paymongoPaymentId || null,
            billType: item.billType || (item.itemType === 'violation' ? 'Violation Fine' : 'Association Dues'),
            description: item.description || item.billType || 'Settled Bill',
            residentName: item.residentName || userName || 'Homeowner',
            block: item.block || userBlock,
            lotNumber: item.lotNumber || lotNumber,
            paymentMethod: item.paymentMethod,
            paymentDate: item.paymentDate,
            status: item.status || 'Paid',
          }));
          setPayments(normalized);
          setLoading(false);
          return;
        }
      }

      const fallbackRes = await fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}`);
      const fallbackData = await fallbackRes.json();
      const mappedFallback = (Array.isArray(fallbackData) ? fallbackData : []).map(p => ({
        ...p,
        block: p.block || userBlock,
        residentName: p.residentName || userName,
        paymentReference: p.paymongoReferenceNumber || `P-${String(p.id).padStart(4, '0')}`,
        paymongoReferenceNumber: p.paymongoReferenceNumber || `P-${String(p.id).padStart(4, '0')}`,
      }));
      setPayments(mappedFallback);
    } catch (err) {
      console.error('Error fetching payments:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPayments();
    window.addEventListener('dashboard_update', fetchPayments);
    return () => window.removeEventListener('dashboard_update', fetchPayments);
  }, [lotNumber]);

  const filteredPayments = useMemo(() => {
    return payments.filter((p) => {
      const matchSearch =
        !searchQuery ||
        (p.billReference && p.billReference.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.paymongoReferenceNumber && p.paymongoReferenceNumber.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.billType && p.billType.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.description && p.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.paymentMethod && p.paymentMethod.toLowerCase().includes(searchQuery.toLowerCase()));

      const method = (p.paymentMethod || '').toLowerCase();
      const matchMethod =
        !filterMethod ||
        (filterMethod === 'online'
          ? method.includes('paymongo') || method.includes('gcash') || method.includes('qr') || method.includes('card')
          : method.includes(filterMethod.toLowerCase()));

      const matchStatus =
        !filterStatus || (p.status && p.status.toLowerCase() === filterStatus.toLowerCase());

      const matchDate = !filterDate || (() => {
        if (!p.paymentDate && !p.created_at) return false;
        const d = new Date(p.paymentDate || p.created_at);
        if (isNaN(d.getTime())) return false;
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchMethod && matchStatus && matchDate;
    });
  }, [payments, searchQuery, filterMethod, filterStatus, filterDate]);

  const total = filteredPayments.length;
  const pages = Math.ceil(total / rowsPerPage) || 1;
  const startEntry = total === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, total);
  const paginatedData = filteredPayments.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage);

  const getPageNumbers = (curr, tot) => {
    if (tot <= 7) return Array.from({ length: tot }, (_, i) => i + 1);
    if (curr <= 4) return [1, 2, 3, 4, 5, '...', tot];
    if (curr >= tot - 3) return [1, '...', tot - 4, tot - 3, tot - 2, tot - 1, tot];
    return [1, '...', curr - 1, curr, curr + 1, '...', tot];
  };

  const handleView = (payment) => {
    setSelectedPayment(payment);
    setShowViewModal(true);
  };

  const stats = useMemo(() => {
    const validPayments = payments.filter(p => {
      const s = (p.status || '').toLowerCase();
      return s !== 'pending' && s !== 'cancelled' && s !== 'canceled' && (s === 'paid' || s === 'approved' || s === 'success');
    });
    const getGross = (p) => parseFloat(p.grossAmount || p.totalAmount || p.amount || 0);
    const totalPaid = validPayments.reduce((sum, p) => sum + getGross(p), 0);
    const totalTransactions = validPayments.length;
    const totalOnline = validPayments.filter(p => {
      const m = (p.paymentMethod || '').toLowerCase();
      return m.includes('gcash') || m.includes('paymongo') || m.includes('online') || m.includes('card') || m.includes('qr');
    }).reduce((sum, p) => sum + getGross(p), 0);
    const totalCash = validPayments.filter(p => {
      const m = (p.paymentMethod || '').toLowerCase();
      return m.includes('cash') || m === 'cash';
    }).reduce((sum, p) => sum + getGross(p), 0);
    return { totalPaid, totalTransactions, totalOnline, totalCash };
  }, [payments]);

  return (
    <div className="adm-reports-container">
      {/* Homeowner Personal Payments Summary Strip */}
      <div className="mobile-kpi-grid payment-kpi-grid homeowner-payment-summary" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '12px',
        marginBottom: '16px'
      }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Paid Amount</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{formatCurrency(stats.totalPaid)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Your settled payments</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Cash Payments (Clubhouse)</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{formatCurrency(stats.totalCash)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Over-the-counter receipts</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Online / GCash (PayMongo)</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>{formatCurrency(stats.totalOnline)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Digital gateway payments</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Transactions</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{stats.totalTransactions}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Personal payment history</div>
        </div>
      </div>

      <div className="homeowner-payment-view-controls">
        <ViewModeToggle
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          style={{ marginBottom: 0 }}
        />
      </div>

      {/* Filter / Search Bar */}
      <div className="homeowner-payment-filters">
        <SearchFilter
          searchQuery={searchQuery}
          onSearchChange={(val) => {
            setSearchQuery(val);
            setCurrentPage(1);
          }}
          searchPlaceholder="Search reference, bill type, method..."
          filters={[
            {
              type: 'select',
              label: 'Payment Method',
              value: filterMethod,
              onChange: (val) => {
                setFilterMethod(val);
                setCurrentPage(1);
              },
              options: [
                { label: 'All Methods', value: '' },
                { label: 'PayMongo / GCash / QR', value: 'online' },
                { label: 'Cash', value: 'cash' },
              ]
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
                { label: 'Paid', value: 'paid' },
                { label: 'Rejected', value: 'rejected' },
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
            setFilterMethod('');
            setFilterStatus('');
            setFilterDate('');
            setCurrentPage(1);
          }}
        />
      </div>

      {/* Payments Table Section */}
      <PaymentTable
        payments={paginatedData}
        loading={loading}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onView={handleView}
        title="Payment"
        variant="homeowner"
        viewMode={viewMode}
      />

      {/* Pagination */}
      {pages > 1 && (
        <div className="vt-pagination">
          <div className="vt-pagination-info">
            Showing {startEntry} to {endEntry} of {total} entries
          </div>
          <div className="vt-pagination-controls">
            <select
              className="vt-pagination-select"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              {[20, 40, 60].map((opt) => (
                <option key={opt} value={opt}>
                  {opt} / page
                </option>
              ))}
            </select>
            <button
              className="vt-pagination-btn"
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <div className="vt-pagination-pages">
              {getPageNumbers(currentPage, pages).map((p, idx) =>
                p === '...' ? (
                  <span key={idx} className="vt-pagination-ellipsis">
                    ...
                  </span>
                ) : (
                  <button
                    key={idx}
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
              onClick={() => setCurrentPage((p) => Math.min(pages, p + 1))}
              disabled={currentPage === pages}
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* View Receipt Modal */}
      <ViewPaymentModal
        show={showViewModal}
        payment={selectedPayment}
        variant="homeowner"
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onClose={() => {
          setShowViewModal(false);
          setSelectedPayment(null);
        }}
      />
    </div>
  );
}

export default PaymentTransaction;
