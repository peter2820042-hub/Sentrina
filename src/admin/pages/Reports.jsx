import React, { useState, useEffect } from 'react';
import UnifiedTable from '../../components/table/UnifiedTable';
import Button from '../../components/buttons/Button';
import SearchFilter from '../../components/shared/SearchFilter';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip as RechartsTooltip, Legend, BarChart, Bar, XAxis, YAxis, CartesianGrid } from 'recharts';
import './Reports.css';
import PageHeader from '../../layouts/PageHeader';
import { useToast } from '../../contexts/ToastContext';
import DashboardCharts from '../../components/dashboard/DashboardCharts';

function Reports({ role = 'admin' }) {

  const billingColumns = [
    { header: 'Bill Reference', render: (b) => b.referenceNumber || ('BILL-' + b.id) },
    { header: 'Block / Lot', render: (b) => (b.block && b.lotNumber ? ('Blk ' + b.block + ', Lot ' + b.lotNumber) : b.block ? ('Blk ' + b.block) : '-') },
    { header: 'Resident Name', render: (b) => b.residentName || '-' },
    { header: 'Bill Type', key: 'billType' },
    { header: 'Period', render: (b) => b.period || '-' },
    { header: 'Date Issued', render: (b) => formatDate(b.dateIssued) },
    { header: 'Due Date', render: (b) => formatDate(b.dueDate) },
    { header: 'Amount', render: (b) => formatCurrency(b.amount) },
    { header: 'Status', render: (b) => <span className={'vt-badge ' + (b.status || '').toLowerCase()}>{(b.status || '').toLowerCase() === 'paid' && '✓ '}{b.status}</span> },
  ];

  const paymentColumns = [
    { header: 'Payment ID', render: (p) => p.referenceNumber || ('PAY-' + p.id) },
    { header: 'Block / Lot', render: (p) => (p.block && p.lotNumber ? ('Blk ' + p.block + ', Lot ' + p.lotNumber) : p.block ? ('Blk ' + p.block) : '-') },
    { header: 'Resident Name', render: (p) => p.residentName || '-' },
    { header: 'Method', render: (p) => <span className="pm-method-badge" style={{ textTransform: 'uppercase' }}>{p.paymentMethod || 'Cash'}</span> },
    { header: 'Date', render: (p) => formatDate(p.paymentDate || p.createdAt) },
    { header: 'Gross Amount', render: (p) => formatCurrency(p.grossAmount || p.amount) },
    { header: 'Status', render: (p) => <span className={'vt-badge ' + (p.status || '').toLowerCase()}>{(p.status || '').toLowerCase() === 'paid' && '✓ '}{p.status}</span> },
  ];

  const violationColumns = [
    { header: 'Ticket No.', render: (v) => v.referenceNumber || ('VIO-' + v.id) },
    { header: 'Block / Lot', render: (v) => (v.block && v.lotNumber ? ('Blk ' + v.block + ', Lot ' + v.lotNumber) : v.block ? ('Blk ' + v.block) : '-') },
    { header: 'Resident Name', render: (v) => v.residentName || '-' },
    { header: 'Violation Type', key: 'violationType' },
    { header: 'Date', render: (v) => formatDate(v.dateIssued || v.incidentDate) },
    { header: 'Penalty', render: (v) => formatCurrency(v.penalty || v.fine || 0) },
    { header: 'Status', render: (v) => <span className={'vt-badge ' + (v.status || '').toLowerCase()}>{(v.status || '').toLowerCase() === 'resolved' && '✓ '}{v.status}</span> },
  ];

  const residentColumns = [
    { header: 'Resident Name', render: (r) => r.fullName || '-' },
    { header: 'Block / Lot', render: (r) => (r.block && r.lotNumber ? ('Blk ' + r.block + ', Lot ' + r.lotNumber) : r.block ? ('Blk ' + r.block) : '-') },
    { header: 'Contact', render: (r) => r.phone || r.email || '-' },
    { header: 'Type', render: (r) => r.propertyOwnershipType || 'Resident Owner' },
    { header: 'Status', render: () => <span className="vt-badge approved">✓ Active</span> },
  ];

  const { showToast } = useToast();
  const [activeReportTab, setActiveReportTab] = useState('bills');
  const [loading, setLoading] = useState(true);

  // Data states
  const [summary, setSummary] = useState(null);
  const [dashboardData, setDashboardData] = useState(null);
  const [bills, setBills] = useState([]);
  const [billsPagination, setBillsPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [payments, setPayments] = useState([]);
  const [paymentsPagination, setPaymentsPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [violations, setViolations] = useState([]);
  const [violationsPagination, setViolationsPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [residents, setResidents] = useState([]);
  const [residentsPagination, setResidentsPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  // Search and filter
  const [searchTerm, setSearchTerm] = useState('');
  const [dateRangeFilter, setDateRangeFilter] = useState('all');
  const [reportBlockFilter, setReportBlockFilter] = useState('');
  const [reportLotFilter, setReportLotFilter] = useState('');
  const [reportStatusFilter, setReportStatusFilter] = useState('');
  const [reportBillTypeFilter, setReportBillTypeFilter] = useState('');

  const [currentDataPage, setCurrentDataPage] = useState({ bills: 1, payments: 1, violations: 1, residents: 1 });

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      const [sumRes, billsRes, payRes, vioRes, resRes, dashRes] = await Promise.all([
        fetch('/api/reports/summary'),
        fetch('/api/reports/bills?limit=1000'),
        fetch('/api/reports/payments?limit=1000'),
        fetch('/api/reports/violations?limit=1000'),
        fetch('/api/reports/residents?limit=1000'),
        fetch('/api/dashboard/data'),
      ]);

      if (sumRes.ok) setSummary(await sumRes.json());
      if (dashRes.ok) setDashboardData(await dashRes.json());
      if (billsRes.ok) {
        const billsData = await billsRes.json();
        setBills(Array.isArray(billsData.data) ? billsData.data : []);
        setBillsPagination(billsData.pagination || { page: 1, totalPages: 1, total: 0 });
      }
      if (payRes.ok) {
        const payData = await payRes.json();
        setPayments(Array.isArray(payData.data) ? payData.data : []);
        setPaymentsPagination(payData.pagination || { page: 1, totalPages: 1, total: 0 });
      }
      if (vioRes.ok) {
        const vioData = await vioRes.json();
        setViolations(Array.isArray(vioData.data) ? vioData.data : []);
        setViolationsPagination(vioData.pagination || { page: 1, totalPages: 1, total: 0 });
      }
      if (resRes.ok) {
        const resData = await resRes.json();
        setResidents(Array.isArray(resData.data) ? resData.data : []);
        setResidentsPagination(resData.pagination || { page: 1, totalPages: 1, total: 0 });
      }
    } catch (err) {
      console.error('Error fetching report data:', err);
      showToast('error', 'Failed to load report analytics');
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amt) => {
    const num = Number(amt) || 0;
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(num);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  
  const safeSummary = summary || {
    totalResidents: 0,
    totalBillsAmount: 0,
    totalPaymentsAmount: 0,
    totalViolationsAmount: 0,
    totalBills: 0,
    totalPayments: 0,
    totalViolations: 0,
    paidBills: 0,
    pendingBills: 0,
    overdueBills: 0
  };

  const collectionRate = summary && safeSummary.totalBillsAmount > 0
    ? Math.min(100, Math.round((safeSummary.totalPaymentsAmount / safeSummary.totalBillsAmount) * 100))
    : 0;

    const statementData = summary ? [
      { name: 'Settled', value: Number(safeSummary.paidBills || 0), color: '#16a34a' },
      { name: 'Pending', value: Number(safeSummary.pendingBills || 0), color: '#eab308' },
      { name: 'Overdue', value: Number(safeSummary.overdueBills || 0), color: '#dc2626' }
    ] : [];

    const financialData = summary ? [
      { name: 'Financials', 'Invoiced Dues': Number(safeSummary.totalBillsAmount || 0), 'Total Collections': Number(safeSummary.totalPaymentsAmount || 0) }
    ] : [];


  const getCurrentPagination = () => {
    if (activeReportTab === 'bills') return billsPagination;
    if (activeReportTab === 'payments') return paymentsPagination;
    if (activeReportTab === 'violations') return violationsPagination;
    if (activeReportTab === 'residents') return residentsPagination;
    return { page: 1, totalPages: 1, total: 0 };
  };

  const handlePageChange = (newPage) => {
    setCurrentDataPage(prev => ({ ...prev, [activeReportTab]: newPage }));
  };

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

  const handleTabChange = (tab) => {
    setActiveReportTab(tab);
    setCurrentDataPage(prev => ({ ...prev, [tab]: 1 }));
    setSearchTerm('');
    setReportBlockFilter('');
    setReportLotFilter('');
    setReportStatusFilter('');
    setReportBillTypeFilter('');
  };

  const getFilteredData = (data, tab) => {
    let filtered = [...data];
    if (searchTerm.trim()) {
      const q = searchTerm.trim().toLowerCase();
      if (tab === 'bills') {
        filtered = filtered.filter(b =>
          b.billReference?.toLowerCase().includes(q) ||
          b.residentName?.toLowerCase().includes(q) ||
          String(b.lotNumber).includes(q) ||
          b.billType?.toLowerCase().includes(q)
        );
      } else if (tab === 'payments') {
        filtered = filtered.filter(p =>
          p.residentName?.toLowerCase().includes(q) ||
          p.billReference?.toLowerCase().includes(q) ||
          String(p.lotNumber).includes(q)
        );
      } else if (tab === 'violations') {
        filtered = filtered.filter(v =>
          v.residentName?.toLowerCase().includes(q) ||
          v.violationType?.toLowerCase().includes(q) ||
          String(v.lotNumber).includes(q)
        );
      } else if (tab === 'residents') {
        filtered = filtered.filter(r =>
          r.fullName?.toLowerCase().includes(q) ||
          String(r.lotNumber).includes(q) ||
          r.email?.toLowerCase().includes(q)
        );
      }
    }
    if (reportBlockFilter) {
      filtered = filtered.filter(item => String(item.block) === String(reportBlockFilter));
    }
    if (reportLotFilter) {
      filtered = filtered.filter(item => String(item.lotNumber) === String(reportLotFilter));
    }
    if (reportStatusFilter) {
      filtered = filtered.filter(item => item.status === reportStatusFilter);
    }
    if (reportBillTypeFilter && tab === 'bills') {
      filtered = filtered.filter(item => item.billType === reportBillTypeFilter);
    }
    return filtered;
  };

  const getPaginatedData = (data, tab) => {
    const filtered = getFilteredData(data, tab);
    const pagination = getCurrentPagination();
    const pageSize = 10;
    const start = (pagination.page - 1) * pageSize;
    return {
      pageData: filtered.slice(start, start + pageSize),
      totalFiltered: filtered.length,
      totalPages: Math.ceil(filtered.length / pageSize) || 1
    };
  };

  // Export to Professional PDF
  const handleExportPDF = (data, filename, title) => {
    if (!data || data.length === 0) {
      showToast('error', 'No data available to export');
      return;
    }

    const doc = new jsPDF();

    doc.setFontSize(18);
    doc.setTextColor(11, 34, 57);
    doc.text('Calamba Sentrina Homeowners Association', 14, 22);

    doc.setFontSize(12);
    doc.setTextColor(100, 116, 139);
    doc.text('Official System Generated Report', 14, 30);

    doc.setFontSize(14);
    doc.setTextColor(0, 0, 0);
    doc.text(title, 14, 42);

    doc.setFontSize(10);
    doc.setTextColor(100, 116, 139);
    doc.text(`Generated on: ${new Date().toLocaleDateString('en-PH')} ${new Date().toLocaleTimeString('en-PH')}`, 14, 48);

    const headers = Object.keys(data[0]);
    const formattedHeaders = headers.map(h => h.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase()));
    const rows = data.map(row => headers.map(header => row[header] !== null && row[header] !== undefined ? String(row[header]) : ''));

    doc.autoTable({
      startY: 55,
      head: [formattedHeaders],
      body: rows,
      theme: 'grid',
      headStyles: { fillColor: [11, 34, 57], textColor: 255 },
      alternateRowStyles: { fillColor: [248, 250, 252] },
      styles: { fontSize: 8, cellPadding: 3 },
    });

    doc.save(`${filename}_${new Date().toISOString().slice(0, 10)}.pdf`);
    showToast('success', `Exported ${filename}.pdf successfully!`);
  };

  // Export to CSV Function
  const exportToCSV = (data, filename) => {
    if (!data || data.length === 0) {
      showToast('error', 'No data available to export');
      return;
    }

    const headers = Object.keys(data[0]);
    const csvRows = [
      headers.join(','),
      ...data.map((row) =>
        headers
          .map((fieldName) => {
            const val = row[fieldName] !== null && row[fieldName] !== undefined ? String(row[fieldName]) : '';
            return `"${val.replace(/"/g, '""')}"`;
          })
          .join(',')
      ),
    ];

    const blob = new Blob([csvRows.join('\r\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('success', `Exported ${filename}.csv successfully!`);
  };

  return (
    <div className="adm-reports-container">
      <div className="no-print">
        <PageHeader
          icon={
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
          }
          title={role === 'admin' ? "Administrator Fiscal & Governance Reports" : "Staff Operational Reports"}
          subtitle="Generate, audit, analyze, and export comprehensive subdivision accounts, payments, and community logs"
          actions={
            <div className="rep-header-actions">
              <Button variant="csv" onClick={() => {
                  if (activeReportTab === 'bills') exportToCSV(bills, 'Sentrina_Billing_Ledger');
                  else if (activeReportTab === 'payments') exportToCSV(payments, 'Sentrina_Payments_Audit');
                  else if (activeReportTab === 'violations') exportToCSV(violations, 'Sentrina_Violations_Log');
                  else if (activeReportTab === 'residents') exportToCSV(residents, 'Sentrina_Occupancy_Directory');
                  else {
                    exportToCSV(
                      [
                        { Metric: 'Subdivision Total Residents', Value: summary?.totalResidents || 0 },
                        { Metric: 'Total Billed Statements', Value: summary?.totalBills || 0 },
                        { Metric: 'Total Invoiced Amount (PHP)', Value: summary?.totalBillsAmount || 0 },
                        { Metric: 'Total Collections (PHP)', Value: summary?.totalPaymentsAmount || 0 },
                        { Metric: 'Collection Efficiency Rate (%)', Value: `${collectionRate}%` },
                        { Metric: 'Active Delinquent Accounts', Value: summary?.overdueBills || 0 },
                        { Metric: 'Total Violation Penalties (PHP)', Value: summary?.totalViolationsAmount || 0 },
                      ],
                      'Sentrina_Executive_Financial_Summary'
                    );
                  }
                }}
              >
                Export CSV
              </Button>
            </div>
          }
        />

        {/* Report Navigation Tabs */}
        <div className="rep-tabs-container">
          <div className="rep-tabs-bar" role="tablist">
            <button
              type="button"
              role="tab"
              aria-selected={activeReportTab === 'bills'}
              className={`rep-tab ${activeReportTab === 'bills' ? 'active' : ''}`}
              onClick={() => handleTabChange('bills')}
            >
              <svg className="rep-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="2" y="5" width="20" height="14" rx="2" />
                <line x1="2" y1="10" x2="22" y2="10" />
              </svg>
              <span className="rep-tab-label">Billing Ledger</span>
              <span className="rep-tab-badge">{bills.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeReportTab === 'payments'}
              className={`rep-tab ${activeReportTab === 'payments' ? 'active' : ''}`}
              onClick={() => handleTabChange('payments')}
            >
              <svg className="rep-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <path d="M16 8h-6a2 2 0 1 0 0 4h4a2 2 0 1 1 0 4H8" />
                <path d="M12 18V6" />
              </svg>
              <span className="rep-tab-label">Collections &amp; Cashflow</span>
              <span className="rep-tab-badge">{payments.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeReportTab === 'violations'}
              className={`rep-tab ${activeReportTab === 'violations' ? 'active' : ''}`}
              onClick={() => handleTabChange('violations')}
            >
              <svg className="rep-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z" />
                <line x1="12" y1="9" x2="12" y2="13" />
                <line x1="12" y1="17" x2="12.01" y2="17" />
              </svg>
              <span className="rep-tab-label">Violations &amp; Penalties</span>
              <span className="rep-tab-badge">{violations.length}</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeReportTab === 'residents'}
              className={`rep-tab ${activeReportTab === 'residents' ? 'active' : ''}`}
              onClick={() => handleTabChange('residents')}
            >
              <svg className="rep-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
              <span className="rep-tab-label">Homeowners Master List</span>
              <span className="rep-tab-badge">{residents.length}</span>
            </button>
          </div>
        </div>
      </div>

        {/* Printable Report Header */}
      <div className="rep-printable-header">
        <div className="rep-print-brand">
          <h2>CALAMBA SENTRINA HOMEOWNERS ASSOCIATION</h2>
          <p className="print-sub">Official Community Management Operational &amp; Financial Audit Report</p>
          <div className="print-meta-grid">
            <span><strong>Scope:</strong> Subdivision Master Operations</span>
            <span><strong>Authority:</strong> Office of the HOA Board / PMO</span>
            <span><strong>Date Generated:</strong> {new Date().toLocaleString('en-PH')}</span>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="rep-loading-state">
          <div className="rep-spinner"></div>
          <p>Compiling database analytics...</p>
        </div>
      ) : (
        <div className="rep-content-wrapper">

          {/* TAB 1: BILLING LEDGER */}
          {activeReportTab === 'bills' && (
            <div className="rep-table-section">
              <div className="rep-table-header no-print">
                <div className="table-title-group">
                  <h3>Billing Statements Master Ledger</h3>
                  <p>Comprehensive record of all assessment fees, monthly dues, and utilities</p>
                </div>
                <SearchFilter
                  searchQuery={searchTerm}
                  onSearchChange={(val) => { setSearchTerm(val); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); }}
                  searchPlaceholder="Search bills..."
                    filters={[
                      {
                        type: 'select',
                        label: 'Block',
                        value: reportBlockFilter,
                        onChange: (val) => { setReportBlockFilter(val); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); },
                        options: [
                          { label: 'All Blocks', value: '' },
                          ...[...new Set(bills.map(b => b.block).filter(Boolean))].sort().map(block => ({ label: block, value: block }))
                        ]
                      },
                      {
                        type: 'select',
                        label: 'Lot',
                        value: reportLotFilter,
                        onChange: (val) => { setReportLotFilter(val); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); },
                        options: [
                          { label: 'All Lots', value: '' },
                          ...Array.from({ length: 30 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }))
                        ]
                      },
                      {
                        type: 'select',
                        label: 'Status',
                        value: reportStatusFilter,
                        onChange: (val) => { setReportStatusFilter(val); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); },
                        options: [
                          { label: 'All Statuses', value: '' },
                          { label: 'Paid', value: 'paid' },
                          { label: 'Pending', value: 'pending' },
                          { label: 'Overdue', value: 'overdue' }
                        ]
                      }
                    ]}
                    onClear={() => {
                      setSearchTerm('');
                      setReportBlockFilter('');
                      setReportLotFilter('');
                      setReportStatusFilter('');
                      setCurrentDataPage(prev => ({ ...prev, bills: 1 }));
                    }}
                  />
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(bills, 'bills');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <UnifiedTable title="Billing Ledger" columns={billingColumns} data={pageData} />
                    {totalPages > 1 && (
                      <div className="vt-pagination">
                        <div className="vt-pagination-info">
                          Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, totalFiltered)} of {totalFiltered} entries
                        </div>
                        <div className="vt-pagination-controls">
                          <select className="vt-pagination-select" value={10} disabled>
                            <option value={10}>10 / page</option>
                          </select>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Previous</button>
                          <div className="vt-pagination-pages">
                            {getPageNumbers(pagination.page, totalPages).map((page, idx) =>
                              page === '...' ? (
                                <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                              ) : (
                                <button key={page} className={`vt-pagination-page ${pagination.page === page ? 'vt-pagination-page-active' : ''}`} onClick={() => handlePageChange(page)}>{page}</button>
                              )
                            )}
                          </div>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 3: PAYMENTS & COLLECTIONS */}
          {activeReportTab === 'payments' && (
            <div className="rep-table-section">
              <div className="rep-table-header no-print">
                <div className="table-title-group">
                  <h3>Approved Collections &amp; Remittances Audit</h3>
                  <p>Verified funds received through GCash, QR Ph, Card, or Admin Cash Desk</p>
                </div>
                <SearchFilter
                  searchQuery={searchTerm}
                  onSearchChange={(val) => { setSearchTerm(val); setCurrentDataPage(prev => ({ ...prev, payments: 1 })); }}
                  searchPlaceholder="Search payments..."
                    filters={[
                      {
                        type: 'select',
                        label: 'Block',
                        value: reportBlockFilter,
                        onChange: (val) => { setReportBlockFilter(val); setCurrentDataPage(prev => ({ ...prev, payments: 1 })); },
                        options: [
                          { label: 'All Blocks', value: '' },
                          ...[...new Set(payments.map(p => p.block).filter(Boolean))].sort().map(block => ({ label: block, value: block }))
                        ]
                      },
                      {
                        type: 'select',
                        label: 'Lot',
                        value: reportLotFilter,
                        onChange: (val) => { setReportLotFilter(val); setCurrentDataPage(prev => ({ ...prev, payments: 1 })); },
                        options: [
                          { label: 'All Lots', value: '' },
                          ...Array.from({ length: 30 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }))
                        ]
                      },
                      {
                        type: 'select',
                        label: 'Status',
                        value: reportStatusFilter,
                        onChange: (val) => { setReportStatusFilter(val); setCurrentDataPage(prev => ({ ...prev, payments: 1 })); },
                        options: [
                          { label: 'All Statuses', value: '' },
                          { label: 'Verified', value: 'verified' },
                          { label: 'Pending', value: 'pending' },
                          { label: 'Rejected', value: 'rejected' }
                        ]
                      }
                    ]}
                    onClear={() => {
                      setSearchTerm('');
                      setReportBlockFilter('');
                      setReportLotFilter('');
                      setReportStatusFilter('');
                      setCurrentDataPage(prev => ({ ...prev, payments: 1 }));
                    }}
                  />
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(payments, 'payments');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <UnifiedTable title="Collections Ledger" columns={paymentColumns} data={pageData} />
                    {totalPages > 1 && (
                      <div className="vt-pagination">
                        <div className="vt-pagination-info">
                          Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, totalFiltered)} of {totalFiltered} entries
                        </div>
                        <div className="vt-pagination-controls">
                          <select className="vt-pagination-select" value={10} disabled>
                            <option value={10}>10 / page</option>
                          </select>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Previous</button>
                          <div className="vt-pagination-pages">
                            {getPageNumbers(pagination.page, totalPages).map((page, idx) =>
                              page === '...' ? (
                                <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                              ) : (
                                <button key={page} className={`vt-pagination-page ${pagination.page === page ? 'vt-pagination-page-active' : ''}`} onClick={() => handlePageChange(page)}>{page}</button>
                              )
                            )}
                          </div>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 4: VIOLATIONS & PENALTIES */}
          {activeReportTab === 'violations' && (
            <div className="rep-table-section">
              <div className="rep-table-header no-print">
                <div className="table-title-group">
                  <h3>Community Infractions &amp; Penalty Log</h3>
                  <p>Documented subdivision rule violations, notices, and financial sanctions</p>
                </div>
                <SearchFilter
                  searchQuery={searchTerm}
                  onSearchChange={(val) => { setSearchTerm(val); setCurrentDataPage(prev => ({ ...prev, violations: 1 })); }}
                  searchPlaceholder="Search violations..."
                    filters={[
                      {
                        type: 'select',
                        label: 'Block',
                        value: reportBlockFilter,
                        onChange: (val) => { setReportBlockFilter(val); setCurrentDataPage(prev => ({ ...prev, violations: 1 })); },
                        options: [
                          { label: 'All Blocks', value: '' },
                          ...[...new Set(violations.map(v => v.block).filter(Boolean))].sort().map(block => ({ label: block, value: block }))
                        ]
                      },
                      {
                        type: 'select',
                        label: 'Lot',
                        value: reportLotFilter,
                        onChange: (val) => { setReportLotFilter(val); setCurrentDataPage(prev => ({ ...prev, violations: 1 })); },
                        options: [
                          { label: 'All Lots', value: '' },
                          ...Array.from({ length: 30 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }))
                        ]
                      },
                      {
                        type: 'select',
                        label: 'Status',
                        value: reportStatusFilter,
                        onChange: (val) => { setReportStatusFilter(val); setCurrentDataPage(prev => ({ ...prev, violations: 1 })); },
                        options: [
                          { label: 'All Statuses', value: '' },
                          { label: 'Pending', value: 'pending' },
                          { label: 'Warning', value: 'warning' },
                          { label: 'Resolved', value: 'resolved' },
                          { label: 'Unpaid', value: 'unpaid' }
                        ]
                      }
                    ]}
                    onClear={() => {
                      setSearchTerm('');
                      setReportBlockFilter('');
                      setReportLotFilter('');
                      setReportStatusFilter('');
                      setCurrentDataPage(prev => ({ ...prev, violations: 1 }));
                    }}
                  />
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(violations, 'violations');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <UnifiedTable title="Infractions Ledger" columns={violationColumns} data={pageData} />
                    {totalPages > 1 && (
                      <div className="vt-pagination">
                        <div className="vt-pagination-info">
                          Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, totalFiltered)} of {totalFiltered} entries
                        </div>
                        <div className="vt-pagination-controls">
                          <select className="vt-pagination-select" value={10} disabled>
                            <option value={10}>10 / page</option>
                          </select>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Previous</button>
                          <div className="vt-pagination-pages">
                            {getPageNumbers(pagination.page, totalPages).map((page, idx) =>
                              page === '...' ? (
                                <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                              ) : (
                                <button key={page} className={`vt-pagination-page ${pagination.page === page ? 'vt-pagination-page-active' : ''}`} onClick={() => handlePageChange(page)}>{page}</button>
                              )
                            )}
                          </div>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 5: RESIDENTS DIRECTORY */}
          {activeReportTab === 'residents' && (
            <div className="rep-table-section">
              <div className="rep-table-header no-print">
                <div className="table-title-group">
                  <h3>Master Resident &amp; Property Directory</h3>
                  <p>Certified census of homeowners, assigned lots, and contact points</p>
                </div>
                <SearchFilter
                  searchQuery={searchTerm}
                  onSearchChange={(val) => { setSearchTerm(val); setCurrentDataPage(prev => ({ ...prev, residents: 1 })); }}
                  searchPlaceholder="Search residents..."
                    filters={[
                      {
                        type: 'select',
                        label: 'Block',
                        value: reportBlockFilter,
                        onChange: (val) => { setReportBlockFilter(val); setCurrentDataPage(prev => ({ ...prev, residents: 1 })); },
                        options: [
                          { label: 'All Blocks', value: '' },
                          ...[...new Set(residents.map(r => r.block).filter(Boolean))].sort().map(block => ({ label: block, value: block }))
                        ]
                      },
                      {
                        type: 'select',
                        label: 'Lot',
                        value: reportLotFilter,
                        onChange: (val) => { setReportLotFilter(val); setCurrentDataPage(prev => ({ ...prev, residents: 1 })); },
                        options: [
                          { label: 'All Lots', value: '' },
                          ...Array.from({ length: 30 }, (_, i) => ({ label: `Lot ${i + 1}`, value: String(i + 1) }))
                        ]
                      }
                    ]}
                    onClear={() => {
                      setSearchTerm('');
                      setReportBlockFilter('');
                      setReportLotFilter('');
                      setCurrentDataPage(prev => ({ ...prev, residents: 1 }));
                    }}
                  />
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(residents, 'residents');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <UnifiedTable title="Resident Census" columns={residentColumns} data={pageData} />
                    {totalPages > 1 && (
                      <div className="vt-pagination">
                        <div className="vt-pagination-info">
                          Showing {((pagination.page - 1) * 10) + 1} to {Math.min(pagination.page * 10, totalFiltered)} of {totalFiltered} entries
                        </div>
                        <div className="vt-pagination-controls">
                          <select className="vt-pagination-select" value={10} disabled>
                            <option value={10}>10 / page</option>
                          </select>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Previous</button>
                          <div className="vt-pagination-pages">
                            {getPageNumbers(pagination.page, totalPages).map((page, idx) =>
                              page === '...' ? (
                                <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                              ) : (
                                <button key={page} className={`vt-pagination-page ${pagination.page === page ? 'vt-pagination-page-active' : ''}`} onClick={() => handlePageChange(page)}>{page}</button>
                              )
                            )}
                          </div>
                          <button className="vt-pagination-btn" onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        </div>
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

        </div>
      )}
    </div>
  );
}

export default Reports;
