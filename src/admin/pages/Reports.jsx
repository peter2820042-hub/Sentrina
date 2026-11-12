// ==============================================================================
// REPORTS & ANALYTICS MODULE (STRICTLY ACCOUNTING DATA GRIDS & AUDIT LEDGERS)
// Sentrina Subdivision Management System (Admin & Staff)
// Uses UnifiedTable style (.vt-table, .vt-table-container, .vt-status-badge)
// ==============================================================================

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import Button from '../../components/buttons/Button';
import DataEmptyState from '../../components/shared/DataEmptyState';
import KpiCards from '../../components/dashboard/KpiCards';
import '../../components/table/Table.css';
import './Reports.css';

const PHILIPPINES_TIMEZONE = 'Asia/Manila';

const getPhilippineDateParts = (date = new Date()) => {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: PHILIPPINES_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);

  return Object.fromEntries(parts.map(({ type, value }) => [type, value]));
};

const getPhilippineDateValue = (date = new Date()) => {
  const { year, month } = getPhilippineDateParts(date);
  return `${year}-${month}`;
};

const getPhilippineWeekValue = (date = new Date()) => {
  const { year, month, day } = getPhilippineDateParts(date);
  const thursday = new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)));
  const weekday = thursday.getUTCDay() || 7;
  thursday.setUTCDate(thursday.getUTCDate() + 4 - weekday);

  const weekYear = thursday.getUTCFullYear();
  const firstDayOfYear = new Date(Date.UTC(weekYear, 0, 1));
  const week = Math.ceil(((thursday - firstDayOfYear) / 86400000 + 1) / 7);
  return `${weekYear}-W${String(week).padStart(2, '0')}`;
};

export default function ReportsPage({ role = 'admin', user = null }) {
  // Current user info (fallback to localStorage if not directly passed)
  const currentUser = useMemo(() => {
    if (user && (user.fullName || user.username || user.name)) return user;
    try {
      const stored = localStorage.getItem('user');
      if (stored) return JSON.parse(stored);
    } catch {
      // ignore
    }
    return { fullName: role === 'admin' ? 'Administrator' : 'Staff Officer', role };
  }, [user, role]);

  // Active Tab: 'payments' | 'billing' | 'violations' | 'residents'
  const [activeTab, setActiveTab] = useState('payments');

  // Filters State
  const [timeframe, setTimeframe] = useState('monthly'); // 'daily' | 'weekly' | 'monthly' | 'yearly'
  const [dateValue, setDateValue] = useState(() => getPhilippineDateValue());
  const [statusFilter, setStatusFilter] = useState('all');
  const [blockFilter, setBlockFilter] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Pagination per Tab
  const [rowsPerPage, setRowsPerPage] = useState(12);
  const [pages, setPages] = useState({
    payments: 1,
    billing: 1,
    violations: 1,
    residents: 1
  });

  // Data State
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [rawTables, setRawTables] = useState({
    payments: [],
    billing: [],
    violations: [],
    residents: []
  });
  const [lastGeneratedAt, setLastGeneratedAt] = useState(() => new Date());

  // Handle timeframe change and auto-set appropriate default dateValue
  const handleTimeframeChange = (newTf) => {
    setTimeframe(newTf);
    const now = new Date();
    const { year, month, day } = getPhilippineDateParts(now);

    if (newTf === 'daily') {
      setDateValue(`${year}-${month}-${day}`);
    } else if (newTf === 'weekly') {
      setDateValue(getPhilippineWeekValue(now));
    } else if (newTf === 'yearly') {
      setDateValue(year);
    } else {
      // monthly
      setDateValue(`${year}-${month}`);
    }
    setPages({ payments: 1, billing: 1, violations: 1, residents: 1 });
  };

  // Fetch Data from Backend
  const fetchTableData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({
        timeframe,
        date_value: dateValue || '',
        status: statusFilter,
        block: blockFilter
      });

      const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('jwt_token');
      const response = await fetch(`/api/reports/tables?${params.toString()}`, {
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        }
      });
      if (response.status === 401) {
        window.dispatchEvent(new CustomEvent('unauthorized_session'));
        throw new Error('Unauthorized session. Please login again.');
      }
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: Failed to load reports data`);
      }
      const result = await response.json();
      if (result.success && result.data) {
        setRawTables({
          payments: result.data.payments || [],
          billing: result.data.billing || [],
          violations: result.data.violations || [],
          residents: result.data.residents || []
        });
        setLastGeneratedAt(new Date());
      } else {
        throw new Error(result.error || 'Server returned invalid response');
      }
    } catch (err) {
      console.error('Error loading reports tables:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [timeframe, dateValue, statusFilter, blockFilter]);

  useEffect(() => {
    fetchTableData();
  }, [fetchTableData]);

  // Formatters
  const formatCurrency = (amt) => {
    const num = Number(amt) || 0;
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(num);
  };

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '-';
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateStr))) return formatDateOnly(dateStr);
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-PH', {
      timeZone: PHILIPPINES_TIMEZONE,
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatDateOnly = (dateStr) => {
    if (!dateStr) return '-';
    const dateOnly = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (dateOnly) {
      const [, year, month, day] = dateOnly;
      return new Date(Date.UTC(Number(year), Number(month) - 1, Number(day)))
        .toLocaleDateString('en-PH', {
          timeZone: 'UTC',
          year: 'numeric',
          month: 'short',
          day: 'numeric'
        });
    }

    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-PH', {
      timeZone: PHILIPPINES_TIMEZONE,
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  // Helper for Status Badge Class in UnifiedTable
  const getStatusBadgeClass = (status) => {
    const s = String(status || '').toLowerCase();
    if (['paid', 'resolved', 'active', 'approved', 'success'].includes(s)) return 'vt-status-badge active';
    if (['pending', 'in_progress', 'pending_review'].includes(s)) return 'vt-status-badge pending';
    if (['unpaid', 'acknowledged'].includes(s)) return 'vt-status-badge unpaid';
    if (['overdue', 'rejected', 'blocked', 'critical'].includes(s)) return 'vt-status-badge overdue';
    if (s.includes('warning')) return 'vt-status-badge warning';
    return 'vt-status-badge';
  };

  // Print Individual Receipt Row (Browser Print Window)
  const handlePrintReceipt = (payment) => {
    const printWin = window.open('', '_blank', 'width=700,height=750');
    if (!printWin) return;
    const content = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Receipt - ${payment.receiptNo}</title>
        <style>
          body { font-family: 'Roboto Mono', monospace; padding: 30px; color: #111; }
          .header { text-align: center; border-bottom: 2px dashed #333; padding-bottom: 15px; margin-bottom: 20px; }
          .title { font-size: 20px; font-weight: bold; }
          .sub { font-size: 13px; color: #555; }
          .row { display: flex; justify-content: space-between; margin: 8px 0; font-size: 14px; }
          .divider { border-top: 1px dashed #777; margin: 15px 0; }
          .total { font-size: 18px; font-weight: bold; border-top: 2px solid #000; border-bottom: 2px solid #000; padding: 10px 0; margin-top: 15px; }
          .footer { text-align: center; margin-top: 30px; font-size: 12px; color: #666; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">SENTRINA SUBDIVISION HOA</div>
          <div class="sub">Official Payment Receipt & Audit Ledger</div>
        </div>
        <div class="row"><span>Receipt No:</span><strong>${payment.receiptNo}</strong></div>
        <div class="row"><span>Date / Time:</span><span>${formatDateTime(payment.paymentTimestamp || payment.paymentDate)}</span></div>
        <div class="row"><span>Resident Name:</span><strong>${payment.residentName}</strong></div>
        <div class="row"><span>Block / Lot:</span><span>${payment.unit}</span></div>
        <div class="row"><span>Payment Method:</span><span>${payment.paymentMethod}</span></div>
        <div class="row"><span>Processed By:</span><span>${payment.processedBy}</span></div>
        <div class="row"><span>Status:</span><span>${payment.status?.toUpperCase()}</span></div>
        <div class="divider"></div>
        <div class="row total">
          <span>AMOUNT PAID:</span>
          <span>${formatCurrency(payment.amountPaid)}</span>
        </div>
        <div class="footer">
          <p>This is a computer-generated audit receipt from Sentrina Subdivision Management System.</p>
          <p>Generated by: ${currentUser.fullName || currentUser.username} (${role.toUpperCase()})</p>
        </div>
        <script>
          window.onload = function() { window.print(); };
        </script>
      </body>
      </html>
    `;
    printWin.document.open();
    printWin.document.write(content);
    printWin.document.close();
  };

  // Real-time Global Search Filter
  const filteredData = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const payments = rawTables.payments.filter((item) => {
      if (!q) return true;
      return (
        String(item.receiptNo || '').toLowerCase().includes(q) ||
        String(item.residentName || '').toLowerCase().includes(q) ||
        String(item.unit || '').toLowerCase().includes(q) ||
        String(item.paymentMethod || '').toLowerCase().includes(q) ||
        String(item.processedBy || '').toLowerCase().includes(q)
      );
    });

    const billing = rawTables.billing.filter((item) => {
      if (!q) return true;
      return (
        String(item.billRef || '').toLowerCase().includes(q) ||
        String(item.residentName || '').toLowerCase().includes(q) ||
        String(item.unit || '').toLowerCase().includes(q) ||
        String(item.billType || '').toLowerCase().includes(q) ||
        String(item.billingPeriod || '').toLowerCase().includes(q)
      );
    });

    const violations = rawTables.violations.filter((item) => {
      if (!q) return true;
      return (
        String(item.ticketId || '').toLowerCase().includes(q) ||
        String(item.violatorName || '').toLowerCase().includes(q) ||
        String(item.unit || '').toLowerCase().includes(q) ||
        String(item.offense || '').toLowerCase().includes(q) ||
        String(item.remarks || '').toLowerCase().includes(q)
      );
    });

    const residents = rawTables.residents.filter((item) => {
      if (!q) return true;
      return (
        String(item.residentCode || '').toLowerCase().includes(q) ||
        String(item.name || '').toLowerCase().includes(q) ||
        String(item.unit || '').toLowerCase().includes(q) ||
        String(item.contact || '').toLowerCase().includes(q) ||
        String(item.propertyStatus || '').toLowerCase().includes(q)
      );
    });

    return { payments, billing, violations, residents };
  }, [rawTables, searchQuery]);

  // Grand Totals Calculation for Tab 1 & Tab 2
  const paymentsStats = useMemo(() => {
    const list = filteredData.payments || [];
    const validPayments = list.filter(p => {
      const s = String(p.status || '').toLowerCase();
      return s !== 'pending' && s !== 'cancelled' && s !== 'canceled' && (s === 'paid' || s === 'approved' || s === 'success');
    });

    const totalCollections = validPayments.reduce((sum, item) => sum + (Number(item.amountPaid) || 0), 0);
    const totalTransactions = validPayments.length;

    const totalCash = validPayments.filter(p => {
      const m = String(p.paymentMethod || '').toLowerCase();
      return m.includes('cash') || m === 'cash';
    }).reduce((sum, item) => sum + (Number(item.amountPaid) || 0), 0);

    const totalOnline = validPayments.filter(p => {
      const m = String(p.paymentMethod || '').toLowerCase();
      return m.includes('gcash') || m.includes('paymongo') || m.includes('online') || m.includes('card') || m.includes('qr');
    }).reduce((sum, item) => sum + (Number(item.amountPaid) || 0), 0);

    return {
      totalCollections,
      totalCash,
      totalOnline,
      totalTransactions
    };
  }, [filteredData.payments]);

  const paymentsGrandTotal = useMemo(() => {
    return paymentsStats.totalCollections;
  }, [paymentsStats]);

  const billingGrandTotals = useMemo(() => {
    return filteredData.billing.reduce(
      (acc, item) => {
        acc.base += Number(item.baseAmount) || 0;
        acc.penalty += Number(item.penalty) || 0;
        acc.total += Number(item.totalAmount) || (Number(item.baseAmount) || 0) + (Number(item.penalty) || 0);
        return acc;
      },
      { base: 0, penalty: 0, total: 0 }
    );
  }, [filteredData.billing]);

  const residentsWalletTotal = useMemo(() => {
    return filteredData.residents.reduce((sum, item) => sum + (Number(item.advanceCreditBalance) || 0), 0);
  }, [filteredData.residents]);

  const violationsFinesTotal = useMemo(() => {
    return filteredData.violations.reduce((sum, item) => sum + (Number(item.fineAmount) || 0), 0);
  }, [filteredData.violations]);

  // Pagination Slicing
  const currentPage = pages[activeTab] || 1;
  const currentTabItems = filteredData[activeTab] || [];
  const total = currentTabItems.length;
  const totalPages = Math.ceil(total / rowsPerPage) || 1;
  const startEntry = total === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, total);

  const paginatedItems = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return currentTabItems.slice(start, start + rowsPerPage);
  }, [currentTabItems, currentPage, rowsPerPage]);

  const setPageForActiveTab = (pageNumber) => {
    setPages((prev) => ({
      ...prev,
      [activeTab]: Math.max(1, Math.min(pageNumber, totalPages))
    }));
  };

  const getPageNumbers = (curr, tot) => {
    if (tot <= 7) return Array.from({ length: tot }, (_, i) => i + 1);
    if (curr <= 4) return [1, 2, 3, 4, 5, '...', tot];
    if (curr >= tot - 3) return [1, '...', tot - 4, tot - 3, tot - 2, tot - 1, tot];
    return [1, '...', curr - 1, curr, curr + 1, '...', tot];
  };

  // Export to Excel / CSV
  const handleExportCSV = () => {
    let headers = [];
    let rows = [];
    let filename = `Sentrina_${activeTab}_report_${timeframe}_${dateValue || 'all'}.csv`;

    if (activeTab === 'payments') {
      headers = ['Receipt No', 'Resident Name', 'Block/Lot', 'Method', 'Processed By', 'Amount Paid', 'Date & Time', 'Status'];
      rows = filteredData.payments.map((p) => [
        `"${p.receiptNo}"`,
        `"${p.residentName}"`,
        `"${p.unit}"`,
        `"${p.paymentMethod}"`,
        `"${p.processedBy}"`,
        p.amountPaid.toFixed(2),
        `"${formatDateTime(p.paymentTimestamp || p.paymentDate)}"`,
        `"${p.status}"`
      ]);
      rows.push(['"GRAND TOTAL"', '""', '""', '""', '""', paymentsGrandTotal.toFixed(2), '""', '""']);
    } else if (activeTab === 'billing') {
      headers = ['Bill Ref', 'Type', 'Billing Period', 'Name/Unit', 'Base Amount', 'Penalty', 'Total Amount', 'Due Date', 'Days Overdue', 'Status'];
      rows = filteredData.billing.map((b) => [
        `"${b.billRef}"`,
        `"${b.billType}"`,
        `"${b.billingPeriod}"`,
        `"${b.residentName} (${b.unit})"`,
        b.baseAmount.toFixed(2),
        b.penalty.toFixed(2),
        b.totalAmount.toFixed(2),
        `"${formatDateOnly(b.dueDate)}"`,
        b.daysOverdue,
        `"${b.status}"`
      ]);
      rows.push(['"GRAND TOTAL"', '""', '""', '""', billingGrandTotals.base.toFixed(2), billingGrandTotals.penalty.toFixed(2), billingGrandTotals.total.toFixed(2), '""', '""', '""']);
    } else if (activeTab === 'violations') {
      headers = ['Ticket ID', 'Violator Name', 'Block/Lot', 'Offense', 'Fine Amount', 'Date Issued', 'Remarks', 'Status'];
      rows = filteredData.violations.map((v) => [
        `"${v.ticketId}"`,
        `"${v.violatorName}"`,
        `"${v.unit}"`,
        `"${v.offense}"`,
        v.fineAmount.toFixed(2),
        `"${formatDateOnly(v.dateIssued)}"`,
        `"${v.remarks.replace(/"/g, '""')}"`,
        `"${v.status}"`
      ]);
      rows.push(['"GRAND TOTAL"', '""', '""', '""', violationsFinesTotal.toFixed(2), '""', '""', '""']);
    } else if (activeTab === 'residents') {
      headers = ['ID', 'Resident Name', 'Block/Lot', 'Property Status', 'Contact', 'Move-in Date', 'Advance Credit Balance', 'Status'];
      rows = filteredData.residents.map((r) => [
        `"${r.residentCode}"`,
        `"${r.name}"`,
        `"${r.unit}"`,
        `"${r.propertyStatus}"`,
        `"${r.contact}"`,
        `"${formatDateOnly(r.moveInDate)}"`,
        r.advanceCreditBalance.toFixed(2),
        `"${r.status}"`
      ]);
      rows.push(['"GRAND TOTAL"', '""', '""', '""', '""', '""', residentsWalletTotal.toFixed(2), '""']);
    }

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  // Render Date Input based on Timeframe
  const renderDateInput = () => {
    if (timeframe === 'daily') {
      return (
        <input
          type="date"
          className="rp-input"
          value={dateValue}
          onChange={(e) => {
            setDateValue(e.target.value);
            setPages((prev) => ({ ...prev, [activeTab]: 1 }));
          }}
        />
      );
    }
    if (timeframe === 'weekly') {
      return (
        <input
          type="week"
          className="rp-input"
          value={dateValue}
          onChange={(e) => {
            setDateValue(e.target.value);
            setPages((prev) => ({ ...prev, [activeTab]: 1 }));
          }}
        />
      );
    }
    if (timeframe === 'yearly') {
      return (
        <input
          type="number"
          min="2020"
          max="2035"
          step="1"
          className="rp-input"
          style={{ width: '110px' }}
          value={dateValue}
          placeholder="YYYY"
          onChange={(e) => {
            setDateValue(e.target.value);
            setPages((prev) => ({ ...prev, [activeTab]: 1 }));
          }}
        />
      );
    }
    return (
      <input
        type="month"
        className="rp-input"
        value={dateValue}
        onChange={(e) => {
          setDateValue(e.target.value);
          setPages((prev) => ({ ...prev, [activeTab]: 1 }));
        }}
      />
    );
  };

  const reportKpiCards = {
    payments: [
      { label: 'Total Collections', value: formatCurrency(paymentsStats.totalCollections), desc: 'Verified page receipts', iconClass: 'active-homeowners', icon: 'payments' },
      { label: 'Cash Payments (OTC)', value: formatCurrency(paymentsStats.totalCash), desc: 'Over-the-counter settlements', iconClass: 'cash-payments', icon: 'cash' },
      { label: 'Online / GCash (PayMongo)', value: formatCurrency(paymentsStats.totalOnline), desc: 'Digital gateway transactions', iconClass: 'gcash-payments', icon: 'gcash' },
      { label: 'Total Transactions', value: paymentsStats.totalTransactions, desc: 'Recorded payment entries', iconClass: 'total-payments', icon: 'bills' }
    ],
    billing: [
      { label: 'Total Billed Receivables', value: formatCurrency(billingGrandTotals.total), desc: 'Assessed billings & dues', iconClass: 'total-payments', icon: 'payments' },
      { label: 'Base Assessments', value: formatCurrency(billingGrandTotals.base), desc: 'Standard dues before penalty', iconClass: 'active-homeowners', icon: 'dues' },
      { label: 'Accumulated Penalties', value: formatCurrency(billingGrandTotals.penalty), desc: 'Overdue charge surcharges', iconClass: 'violations', icon: 'violations' },
      { label: 'Total Invoices', value: filteredData.billing.length, desc: 'Issued bill statements', iconClass: 'pending-review', icon: 'bills' }
    ],
    violations: [
      { label: 'Total Assessed Fines', value: formatCurrency(violationsFinesTotal), desc: 'Recorded violation citations', iconClass: 'violations', icon: 'violations' },
      { label: 'Active Incidents', value: filteredData.violations.filter(v => ['unpaid', 'pending', 'overdue'].includes(String(v.status || '').toLowerCase())).length, desc: 'Pending compliance / settlement', iconClass: 'pending', icon: 'pending' },
      { label: 'Resolved Citations', value: filteredData.violations.filter(v => ['paid', 'resolved', 'approved'].includes(String(v.status || '').toLowerCase())).length, desc: 'Settled or dismissed cases', iconClass: 'active-homeowners', icon: 'homeowners' },
      { label: 'Total Citations', value: filteredData.violations.length, desc: 'Recorded ticket entries', iconClass: 'total-payments', icon: 'bills' }
    ],
    residents: [
      { label: 'Total Advance Credit', value: formatCurrency(residentsWalletTotal), desc: 'Homeowner prepaid wallets', iconClass: 'active-homeowners', icon: 'payments' },
      { label: 'Registered Accounts', value: filteredData.residents.length, desc: 'Verified resident profiles', iconClass: 'total-payments', icon: 'residents' },
      { label: 'Owner Occupied', value: filteredData.residents.filter(r => String(r.propertyStatus || '').toLowerCase().includes('homeowner') || String(r.propertyStatus || '').toLowerCase().includes('owner')).length, desc: 'Direct homeowner accounts', iconClass: 'gcash-payments', icon: 'homeowners' },
      { label: 'With Prepaid Balance', value: filteredData.residents.filter(r => (Number(r.advanceCreditBalance) || 0) > 0).length, desc: 'Accounts with active credits', iconClass: 'pending-review', icon: 'amount' }
    ]
  }[activeTab];

  return (
    <div className="adm-reports-container">
      {reportKpiCards && <KpiCards customCards={reportKpiCards} />}
      {/* 2. TAB BUTTONS */}
      <div className="rp-tabs-row">
        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <Button
            active={activeTab === 'payments'}
            variant={activeTab === 'payments' ? 'primary' : 'secondary'}
            count={filteredData.payments.length}
            onClick={() => setActiveTab('payments')}
          >
            Payments Ledger
          </Button>

          <Button
            active={activeTab === 'billing'}
            variant={activeTab === 'billing' ? 'primary' : 'secondary'}
            count={filteredData.billing.length}
            onClick={() => setActiveTab('billing')}
          >
            Billing Audit
          </Button>

          <Button
            active={activeTab === 'violations'}
            variant={activeTab === 'violations' ? 'primary' : 'secondary'}
            count={filteredData.violations.length}
            onClick={() => setActiveTab('violations')}
          >
            Violations Record
          </Button>

          <Button
            active={activeTab === 'residents'}
            variant={activeTab === 'residents' ? 'primary' : 'secondary'}
            count={filteredData.residents.length}
            onClick={() => setActiveTab('residents')}
          >
            Residents Registry &amp; Wallet Audit
          </Button>
        </div>
        <div className="rp-tabs-actions" style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center' }}>
          <Button
            variant="csv"
            onClick={handleExportCSV}
            title="Export Current Tab Data to CSV / Excel"
          >
            Export CSV
          </Button>
        </div>
      </div>

      {/* 2. Top SearchFilter Bar (Standard Sentrina SearchFilter component) */}
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={(val) => {
          setSearchQuery(val);
          setPages((prev) => ({ ...prev, [activeTab]: 1 }));
        }}
        searchPlaceholder={
          activeTab === 'payments'
            ? 'Search payments by receipt, resident name, block, lot, method...'
            : activeTab === 'billing'
            ? 'Search bills by reference, resident, bill type, lot...'
            : activeTab === 'violations'
            ? 'Search violations by ticket ID, violator name, offense...'
            : 'Search residents by name, block, lot, contact...'
        }
        filters={[
          {
            label: 'Timeframe',
            type: 'select',
            value: timeframe,
            onChange: (val) => handleTimeframeChange(val),
            options: [
              { label: 'Daily', value: 'daily' },
              { label: 'Weekly', value: 'weekly' },
              { label: 'Monthly', value: 'monthly' },
              { label: 'Yearly', value: 'yearly' }
            ]
          },
          ...(timeframe === 'daily' || timeframe === 'monthly'
            ? [
                {
                  label: 'Date',
                  type: timeframe === 'daily' ? 'date' : 'month',
                  value: dateValue,
                  onChange: (val) => {
                    setDateValue(val);
                    setPages((prev) => ({ ...prev, [activeTab]: 1 }));
                  }
                }
              ]
            : []),
          {
            label: 'Status',
            type: 'select',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setPages((prev) => ({ ...prev, [activeTab]: 1 }));
            },
            options: [
              { label: 'All Statuses', value: 'all' },
              { label: 'Paid', value: 'paid' },
              { label: 'Unpaid', value: 'unpaid' },
              { label: 'Overdue', value: 'overdue' },
              { label: 'Pending', value: 'pending' },
              { label: 'Resolved', value: 'resolved' }
            ]
          },
          {
            label: 'Block',
            type: 'select',
            value: blockFilter,
            onChange: (val) => {
              setBlockFilter(val);
              setPages((prev) => ({ ...prev, [activeTab]: 1 }));
            },
            options: [
              { label: 'All Blocks', value: '' },
              ...Array.from({ length: 25 }, (_, i) => ({
                label: `Block ${i + 1}`,
                value: String(i + 1)
              }))
            ]
          }
        ]}
        onClear={() => {
          setSearchQuery('');
          setStatusFilter('all');
          setBlockFilter('');
          handleTimeframeChange('monthly');
        }}
      />

      {/* 3. Tab Navigation (Unified Tabs Design) */}
      {/* 4. Tabbed Data Grids (UNIFIED TABLES DESIGN) */}
      <section className="vt-table-section">
        <div className="vt-table-container">
          {loading ? (
            <DataEmptyState loading loadingLabel="Loading records from database..." />
          ) : error ? (
            <div className="vt-error-state" style={{ padding: '36px 20px', textAlign: 'center' }}>
              <p style={{ color: '#dc2626', fontWeight: 600 }}>{error}</p>
              <button
                type="button"
                className="vt-retry-btn"
                onClick={fetchTableData}
                style={{
                  marginTop: '10px',
                  padding: '6px 16px',
                  background: '#2563eb',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '6px',
                  cursor: 'pointer'
                }}
              >
                Retry
              </button>
            </div>
          ) : paginatedItems.length === 0 ? (
            <table className="vt-table">
              <tbody>
                <tr>
                  <td className="vt-empty-row">
                    <DataEmptyState
                      title="No Records Found"
                      message="There are no ledger entries matching your timeframe and filter criteria."
                    />
                  </td>
                </tr>
              </tbody>
            </table>
          ) : (
            <table className="vt-table">
              {/* TAB 1: PAYMENTS LEDGER */}
              {activeTab === 'payments' && (
                <>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center' }}>Receipt No</th>
                      <th style={{ textAlign: 'center' }}>Name</th>
                      <th style={{ textAlign: 'center' }}>Blk / Lot</th>
                      <th style={{ textAlign: 'center' }}>Method</th>
                      <th style={{ textAlign: 'center' }}>Processed By</th>
                      <th style={{ textAlign: 'center' }}>Amount Paid</th>
                      <th style={{ textAlign: 'center' }}>Date / Time</th>
                      <th style={{ textAlign: 'center' }}>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 700, color: '#0B2239' }}>{p.receiptNo}</td>
                        <td style={{ fontWeight: 600 }}>{p.residentName}</td>
                        <td>{p.unit}</td>
                        <td>
                          <span className="vt-method-badge vt-method-gcash">
                            {p.paymentMethod}
                          </span>
                        </td>
                        <td>{p.processedBy}</td>
                        <td className="vt-amount" style={{ color: '#059669' }}>
                          {formatCurrency(p.amountPaid)}
                        </td>
                        <td>{formatDateTime(p.paymentTimestamp || p.paymentDate)}</td>
                        <td>
                          <button
                            type="button"
                            className="rp-icon-btn"
                            title="Print Official Receipt"
                            onClick={() => handlePrintReceipt(p)}
                          >
                            <svg viewBox="0 0 24 24" width="15" height="15" stroke="currentColor" strokeWidth="2" fill="none">
                              <polyline points="6 9 6 2 18 2 18 9" />
                              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2" />
                              <rect x="6" y="14" width="12" height="8" />
                            </svg>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f8fafc', borderTop: '2px solid #cbd5e1' }}>
                      <td colSpan={5} style={{ textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                        GRAND TOTAL (PAYMENTS):
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: '#059669', fontSize: '14px' }}>
                        {formatCurrency(paymentsGrandTotal)}
                      </td>
                      <td colSpan={2}></td>
                    </tr>
                  </tfoot>
                </>
              )}

              {/* TAB 2: BILLING AUDIT */}
              {activeTab === 'billing' && (
                <>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center' }}>Bill Ref</th>
                      <th style={{ textAlign: 'center' }}>Type</th>
                      <th style={{ textAlign: 'center' }}>Billing Period</th>
                      <th style={{ textAlign: 'center' }}>Name / Unit</th>
                      <th style={{ textAlign: 'center' }}>Base Amount</th>
                      <th style={{ textAlign: 'center' }}>Penalty</th>
                      <th style={{ textAlign: 'center' }}>Total Amount</th>
                      <th style={{ textAlign: 'center' }}>Due Date</th>
                      <th style={{ textAlign: 'center' }}>Days Overdue</th>
                      <th style={{ textAlign: 'center' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((b) => (
                      <tr key={b.id}>
                        <td style={{ fontWeight: 700, color: '#0B2239' }}>{b.billRef}</td>
                        <td>{b.billType}</td>
                        <td>{b.billingPeriod}</td>
                        <td>
                          <strong>{b.residentName}</strong>
                          <span style={{ color: '#64748b', fontSize: '11.5px', marginLeft: '5px' }}>
                            ({b.unit})
                          </span>
                        </td>
                        <td className="vt-amount">{formatCurrency(b.baseAmount)}</td>
                        <td style={{ color: b.penalty > 0 ? '#dc2626' : '#64748b', fontWeight: b.penalty > 0 ? 700 : 400 }}>
                          {formatCurrency(b.penalty)}
                        </td>
                        <td className="vt-amount" style={{ color: '#0B2239' }}>
                          {formatCurrency(b.totalAmount)}
                        </td>
                        <td>{formatDateOnly(b.dueDate)}</td>
                        <td style={{ fontWeight: b.daysOverdue > 0 ? 700 : 400, color: b.daysOverdue > 0 ? '#dc2626' : '#64748b' }}>
                          {b.daysOverdue > 0 ? `${b.daysOverdue} days` : '-'}
                        </td>
                        <td>
                          <span className={getStatusBadgeClass(b.status)}>
                            {b.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f8fafc', borderTop: '2px solid #cbd5e1' }}>
                      <td colSpan={4} style={{ textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                        GRAND TOTAL (ASSESSMENTS):
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800 }}>
                        {formatCurrency(billingGrandTotals.base)}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: '#dc2626' }}>
                        {formatCurrency(billingGrandTotals.penalty)}
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: '#0B2239', fontSize: '14px' }}>
                        {formatCurrency(billingGrandTotals.total)}
                      </td>
                      <td colSpan={3}></td>
                    </tr>
                  </tfoot>
                </>
              )}

              {/* TAB 3: VIOLATIONS RECORD */}
              {activeTab === 'violations' && (
                <>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center' }}>Ticket ID</th>
                      <th style={{ textAlign: 'center' }}>Violator Name</th>
                      <th style={{ textAlign: 'center' }}>Blk / Lot</th>
                      <th style={{ textAlign: 'center' }}>Offense</th>
                      <th style={{ textAlign: 'center' }}>Fine Amount</th>
                      <th style={{ textAlign: 'center' }}>Date Issued</th>
                      <th style={{ textAlign: 'center' }}>Remarks</th>
                      <th style={{ textAlign: 'center' }}>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((v) => (
                      <tr key={v.id}>
                        <td style={{ fontWeight: 700, color: '#0B2239' }}>{v.ticketId}</td>
                        <td style={{ fontWeight: 600 }}>{v.violatorName}</td>
                        <td>{v.unit}</td>
                        <td>
                          <span style={{ fontWeight: 600, color: '#dc2626' }}>{v.offense}</span>
                        </td>
                        <td className="vt-amount" style={{ color: '#dc2626' }}>
                          {formatCurrency(v.fineAmount)}
                        </td>
                        <td>{formatDateOnly(v.dateIssued)}</td>
                        <td style={{ maxWidth: '260px', overflow: 'hidden', textOverflow: 'ellipsis' }} title={v.remarks}>
                          {v.remarks}
                        </td>
                        <td>
                          <span className={getStatusBadgeClass(v.status)}>
                            {v.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f8fafc', borderTop: '2px solid #cbd5e1' }}>
                      <td colSpan={4} style={{ textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                        TOTAL FINES RECORDED:
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: '#dc2626', fontSize: '14px' }}>
                        {formatCurrency(violationsFinesTotal)}
                      </td>
                      <td colSpan={3}></td>
                    </tr>
                  </tfoot>
                </>
              )}

              {/* TAB 4: RESIDENTS REGISTRY & WALLET AUDIT */}
              {activeTab === 'residents' && (
                <>
                  <thead>
                    <tr>
                      <th style={{ textAlign: 'center' }}>ID</th>
                      <th style={{ textAlign: 'center' }}>Name</th>
                      <th style={{ textAlign: 'center' }}>Blk / Lot</th>
                      <th style={{ textAlign: 'center' }}>Property Status</th>
                      <th style={{ textAlign: 'center' }}>Contact</th>
                      <th style={{ textAlign: 'center' }}>Move-in Date</th>
                      <th style={{ textAlign: 'center' }}>Advance Credit Balance</th>
                      <th style={{ textAlign: 'center' }}>Account Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((r) => (
                      <tr key={r.id}>
                        <td style={{ fontWeight: 700, color: '#0B2239' }}>{r.residentCode}</td>
                        <td style={{ fontWeight: 700 }}>{r.name}</td>
                        <td>{r.unit}</td>
                        <td>{r.propertyStatus}</td>
                        <td>{r.contact}</td>
                        <td>{formatDateOnly(r.moveInDate)}</td>
                        <td className="vt-amount" style={{ color: r.advanceCreditBalance > 0 ? '#059669' : '#64748b' }}>
                          {formatCurrency(r.advanceCreditBalance)}
                        </td>
                        <td>
                          <span className={getStatusBadgeClass(r.status)}>
                            {r.status}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr style={{ background: '#f8fafc', borderTop: '2px solid #cbd5e1' }}>
                      <td colSpan={6} style={{ textAlign: 'right', fontWeight: 800, color: '#0f172a' }}>
                        TOTAL ADVANCE BALANCES IN CUSTODY:
                      </td>
                      <td style={{ textAlign: 'center', fontWeight: 800, color: '#059669', fontSize: '14px' }}>
                        {formatCurrency(residentsWalletTotal)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </>
              )}
            </table>
          )}
        </div>

        {/* 5. Unified Integrated Pagination */}
        {!loading && total > 0 && (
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
                  setPageForActiveTab(1);
                }}
              >
                <option value={12}>12 / page</option>
                <option value={25}>25 / page</option>
                <option value={50}>50 / page</option>
              </select>

              <button
                type="button"
                className="vt-pagination-btn"
                onClick={() => setPageForActiveTab(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              <div className="vt-pagination-pages">
                {getPageNumbers(currentPage, totalPages).map((p, idx) =>
                  p === '...' ? (
                    <span key={`ell-${idx}`} className="vt-pagination-ellipsis">...</span>
                  ) : (
                    <button
                      key={p}
                      type="button"
                      className={`vt-pagination-page ${currentPage === p ? 'vt-pagination-page-active' : ''}`}
                      onClick={() => setPageForActiveTab(p)}
                    >
                      {p}
                    </button>
                  )
                )}
              </div>

              <button
                type="button"
                className="vt-pagination-btn"
                onClick={() => setPageForActiveTab(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
