import React, { useState, useEffect, useMemo, useCallback } from 'react';
import './Payment.css';

import ViewPaymentModal from '../../components/modals/ViewPaymentModal';
import AdvancePaymentModal from '../../components/modals/AdvancePaymentModal';
import PageHeader from '../../layouts/PageHeader';
import PaymentTable from '../../components/table/PaymentTable';
import Button from '../../components/buttons/Button';
import SearchFilter from '../../components/shared/SearchFilter';
import { usePayments } from '../../hooks/usePayments';
import { useBilling } from '../../hooks/useBilling';
import KpiCards from '../../components/dashboard/KpiCards';

import { PaymentsIcon } from '../../assets/Icons';
import '../../components/cards/AccountsCards.css';
import { RESIDENTIAL_BLOCKS, getLotsForBlock } from '../../constants/subdivisionLots';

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
  const { residents, fetchResidents } = useBilling();

  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [viewMode, setViewMode] = useState('grid');
  const [exporting, setExporting] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [filterMethod, setFilterMethod] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [filterDate, setFilterDate] = useState('');

  const [showViewModal, setShowViewModal] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);

  useEffect(() => {
    fetchResidents();
  }, [fetchResidents]);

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
    const validPayments = payments.filter(p => {
      const s = p.status?.toLowerCase() || '';
      return s !== 'pending' && s !== 'cancelled' && s !== 'canceled' && (s === 'paid' || s === 'approved' || s === 'success');
    });
    const totalCollections = validPayments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const totalTransactions = validPayments.length;
    const totalGCash = validPayments.filter(p => {
      const m = (p.paymentMethod || '').toLowerCase();
      return m.includes('gcash') || m.includes('paymongo') || m.includes('online') || m.includes('card') || m.includes('qr');
    }).reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    const totalCash = validPayments.filter(p => {
      const m = (p.paymentMethod || '').toLowerCase();
      return m.includes('cash') || m === 'cash';
    }).reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
    return { totalCollections, totalTransactions, totalGCash, totalCash };
  }, [payments]);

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

  const lotOptions = useMemo(() => {
    if (filterBlock) {
      return getLotsForBlock(filterBlock).map(l => ({ label: `Lot ${l}`, value: String(l) }));
    }
    return Array.from({ length: 59 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }));
  }, [filterBlock]);

  return (
    <div className="adm-reports-container">
      {/* Financial Collections KPI Strip */}
      <div className="mobile-kpi-grid payment-kpi-grid" style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '12px',
        marginBottom: '16px'
      }}>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Collections</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#059669', marginTop: '4px' }}>{formatCurrency(stats.totalCollections)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Verified page receipts</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Cash Payments (OTC)</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{formatCurrency(stats.totalCash)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Over-the-counter settlements</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Online / GCash (PayMongo)</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>{formatCurrency(stats.totalGCash)}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Digital gateway transactions</div>
        </div>
        <div style={{ background: '#ffffff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Total Transactions</div>
          <div style={{ fontSize: '20px', fontWeight: 800, color: '#0f172a', marginTop: '4px' }}>{stats.totalTransactions}</div>
          <div style={{ fontSize: '11.5px', color: '#64748b', marginTop: '2px' }}>Recorded payment entries</div>
        </div>
      </div>

       <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: '12px', gap: '8px' }}>
         <Button variant="secondary" onClick={exportToCSV} disabled={exporting || payments.length === 0}>
           {exporting ? 'Exporting...' : 'Export CSV'}
         </Button>
         <Button variant="success" onClick={() => setShowAdvanceModal(true)}>
           Advance Payment
         </Button>
       </div>

      <div className="admin-payment-filters">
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
              { label: 'Advance Credit', value: 'advance credit' },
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
            onChange: (val) => {
              setFilterBlock(val);
              setFilterLot('');
            },
            options: [
              { label: 'All Blocks', value: '' },
              ...RESIDENTIAL_BLOCKS.map(b => ({ label: `Block ${b.block}`, value: String(b.block) }))
            ]
          },
          {
            label: 'Lot',
            type: 'select',
            value: filterLot,
            onChange: setFilterLot,
            options: [
              { label: 'All Lots', value: '' },
              ...lotOptions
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
      </div>

      <PaymentTable
        payments={payments}
        loading={loading}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onView={handleView}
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
              <option value={20}>20 / page</option>
              <option value={40}>40 / page</option>
              <option value={60}>60 / page</option>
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

      <AdvancePaymentModal
        show={showAdvanceModal}
        onClose={() => setShowAdvanceModal(false)}
        residents={residents}
        onSuccess={() => {
          fetchPayments({
            currentPage,
            itemsPerPage,
            filterMethod,
            filterStatus,
            filterBlock,
            filterLot,
            filterDate,
            searchQuery
          });
          fetchResidents();
        }}
      />
    </div>
  );
}

export default AdminPayments;
