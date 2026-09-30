import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './Payment.css';
import PaymentTable from '../../components/table/PaymentTable';
import ViewPaymentModal from '../../components/modals/ViewPaymentModal';
import PageHeader from '../../layouts/PageHeader';
import Button from '../../components/buttons/Button';
import SearchFilter from '../../components/shared/SearchFilter';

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

function StaffPayment() {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [exporting, setExporting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('');

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  const fetchPayments = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', currentPage);
      params.set('limit', itemsPerPage);
      if (filterMethod) params.set('method', filterMethod);
      if (searchQuery.trim()) params.set('q', searchQuery.trim());

      const response = await fetch(`/api/payments?${params.toString()}`);
      if (!response.ok) throw new Error('Failed to fetch payments');
      const data = await response.json();
      const paymentsArray = Array.isArray(data?.data) ? data.data : [];
      setPayments(paymentsArray);
      setTotalPages(data?.pagination?.totalPages || 1);
      setTotalCount(data?.pagination?.total || 0);
      setError(null);
    } catch (err) {
      setError(err.message);
      console.error('Error fetching payments:', err);
    } finally {
      setLoading(false);
    }
  }, [currentPage, itemsPerPage, filterMethod, searchQuery]);

  useEffect(() => {
    fetchPayments();
  }, [fetchPayments]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterMethod]);

  const clearFilters = () => {
    setSearchQuery('');
    setFilterMethod('');
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    setExporting(true);
    setTimeout(() => {
      const escapeCsvValue = (value) => {
        const str = String(value ?? '');
        if (str.includes(',') || str.includes('"') || str.includes('\n')) {
          return `"${str.replace(/"/g, '""')}"`;
        }
        return str;
      };

      const headers = ['ID', 'Lot Number', 'Resident', 'Reference', 'Amount', 'Payment Date', 'Method', 'Status', 'Approved Date'];
      const csvContent = [
        headers.map(escapeCsvValue).join(','),
        ...payments.map(p => [
          escapeCsvValue(p.paymentId || p.id),
          escapeCsvValue(p.lotNumber || ''),
          escapeCsvValue(p.residentName || ''),
          escapeCsvValue(p.billReference || ''),
          escapeCsvValue(p.amount || 0),
          escapeCsvValue(p.paymentDate || ''),
          escapeCsvValue(p.paymentMethod || ''),
          escapeCsvValue(p.status || ''),
          escapeCsvValue(p.approvedDate || '')
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `payments-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      setExporting(false);
    }, 500);
  };

  const handleView = (payment) => {
    setSelectedPayment(payment);
    setShowViewModal(true);
  };

  const stats = useMemo(() => {
    const totalCollections = payments.filter(p => p.status?.toLowerCase() === 'paid' || p.status?.toLowerCase() === 'approved').reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const totalTransactions = totalCount;
    const pendingReviews = payments.filter(p => p.status?.toLowerCase() === 'pending').length;
    return { totalCollections, totalTransactions, pendingReviews };
  }, [payments, totalCount]);

  return (
    <div className="adm-reports-container">
      <PageHeader
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          infoNotice={{ label: 'Payment Processing Notice', text: 'Verify GCash reference numbers and cash receipts thoroughly before marking accounts as settled.' }}>
            <rect x="1" y="4" width="22" height="16" rx="2" ry="2" />
            <line x1="1" y1="10" x2="23" y2="10" />
          </svg>
        }
        title="Payments"
        subtitle="View and manage payment transactions"
        actions={
          <Button variant="csv" onClick={exportToCSV} loading={exporting} disabled={exporting || payments.length === 0}>
            Export CSV
          </Button>
        }
      />

      <div className="sr-stats-section">
        <div className="sr-stats-grid">
          <div className="sr-stat-card">
            <div className="sr-stat-icon approved-today">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2v20M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>
            </div>
            <div className="sr-stat-content">
              <div className="sr-stat-label">Total Collections</div>
              <div className="sr-stat-value">{formatCurrency(stats.totalCollections)}</div>
            </div>
          </div>
          <div className="sr-stat-card">
            <div className="sr-stat-icon total-payments">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/></svg>
            </div>
            <div className="sr-stat-content">
              <div className="sr-stat-label">Total Transactions</div>
              <div className="sr-stat-value">{stats.totalTransactions}</div>
            </div>
          </div>
          <div className="sr-stat-card">
            <div className="sr-stat-icon pending-review">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>
            </div>
            <div className="sr-stat-content">
              <div className="sr-stat-label">Pending Reviews</div>
              <div className="sr-stat-value">{stats.pendingReviews}</div>
            </div>
          </div>
        </div>
      </div>

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search by resident, block, lot, or reference..."
        filters={[
          {
            type: 'select',
            label: 'All Methods',
            value: filterMethod,
            onChange: setFilterMethod,
            options: ['GCash', 'QR Ph', 'Card', 'Cash']
          }
        ]}
        onClear={clearFilters}
      />
      <PaymentTable
        payments={payments}
        loading={loading}
        error={error}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onView={handleView}
        title="Payments"
      />

      {totalPages > 1 && (
        <div className="adm-pagination">
          <button
            className="adm-pagination-btn"
            onClick={() => setCurrentPage(1)}
            disabled={currentPage === 1}
            title="First Page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="11 17 6 12 11 7" />
              <polyline points="18 17 13 12 18 7" />
            </svg>
          </button>
          <button
            className="adm-pagination-btn"
            onClick={() => setCurrentPage(currentPage - 1)}
            disabled={currentPage === 1}
            title="Previous Page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>

          <div className="adm-pagination-info">
            Page {currentPage} of {totalPages}
          </div>

          <button
            className="adm-pagination-btn"
            onClick={() => setCurrentPage(currentPage + 1)}
            disabled={currentPage === totalPages}
            title="Next Page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="9 18 15 12 9 6" />
            </svg>
          </button>
          <button
            className="adm-pagination-btn"
            onClick={() => setCurrentPage(totalPages)}
            disabled={currentPage === totalPages}
            title="Last Page"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <polyline points="13 17 18 12 13 7" />
              <polyline points="6 17 11 12 6 7" />
            </svg>
          </button>

          <select
            className="adm-items-per-page"
            value={itemsPerPage}
            onChange={(e) => {
              setItemsPerPage(Number(e.target.value));
              setCurrentPage(1);
            }}
          >
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>
      )}

      <ViewPaymentModal
        show={showViewModal}
        payment={selectedPayment}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onClose={() => setShowViewModal(false)}
      />
    </div>
  );
}

export default StaffPayment;
