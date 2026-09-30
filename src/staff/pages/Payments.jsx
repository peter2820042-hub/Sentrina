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

  const getPageNumbers = (currentPage, totalPages) => {
    const pages = [];
    const showEllipsis = totalPages > 7;
    if (!showEllipsis) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (currentPage > 3) pages.push('...');
    for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
      if (!pages.includes(i)) pages.push(i);
    }
    if (currentPage < totalPages - 2) pages.push('...');
    if (!pages.includes(totalPages)) pages.push(totalPages);
    return pages;
  };

  const startEntry = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalCount);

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
        <div className="vt-pagination">
          <div className="vt-pagination-info">
            Showing {startEntry} to {endEntry} of {totalCount} entries
          </div>
          <div className="vt-pagination-controls">
            <select
              className="vt-pagination-select"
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
            <button
              className="vt-pagination-btn"
              onClick={() => setCurrentPage(currentPage - 1)}
              disabled={currentPage === 1}
            >
              Previous
            </button>
            <div className="vt-pagination-pages">
              {getPageNumbers(currentPage, totalPages).map((page, idx) =>
                page === '...' ? (
                  <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                ) : (
                  <button
                    key={page}
                    className={`vt-pagination-page ${currentPage === page ? 'vt-pagination-page-active' : ''}`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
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
