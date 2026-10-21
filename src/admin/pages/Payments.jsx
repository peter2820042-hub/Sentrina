import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './Payment.css';
import PaymentTable from '../../components/table/PaymentTable';
import { ViewPaymentModal } from '../../components/modals/UnifiedViewModal';
import PageHeader from '../../layouts/PageHeader';
import Button from '../../components/buttons/Button';
import SearchFilter from '../../components/shared/SearchFilter';
import { usePayments } from '../../hooks/usePayments';
import KpiCards from '../../components/dashboard/KpiCards';
import { PaymentsCardGrid } from '../../components/cards/OperationsCards';
import { PaymentsIcon } from '../../assets/Icons';
import '../../components/cards/AccountsCards.css';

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

function AdminPayments() {
  const { payments, loading, error, totalPages, totalCount, fetchPayments } = usePayments();

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(12);
  const [viewMode, setViewMode] = useState('grid');
  const [exporting, setExporting] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  useEffect(() => {
    const loadPayments = () => fetchPayments({
      currentPage,
      itemsPerPage,
      filterMethod,
      filterStatus,
      filterBlock,
      filterLot,
      filterDate,
      searchQuery
    });
    loadPayments();
    window.addEventListener('dashboard_update', loadPayments);
    return () => window.removeEventListener('dashboard_update', loadPayments);
  }, [fetchPayments, currentPage, itemsPerPage, filterMethod, filterStatus, filterBlock, filterLot, filterDate, searchQuery]);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterMethod, filterStatus, filterBlock, filterLot, filterDate]);

  const clearFilters = () => {
    setSearchQuery('');
    setFilterMethod('');
    setFilterStatus('');
    setFilterBlock('');
    setFilterLot('');
    setFilterDate('');
    setCurrentPage(1);
  };

  const exportToCSV = () => {
    setExporting(true);
    setTimeout(() => {
      const headers = [
        'Payment ID', 'Block / Lot', 'Resident', 'Bill Reference',
        'Gross Amount', 'Payment Method', 'Fee (12% VAT inc.)', 'Net Amount',
        'PayMongo Transaction ID', 'Payment Date', 'Status', 'Approved Date'
      ];
      const csvContent = [
        headers.join(','),
        ...payments.map(p => {
          const gross = p.grossAmount || p.totalAmount || p.amount || 0;
          const fee = p.feeAmount || p.paymongoFeeAmount || 0;
          const net = p.netAmount || (gross - fee);
          const pmId = p.paymongoPaymentId || p.paymongoCheckoutSessionId || '';
          const blkLot = p.block && p.lotNumber ? `Blk ${p.block} Lot ${p.lotNumber}` : (p.lotNumber || '');
          return [
            `"PAY-${p.paymentId || p.id}"`,
            `"${blkLot}"`,
            `"${p.residentName || ''}"`,
            `"${p.billReference || ''}"`,
            gross,
            `"${p.paymentMethod || ''}"`,
            fee,
            net,
            `"${pmId}"`,
            `"${p.paymentDate || ''}"`,
            `"${p.status || ''}"`,
            `"${p.approvedDate || ''}"`
          ].join(',');
        })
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
    const paidPayments = payments.filter(p => p.status?.toLowerCase() === 'paid' || p.status?.toLowerCase() === 'approved');
    const totalCollections = paidPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const totalTransactions = totalCount;
    const totalGCash = paidPayments.filter(p => (p.paymentMethod || '').toLowerCase().includes('gcash')).reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const totalCash = paidPayments.filter(p => {
      const m = (p.paymentMethod || '').toLowerCase();
      return !m.includes('gcash') && (m.includes('cash') || m === 'cash');
    }).reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    return { totalCollections, totalTransactions, totalGCash, totalCash };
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
          <PaymentsIcon />
        }
        title="Payments"
        subtitle="View and manage payment transactions"
        actions={
          <Button variant="csv" onClick={exportToCSV} loading={exporting} disabled={exporting || payments.length === 0}>
            Export CSV
          </Button>
        }
      />

      <div className="adm-kpi-section">
        <KpiCards kpis={{ ...stats, formatCurrency }} type="payments" />
      </div>

      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search payments by resident, lot, PayMongo reference..."
        filters={[
          {
            label: 'Payment Method',
            type: 'select',
            value: filterMethod,
            onChange: setFilterMethod,
            options: [
              { label: 'All Methods', value: '' },
              { label: 'Cash', value: 'cash' },
              { label: 'GCash', value: 'gcash' },
              { label: 'PayMongo', value: 'paymongo' },
              { label: 'Bank Transfer', value: 'bank_transfer' },
            ]
          },
          {
            label: 'Status',
            type: 'select',
            value: filterStatus,
            onChange: setFilterStatus,
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Paid', value: 'paid' },
              { label: 'Pending', value: 'pending' },
              { label: 'Approved', value: 'approved' },
              { label: 'Rejected', value: 'rejected' },
            ]
          },
          {
            label: 'Block',
            type: 'select',
            value: filterBlock,
            onChange: setFilterBlock,
            options: [
              { label: 'All Blocks', value: '' },
              { label: 'Block 1', value: '1' },
              { label: 'Block 2', value: '2' },
              { label: 'Block 3', value: '3' },
              { label: 'Block 4', value: '4' },
            ]
          },
          {
            label: 'Lot',
            type: 'select',
            value: filterLot,
            onChange: setFilterLot,
            options: [
              { label: 'All Lots', value: '' },
              ...Array.from({ length: 30 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }))
            ]
          },
          {
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: setFilterDate
          }
        ]}
        onClear={clearFilters}
      />

      {/* Toggle View: Visual Cards vs Table */}
      <div className="acc-view-toggle-bar">
        <div className="acc-view-stats">
          Showing <strong>{Math.min(12, payments.length)}</strong> of <strong>{payments.length}</strong> payments recorded
        </div>
        <div className="acc-view-mode-btns">
          <button
            type="button"
            className={`acc-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Card Grid View"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            Cards
          </button>
          <button
            type="button"
            className={`acc-view-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Standard Table View"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
            Table
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <PaymentsCardGrid
          payments={payments}
          loading={loading}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          onView={handleView}
        />
      ) : (
        <PaymentTable
          payments={payments}
          loading={loading}
          error={error}
          formatCurrency={formatCurrency}
          formatDate={formatDate}
          onView={handleView}
          title="Payments List"
        />
      )}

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
              <option value={12}>12 / page</option>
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

export default AdminPayments;
