import React, { useState, useEffect } from 'react';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import './Reports.css';
import PageHeader from '../../layouts/PageHeader';
import { useToast } from '../../contexts/ToastContext';

function Reports({ role = 'admin' }) {
  const { showToast } = useToast();
  const [activeReportTab, setActiveReportTab] = useState('summary');
  const [loading, setLoading] = useState(true);

  // Data states
  const [summary, setSummary] = useState(null);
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
  const [reportStatusFilter, setReportStatusFilter] = useState('');
  const [reportBillTypeFilter, setReportBillTypeFilter] = useState('');

  const [currentDataPage, setCurrentDataPage] = useState({ bills: 1, payments: 1, violations: 1, residents: 1 });

  useEffect(() => {
    fetchReportData();
  }, []);

  const fetchReportData = async () => {
    try {
      setLoading(true);
      const [sumRes, billsRes, payRes, vioRes, resRes] = await Promise.all([
        fetch('/api/reports/summary'),
        fetch('/api/reports/bills?limit=1000'),
        fetch('/api/reports/payments?limit=1000'),
        fetch('/api/reports/violations?limit=1000'),
        fetch('/api/reports/residents?limit=1000'),
      ]);

      if (sumRes.ok) setSummary(await sumRes.json());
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

  const collectionRate = summary && summary.totalBillsAmount > 0
    ? Math.min(100, Math.round((summary.totalPaymentsAmount / summary.totalBillsAmount) * 100))
    : 0;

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

  const handleTabChange = (tab) => {
    setActiveReportTab(tab);
    setCurrentDataPage(prev => ({ ...prev, [tab]: 1 }));
    setSearchTerm('');
    setReportBlockFilter('');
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
      filtered = filtered.filter(item => item.block === reportBlockFilter);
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
    const pageSize = 25;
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
              <button className="rep-btn rep-btn-print" onClick={() => {
                if (activeReportTab === 'bills') handleExportPDF(bills, 'Sentrina_Billing_Ledger', 'Billing & Invoicing Ledger');
                else if (activeReportTab === 'payments') handleExportPDF(payments, 'Sentrina_Payments_Audit', 'Payments & Collections Audit');
                else if (activeReportTab === 'violations') handleExportPDF(violations, 'Sentrina_Violations_Log', 'Community Violations Log');
                else if (activeReportTab === 'residents') handleExportPDF(residents, 'Sentrina_Occupancy_Directory', 'Subdivision Occupancy Directory');
                else {
                  handleExportPDF(
                    [
                      { Metric: 'Subdivision Total Residents', Value: summary?.totalResidents || 0 },
                      { Metric: 'Total Billed Statements', Value: summary?.totalBills || 0 },
                      { Metric: 'Total Invoiced Amount (PHP)', Value: formatCurrency(summary?.totalBillsAmount || 0) },
                      { Metric: 'Total Collections (PHP)', Value: formatCurrency(summary?.totalPaymentsAmount || 0) },
                      { Metric: 'Collection Efficiency Rate (%)', Value: `${collectionRate}%` },
                      { Metric: 'Active Delinquent Accounts', Value: summary?.overdueBills || 0 },
                      { Metric: 'Total Violation Penalties (PHP)', Value: formatCurrency(summary?.totalViolationsAmount || 0) },
                    ],
                    'Sentrina_Executive_Financial_Summary',
                    'Executive Financial & Governance Summary'
                  );
                }
              }}>
                Export to PDF
              </button>
              <button
                className="rep-btn rep-btn-export"
                onClick={() => {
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
                Export to Excel / CSV
              </button>
            </div>
          }
        />

        {/* Report Navigation Tabs */}
        <div className="rep-tabs-bar">
          <button
            className={`rep-tab ${activeReportTab === 'summary' ? 'active' : ''}`}
            onClick={() => handleTabChange('summary')}
          >
            Executive Analytics
          </button>
          <button
            className={`rep-tab ${activeReportTab === 'bills' ? 'active' : ''}`}
            onClick={() => setActiveReportTab('bills')}
          >
            Billing Ledger ({bills.length})
          </button>
          <button
            className={`rep-tab ${activeReportTab === 'payments' ? 'active' : ''}`}
            onClick={() => setActiveReportTab('payments')}
          >
            Collections &amp; Cashflow ({payments.length})
          </button>
          <button
            className={`rep-tab ${activeReportTab === 'violations' ? 'active' : ''}`}
            onClick={() => setActiveReportTab('violations')}
          >
            Violations &amp; Penalties ({violations.length})
          </button>
          <button
            className={`rep-tab ${activeReportTab === 'residents' ? 'active' : ''}`}
            onClick={() => setActiveReportTab('residents')}
          >
            Homeowners Master List ({residents.length})
          </button>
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

          {/* EXECUTIVE ANALYTICS */}
          {activeReportTab === 'summary' && summary && (
            <div className="rep-summary-view">
              <div className="rep-kpi-section-title">Financial &amp; Governance Overview</div>
              <div className="rep-kpi-grid">
                <div className="rep-kpi-card">
                  <div className="rep-kpi-icon residents">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                      <circle cx="9" cy="7" r="4" />
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                      <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                    </svg>
                  </div>
                  <div className="rep-kpi-content">
                    <span className="rep-kpi-value">{summary.totalResidents}</span>
                    <span className="rep-kpi-label">Subdivision Residents</span>
                    <span className="rep-kpi-desc">Registered homeowners across all blocks</span>
                  </div>
                </div>

                <div className="rep-kpi-card">
                  <div className="rep-kpi-icon total-payments">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <line x1="12" y1="1" x2="12" y2="23" />
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
                    </svg>
                  </div>
                  <div className="rep-kpi-content">
                    <span className="rep-kpi-value">{formatCurrency(summary.totalPaymentsAmount)}</span>
                    <span className="rep-kpi-label">Total Collections</span>
                    <span className="rep-kpi-desc">{summary.totalPayments} validated payment remittances</span>
                  </div>
                </div>

                <div className="rep-kpi-card">
                  <div className="rep-kpi-icon pending-review">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                      <line x1="16" y1="13" x2="8" y2="13" />
                      <line x1="16" y1="17" x2="8" y2="17" />
                      <polyline points="10 9 9 9 8 9" />
                    </svg>
                  </div>
                  <div className="rep-kpi-content">
                    <span className="rep-kpi-value">{formatCurrency(summary.totalBillsAmount)}</span>
                    <span className="rep-kpi-label">Total Invoiced Dues</span>
                    <span className="rep-kpi-desc">{summary.totalBills} cumulative statements issued</span>
                  </div>
                </div>

                <div className="rep-kpi-card">
                  <div className="rep-kpi-icon violations">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                      <line x1="12" y1="9" x2="12" y2="13" />
                      <line x1="12" y1="17" x2="12.01" y2="17" />
                    </svg>
                  </div>
                  <div className="rep-kpi-content">
                    <span className="rep-kpi-value">{formatCurrency(summary.totalViolationsAmount)}</span>
                    <span className="rep-kpi-label">Uncollected Penalties</span>
                    <span className="rep-kpi-desc">{summary.totalViolations} recorded policy infractions</span>
                  </div>
                </div>
              </div>

              <div className="rep-health-container">
                <div className="rep-efficiency-card">
                  <div className="eff-header">
                    <div>
                      <h4>Collection Efficiency Rate</h4>
                      <p>Ratio of collected payments vs. total invoiced dues</p>
                    </div>
                    <span className="eff-percentage">{collectionRate}%</span>
                  </div>
                  <div className="eff-bar-wrap">
                    <div className="eff-bar-fill" style={{ width: `${collectionRate}%` }}></div>
                  </div>
                </div>

                <div className="rep-breakdown-card">
                  <h4>Statement Resolution Health</h4>
                  <div className="rep-breakdown-grid">
                    <div className="breakdown-item settled">
                      <span className="label">Settled Statements</span>
                      <span className="num">{summary.paidBills}</span>
                      <span className="desc">Fully paid statements</span>
                    </div>
                    <div className="breakdown-item pending">
                      <span className="label">Pending Payments</span>
                      <span className="num">{summary.pendingBills}</span>
                      <span className="desc">Awaiting settlement</span>
                    </div>
                    <div className="breakdown-item overdue">
                      <span className="label">Overdue Delinquencies</span>
                      <span className="num">{summary.overdueBills}</span>
                      <span className="desc">Action required</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BILLING LEDGER */}
          {activeReportTab === 'bills' && (
            <div className="rep-table-section">
              <div className="rep-table-header no-print">
                <div className="table-title-group">
                  <h3>Billing Statements Master Ledger</h3>
                  <p>Comprehensive record of all assessment fees, monthly dues, and utilities</p>
                </div>
                <div className="rep-filters">
                  <input
                    type="text"
                    placeholder="Search bills..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); }}
                    className="rep-search-input"
                  />
                  <select
                    value={reportBlockFilter}
                    onChange={(e) => { setReportBlockFilter(e.target.value); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); }}
                    className="rep-filter-select"
                  >
                    <option value="">All Blocks</option>
                    {[...new Set(bills.map(b => b.block).filter(Boolean))].sort().map(block => (
                      <option key={block} value={block}>{block}</option>
                    ))}
                  </select>
                  <select
                    value={reportStatusFilter}
                    onChange={(e) => { setReportStatusFilter(e.target.value); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); }}
                    className="rep-filter-select"
                  >
                    <option value="">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="overdue">Overdue</option>
                    <option value="unpaid">Unpaid</option>
                  </select>
                  <select
                    value={reportBillTypeFilter}
                    onChange={(e) => { setReportBillTypeFilter(e.target.value); setCurrentDataPage(prev => ({ ...prev, bills: 1 })); }}
                    className="rep-filter-select"
                  >
                    <option value="">All Types</option>
                    {[...new Set(bills.map(b => b.billType).filter(Boolean))].sort().map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(bills, 'bills');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <div className="rep-table-card">
                      <table className="rep-table">
                        <thead>
                          <tr>
                            <th>Bill Reference</th>
                            <th>Lot / Block</th>
                            <th>Resident Name</th>
                            <th>Bill Type</th>
                            <th>Period</th>
                            <th>Date Issued</th>
                            <th>Due Date</th>
                            <th>Amount</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageData.length === 0 ? (
                            <tr><td colSpan={9} className="rep-empty-row">
                              <div className="rep-empty-state-in-table">
                                <div className="rep-empty-check-icon">✓</div>
                                <div className="rep-empty-text">
                                  <p className="rep-empty-title">No bills found</p>
                                </div>
                              </div>
                            </td></tr>
                          ) : pageData.map((b) => (
                            <tr key={b.id}>
                              <td><strong>{b.billReference}</strong></td>
                              <td>Lot {b.lotNumber}, Blk {b.block || '-'}</td>
                              <td>{b.residentName}</td>
                              <td><span className="rep-type-tag">{b.billType}</span></td>
                              <td>{b.billingPeriod}</td>
                              <td>{formatDate(b.dateIssued)}</td>
                              <td>{formatDate(b.dueDate)}</td>
                              <td className="amt-bold">{formatCurrency(b.amount)}</td>
                              <td>
                                <span className={`rep-tag ${b.status?.toLowerCase()}`}>
                                  {b.status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {totalPages > 1 && (
                      <div className="rep-pagination">
                        <button onClick={() => handlePageChange(1)} disabled={pagination.page === 1}>First</button>
                        <button onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Prev</button>
                        <span>Page {pagination.page} of {totalPages} ({totalFiltered} records)</span>
                        <button onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        <button onClick={() => handlePageChange(totalPages)} disabled={pagination.page === totalPages}>Last</button>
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
                <div className="rep-filters">
                  <input
                    type="text"
                    placeholder="Search payments..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentDataPage(prev => ({ ...prev, payments: 1 })); }}
                    className="rep-search-input"
                  />
                  <select
                    value={reportBlockFilter}
                    onChange={(e) => { setReportBlockFilter(e.target.value); setCurrentDataPage(prev => ({ ...prev, payments: 1 })); }}
                    className="rep-filter-select"
                  >
                    <option value="">All Blocks</option>
                    {[...new Set(payments.map(p => p.block).filter(Boolean))].sort().map(block => (
                      <option key={block} value={block}>{block}</option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(payments, 'payments');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <div className="rep-table-card">
                      <table className="rep-table">
                        <thead>
                          <tr>
                            <th>Transaction ID</th>
                            <th>Lot / Block</th>
                            <th>Resident Name</th>
                            <th>Bill Ref</th>
                            <th>Method</th>
                            <th>Payment Date</th>
                            <th>Amount Paid</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageData.length === 0 ? (
                            <tr><td colSpan={8} className="rep-empty-row">
                              <div className="rep-empty-state-in-table">
                                <div className="rep-empty-check-icon">✓</div>
                                <div className="rep-empty-text">
                                  <p className="rep-empty-title">No payments found</p>
                                </div>
                              </div>
                            </td></tr>
                          ) : pageData.map((p) => (
                            <tr key={p.id}>
                              <td><strong>PAY-{p.id}</strong></td>
                              <td>Lot {p.lotNumber}, Blk {p.block || '-'}</td>
                              <td>{p.residentName}</td>
                              <td>{p.billReference || 'Multi-Item'}</td>
                              <td><span className="method-pill">{p.paymentMethod}</span></td>
                              <td>{formatDate(p.paymentDate)}</td>
                              <td className="amt-bold green">{formatCurrency(p.amount)}</td>
                              <td><span className="rep-tag paid">Settled</span></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {totalPages > 1 && (
                      <div className="rep-pagination">
                        <button onClick={() => handlePageChange(1)} disabled={pagination.page === 1}>First</button>
                        <button onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Prev</button>
                        <span>Page {pagination.page} of {totalPages} ({totalFiltered} records)</span>
                        <button onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        <button onClick={() => handlePageChange(totalPages)} disabled={pagination.page === totalPages}>Last</button>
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
                <div className="rep-filters">
                  <input
                    type="text"
                    placeholder="Search violations..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentDataPage(prev => ({ ...prev, violations: 1 })); }}
                    className="rep-search-input"
                  />
                  <select
                    value={reportBlockFilter}
                    onChange={(e) => { setReportBlockFilter(e.target.value); setCurrentDataPage(prev => ({ ...prev, violations: 1 })); }}
                    className="rep-filter-select"
                  >
                    <option value="">All Blocks</option>
                    {[...new Set(violations.map(v => v.block).filter(Boolean))].sort().map(block => (
                      <option key={block} value={block}>{block}</option>
                    ))}
                  </select>
                  <select
                    value={reportStatusFilter}
                    onChange={(e) => { setReportStatusFilter(e.target.value); setCurrentDataPage(prev => ({ ...prev, violations: 1 })); }}
                    className="rep-filter-select"
                  >
                    <option value="">All Status</option>
                    <option value="pending">Pending</option>
                    <option value="paid">Paid</option>
                    <option value="overdue">Overdue</option>
                  </select>
                </div>
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(violations, 'violations');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <div className="rep-table-card">
                      <table className="rep-table">
                        <thead>
                          <tr>
                            <th>Ticket No.</th>
                            <th>Lot / Block</th>
                            <th>Resident Name</th>
                            <th>Violation Type</th>
                            <th>Date Issued</th>
                            <th>Penalty Fine</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {pageData.length === 0 ? (
                            <tr><td colSpan={7} className="rep-empty-row">
                              <div className="rep-empty-state-in-table">
                                <div className="rep-empty-check-icon">✓</div>
                                <div className="rep-empty-text">
                                  <p className="rep-empty-title">No violations found</p>
                                </div>
                              </div>
                            </td></tr>
                          ) : pageData.map((v) => (
                            <tr key={v.id}>
                              <td><strong>VIO-{v.id}</strong></td>
                              <td>Lot {v.lotNumber}, Blk {v.block || '-'}</td>
                              <td>{v.residentName}</td>
                              <td><span className="rep-type-tag">{v.violationType}</span></td>
                              <td>{formatDate(v.dateIssued)}</td>
                              <td className="amt-bold red">
                                {Number(v.penalty) > 0 ? formatCurrency(v.penalty) : 'Warning'}
                              </td>
                              <td>
                                <span className={`rep-tag ${v.status?.toLowerCase()}`}>
                                  {v.status || 'Pending'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {totalPages > 1 && (
                      <div className="rep-pagination">
                        <button onClick={() => handlePageChange(1)} disabled={pagination.page === 1}>First</button>
                        <button onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Prev</button>
                        <span>Page {pagination.page} of {totalPages} ({totalFiltered} records)</span>
                        <button onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        <button onClick={() => handlePageChange(totalPages)} disabled={pagination.page === totalPages}>Last</button>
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
                <div className="rep-filters">
                  <input
                    type="text"
                    placeholder="Search residents..."
                    value={searchTerm}
                    onChange={(e) => { setSearchTerm(e.target.value); setCurrentDataPage(prev => ({ ...prev, residents: 1 })); }}
                    className="rep-search-input"
                  />
                  <select
                    value={reportBlockFilter}
                    onChange={(e) => { setReportBlockFilter(e.target.value); setCurrentDataPage(prev => ({ ...prev, residents: 1 })); }}
                    className="rep-filter-select"
                  >
                    <option value="">All Blocks</option>
                    {[...new Set(residents.map(r => r.block).filter(Boolean))].sort().map(block => (
                      <option key={block} value={block}>{block}</option>
                    ))}
                  </select>
                </div>
              </div>

              {(() => {
                const { pageData, totalFiltered, totalPages } = getPaginatedData(residents, 'residents');
                const pagination = getCurrentPagination();
                return (
                  <>
                    <div className="rep-table-card">
                      <table className="rep-table">
                        <thead>
                          <tr>
                            <th>Resident ID</th>
                            <th>Full Name</th>
                            <th>Lot / Block</th>
                            <th>Contact No.</th>
                            <th>Email Address</th>
                            <th>Account Status</th>
                          </tr>
                        </thead>
                            <tbody>
                              {pageData.length === 0 ? (
                                <tr><td colSpan={6} className="rep-empty-row">
                                  <div className="rep-empty-state-in-table">
                                    <div className="rep-empty-check-icon">✓</div>
                                    <div className="rep-empty-text">
                                      <p className="rep-empty-title">No residents found</p>
                                    </div>
                                  </div>
                                </td></tr>
                          ) : pageData.map((r) => (
                            <tr key={r.id}>
                              <td><strong>RES-{r.id}</strong></td>
                              <td><strong>{r.fullName}</strong></td>
                              <td>Lot {r.lotNumber}, Blk {r.block || '-'}</td>
                              <td>{r.phone || '-'}</td>
                              <td>{r.email || '-'}</td>
                              <td>
                                <span className="rep-tag paid">Active</span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    {totalPages > 1 && (
                      <div className="rep-pagination">
                        <button onClick={() => handlePageChange(1)} disabled={pagination.page === 1}>First</button>
                        <button onClick={() => handlePageChange(pagination.page - 1)} disabled={pagination.page === 1}>Prev</button>
                        <span>Page {pagination.page} of {totalPages} ({totalFiltered} records)</span>
                        <button onClick={() => handlePageChange(pagination.page + 1)} disabled={pagination.page === totalPages}>Next</button>
                        <button onClick={() => handlePageChange(totalPages)} disabled={pagination.page === totalPages}>Last</button>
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
