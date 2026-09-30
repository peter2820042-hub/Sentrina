import React, { useState, useMemo, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import './AuditLogs.css';
import AuditLogTable from '../../components/table/AuditLogTable';
import ViewAuditLogsModal from '../../components/modals/ViewAuditLogsModal';
import PageHeader from '../../layouts/PageHeader';
import SearchFilter from '../../components/shared/SearchFilter';
import Button from '../../components/buttons/Button';
import { useToast } from '../../contexts/ToastContext';

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

const formatTimestamp = (timestamp) => {
  if (!timestamp) return 'N/A';
  try {
    const date = timestamp.includes(' ') 
      ? parseISO(timestamp.replace(' ', 'T'))
      : parseISO(timestamp);
    return format(date, "MMM dd, yyyy | hh:mm a");
  } catch {
    return timestamp;
  }
};

const formatDateForExport = (timestamp) => {
  if (!timestamp) return 'N/A';
  try {
    const date = timestamp.includes(' ')
      ? parseISO(timestamp.replace(' ', 'T'))
      : parseISO(timestamp);
    return format(date, 'yyyy-MM-dd HH:mm:ss');
  } catch {
    return timestamp;
  }
};

// ============================================================================
// MAIN COMPONENT
// ============================================================================

function AuditLogs() {
  const { showToast } = useToast();
  const [selectedLog, setSelectedLog] = useState(null);
  const [isExportingCSV, setIsExportingCSV] = useState(false);
  const [isExportingPDF, setIsExportingPDF] = useState(false);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModule, setFilterModule] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterDate, setFilterDate] = useState('');

  useEffect(() => {
    const fetchAuditLogs = async () => {
      try {
        setLoading(true);
        const response = await fetch('/api/audit-logs');
        if (!response.ok) throw new Error('Failed to fetch audit logs');
        const data = await response.json();
        
        const mappedLogs = (Array.isArray(data) ? data : []).map(log => ({
          id: log.id,
          user: log.user_name || 'System',
          userRole: log.user_role || 'N/A',
          action: log.action || 'Unknown',
          module: log.module || 'General',
          description: log.description || '',
          status: log.status || 'success',
          timestamp: log.timestamp,
          profileImage: log.profile_image
        }));
        
        setLogs(mappedLogs);
        setError(null);
      } catch (err) {
        setError('Failed to fetch audit logs');
        console.error('Error fetching audit logs:', err);
        showToast('error', 'Failed to load audit logs');
      } finally {
        setLoading(false);
      }
    };

    fetchAuditLogs();
  }, []);

  // Filter options derived from data
  const moduleOptions = useMemo(() => {
    return [...new Set(logs.map(l => l.module).filter(Boolean))].sort();
  }, [logs]);

  const roleOptions = useMemo(() => {
    return [...new Set(logs.map(l => l.userRole).filter(Boolean))].sort();
  }, [logs]);

  const statusOptions = useMemo(() => {
    return [...new Set(logs.map(l => (l.status || '').toLowerCase()).filter(Boolean))].sort();
  }, [logs]);

  // Filtered Logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Module filter
      if (filterModule && log.module?.toLowerCase() !== filterModule.toLowerCase()) {
        return false;
      }

      // Role filter
      if (filterRole && log.userRole?.toLowerCase() !== filterRole.toLowerCase()) {
        return false;
      }

      // Status filter
      if (filterStatus && (log.status || '').toLowerCase() !== filterStatus.toLowerCase()) {
        return false;
      }

      // Date filter (matches YYYY-MM-DD)
      if (filterDate && log.timestamp) {
        const logDateStr = log.timestamp.split('T')[0].split(' ')[0];
        if (logDateStr !== filterDate) return false;
      }

      // Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchesUser = (log.user || '').toLowerCase().includes(q);
        const matchesAction = (log.action || '').toLowerCase().includes(q);
        const matchesModule = (log.module || '').toLowerCase().includes(q);
        const matchesDesc = (log.description || '').toLowerCase().includes(q);
        const matchesRole = (log.userRole || '').toLowerCase().includes(q);
        const matchesStatus = (log.status || '').toLowerCase().includes(q);
        return matchesUser || matchesAction || matchesModule || matchesDesc || matchesRole || matchesStatus;
      }

      return true;
    });
  }, [logs, searchQuery, filterModule, filterRole, filterStatus, filterDate]);

  // KPI Calculations
  const stats = useMemo(() => {
    const total = logs.length;
    const todayStr = new Date().toISOString().split('T')[0];
    const todayLogs = logs.filter(l => l.timestamp && l.timestamp.startsWith(todayStr)).length;
    const securityAlerts = logs.filter(l => {
      const s = (l.status || '').toLowerCase();
      const a = (l.action || '').toLowerCase();
      return s === 'failed' || s === 'error' || a.includes('failed') || a.includes('delete');
    }).length;
    const activeUsers = new Set(logs.map(l => l.user).filter(u => u && u !== 'System')).size;

    return { total, todayLogs, securityAlerts, activeUsers };
  }, [logs]);

  const clearFilters = () => {
    setSearchQuery('');
    setFilterModule('');
    setFilterRole('');
    setFilterStatus('');
    setFilterDate('');
  };

  // Export to CSV
  const exportToCSV = async () => {
    if (filteredLogs.length === 0) {
      showToast('error', 'No audit logs to export');
      return;
    }
    setIsExportingCSV(true);
    
    try {
      const headers = ['ID', 'Timestamp', 'User', 'Role', 'Action', 'Module', 'Status', 'Description'];
      const csvContent = [
        headers.join(','),
        ...filteredLogs.map(log => [
          log.id,
          `"${formatDateForExport(log.timestamp)}"`,
          `"${log.user || ''}"`,
          `"${log.userRole || ''}"`,
          `"${log.action || ''}"`,
          `"${log.module || ''}"`,
          `"${log.status || ''}"`,
          `"${(log.description || '').replace(/"/g, '""')}"`
        ].join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `audit-logs-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      showToast('success', 'Exported CSV successfully!');
    } catch (err) {
      console.error('CSV Export Error:', err);
      showToast('error', 'Failed to export CSV');
    } finally {
      setIsExportingCSV(false);
    }
  };

  // Export to PDF using jsPDF + AutoTable
  const exportToPDF = async () => {
    if (filteredLogs.length === 0) {
      showToast('error', 'No audit logs to export');
      return;
    }
    setIsExportingPDF(true);

    try {
      const doc = new jsPDF({ orientation: 'landscape' });

      // Header Brand
      doc.setFontSize(16);
      doc.setTextColor(11, 34, 57);
      doc.text('Calamba Sentrina Homeowners Association', 14, 18);

      doc.setFontSize(10);
      doc.setTextColor(100, 116, 139);
      doc.text('System Audit & Activity Tracking Ledger', 14, 25);

      doc.setFontSize(9);
      doc.text(`Generated on: ${new Date().toLocaleDateString('en-PH')} ${new Date().toLocaleTimeString('en-PH')}`, 14, 32);

      const tableHeaders = [['Timestamp', 'User', 'Role', 'Action', 'Module', 'Status', 'Description']];
      const tableRows = filteredLogs.map(log => [
        formatTimestamp(log.timestamp),
        log.user || 'System',
        log.userRole || 'N/A',
        log.action || '-',
        log.module || '-',
        (log.status || 'success').toUpperCase(),
        log.description || '-'
      ]);

      doc.autoTable({
        startY: 38,
        head: tableHeaders,
        body: tableRows,
        theme: 'grid',
        headStyles: { fillColor: [11, 34, 57], textColor: 255, fontSize: 8, fontStyle: 'bold' },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        styles: { fontSize: 8, cellPadding: 3 },
        columnStyles: {
          0: { cellWidth: 38 },
          1: { cellWidth: 32 },
          2: { cellWidth: 24 },
          3: { cellWidth: 30 },
          4: { cellWidth: 28 },
          5: { cellWidth: 22 },
          6: { cellWidth: 'auto' }
        }
      });

      doc.save(`audit-logs-${new Date().toISOString().split('T')[0]}.pdf`);
      showToast('success', 'Exported PDF successfully!');
    } catch (err) {
      console.error('PDF Export Error:', err);
      showToast('error', 'Failed to generate PDF');
    } finally {
      setIsExportingPDF(false);
    }
  };

  const viewLogDetails = (log) => {
    setSelectedLog(log);
  };

  const closeModal = () => {
    setSelectedLog(null);
  };

  return (
    <div className="adm-reports-container">
      <PageHeader
        icon={
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          infoNotice={{ label: 'System Audit Notice', text: 'All security and administrative actions are logged immutably for compliance and dispute resolution.' }}>
            <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
            <polyline points="14 2 14 8 20 8" />
            <line x1="16" y1="13" x2="8" y2="13" />
            <line x1="16" y1="17" x2="8" y2="17" />
            <polyline points="10 9 9 9 8 9" />
          </svg>
        }
        title="Audit Logs"
        subtitle="Track, filter, and audit all system activities, modifications, and user access records"
        actions={
          <div className="rep-header-actions" style={{ display: 'flex', gap: '8px' }}>
            <Button variant="csv" onClick={exportToCSV} loading={isExportingCSV} disabled={filteredLogs.length === 0}>
              Export CSV
            </Button>
            <Button variant="pdf" onClick={exportToPDF} loading={isExportingPDF} disabled={filteredLogs.length === 0}>
              Export PDF
            </Button>
          </div>
        }
      />

      {/* KPI Stats Section */}
      <div className="sr-stats-section">
        <div className="sr-stats-grid">
          <div className="sr-stat-card">
            <div className="sr-stat-icon total-payments">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
            </div>
            <div className="sr-stat-content">
              <div className="sr-stat-label">Total System Logs</div>
              <div className="sr-stat-value">{stats.total}</div>
            </div>
          </div>

          <div className="sr-stat-card">
            <div className="sr-stat-icon approved-today">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polyline points="12 6 12 12 16 14" />
              </svg>
            </div>
            <div className="sr-stat-content">
              <div className="sr-stat-label">Activities Today</div>
              <div className="sr-stat-value">{stats.todayLogs}</div>
            </div>
          </div>

          <div className="sr-stat-card">
            <div className="sr-stat-icon pending-review">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
              </svg>
            </div>
            <div className="sr-stat-content">
              <div className="sr-stat-label">Active Users Tracked</div>
              <div className="sr-stat-value">{stats.activeUsers}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search user, action, module, or description..."
        filters={[
          {
            type: 'select',
            label: 'Module',
            value: filterModule,
            onChange: setFilterModule,
            options: moduleOptions
          },
          {
            type: 'select',
            label: 'User Role',
            value: filterRole,
            onChange: setFilterRole,
            options: roleOptions
          },
          {
            type: 'select',
            label: 'Status',
            value: filterStatus,
            onChange: setFilterStatus,
            options: statusOptions.map(s => ({
              label: s.charAt(0).toUpperCase() + s.slice(1),
              value: s
            }))
          },
          {
            type: 'date',
            label: 'Date',
            value: filterDate,
            onChange: setFilterDate
          }
        ]}
        onClear={clearFilters}
      />

      <AuditLogTable
        logs={filteredLogs}
        loading={loading}
        onView={viewLogDetails}
        title="Audit Logs Ledger"
      />

      <ViewAuditLogsModal
        show={!!selectedLog}
        log={selectedLog}
        variant="admin"
        formatTimestamp={formatTimestamp}
        onClose={closeModal}
      />
    </div>
  );
}

export default AuditLogs;
