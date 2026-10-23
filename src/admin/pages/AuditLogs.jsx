import React, { useState, useMemo, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import './AuditLogs.css';
import AuditLogTable from '../../components/table/AuditLogTable';
import ViewAuditLogsModal from '../../components/modals/ViewAuditLogsModal';
import PageHeader from '../../layouts/PageHeader';
import Button from '../../components/buttons/Button';
import SearchFilter from '../../components/shared/SearchFilter';
import { useToast } from '../../contexts/ToastContext';
import { useAuditLogs } from '../../hooks/useAuditLogs';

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
  
  const {
    logs,
    loading,
    error,
    fetchAuditLogs
  } = useAuditLogs();

  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [filterModule, setFilterModule] = useState('');
  const [filterRole, setFilterRole] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterGovernanceTier, setFilterGovernanceTier] = useState('all'); // 'all' | 'governance' | 'operational'
  const [filterDate, setFilterDate] = useState('');

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  useEffect(() => {
    fetchAuditLogs();
  }, [fetchAuditLogs]);

  // Reset to page 1 upon filter alteration
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterModule, filterRole, filterStatus, filterGovernanceTier, filterDate]);

  // Comprehensive Client-side Filtering
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Search matching across actor name, action, and description
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesUser = (log.user || '').toLowerCase().includes(query);
        const matchesAction = (log.action || '').toLowerCase().includes(query);
        const matchesDesc = (log.description || '').toLowerCase().includes(query);
        if (!matchesUser && !matchesAction && !matchesDesc) return false;
      }

      // Module Filter
      if (filterModule && (log.module || '').toLowerCase() !== filterModule.toLowerCase()) {
        return false;
      }

      // Role Filter
      if (filterRole && (log.userRole || '').toLowerCase() !== filterRole.toLowerCase()) {
        return false;
      }

      // Status Filter
      if (filterStatus && (log.status || '').toLowerCase() !== filterStatus.toLowerCase()) {
        return false;
      }

      // Governance Tier Filter (High-Risk Governance vs Routine Operational)
      if (filterGovernanceTier === 'governance') {
        const actionStr = (log.action || '').toUpperCase();
        const descStr = (log.description || '').toUpperCase();
        const isGovernanceAction = 
          actionStr.includes('WAIVE') || 
          actionStr.includes('APPEAL') || 
          actionStr.includes('PROMISSORY') || 
          actionStr.includes('COMMUNITY_SERVICE') || 
          actionStr.includes('OTC') || 
          actionStr.includes('DELETE') || 
          actionStr.includes('DEACTIVATE') || 
          actionStr.includes('STATUS') ||
          descStr.includes('WAIVE') ||
          descStr.includes('APPEAL');
        if (!isGovernanceAction) return false;
      } else if (filterGovernanceTier === 'operational') {
        const actionStr = (log.action || '').toUpperCase();
        const isGovernanceAction = 
          actionStr.includes('WAIVE') || 
          actionStr.includes('APPEAL') || 
          actionStr.includes('PROMISSORY') || 
          actionStr.includes('COMMUNITY_SERVICE') || 
          actionStr.includes('OTC') || 
          actionStr.includes('DELETE') || 
          actionStr.includes('DEACTIVATE');
        if (isGovernanceAction) return false;
      }

      // Date / Month Filter (YYYY-MM or YYYY-MM-DD)
      if (filterDate && log.timestamp) {
        if (!log.timestamp.startsWith(filterDate)) {
          return false;
        }
      }

      return true;
    });
  }, [logs, searchQuery, filterModule, filterRole, filterStatus, filterGovernanceTier, filterDate]);

  const clearFilters = () => {
    setSearchQuery('');
    setFilterModule('');
    setFilterRole('');
    setFilterStatus('');
    setFilterGovernanceTier('all');
    setFilterDate('');
    setCurrentPage(1);
  };

  const totalFiltered = filteredLogs.length;
  const totalPages = Math.ceil(totalFiltered / rowsPerPage) || 1;
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * rowsPerPage;
    return filteredLogs.slice(start, start + rowsPerPage);
  }, [filteredLogs, currentPage, rowsPerPage]);

  // ============================================================================
  // RFC-COMPLIANT CSV EXPORT WITH PROPER QUOTE-ESCAPING
  // ============================================================================
  const exportToCSV = async () => {
    if (filteredLogs.length === 0) {
      showToast('error', 'No audit logs available for export');
      return;
    }
    setIsExportingCSV(true);
    
    try {
      const headers = ['Audit ID', 'Timestamp', 'User / Actor', 'Role', 'Action', 'Module', 'Status', 'Description'];
      const csvRows = [
        headers.join(','),
        ...filteredLogs.map(log => [
          log.id,
          `"${formatDateForExport(log.timestamp)}"`,
          `"${(log.user || 'System').replace(/"/g, '""')}"`,
          `"${(log.userRole || 'N/A').toUpperCase()}"`,
          `"${(log.action || '').replace(/"/g, '""')}"`,
          `"${(log.module || '').replace(/"/g, '""')}"`,
          `"${(log.status || 'success').toUpperCase()}"`,
          `"${(log.description || '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`
        ].join(','))
      ];

      const csvContent = csvRows.join('\r\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `sentrina-audit-ledger-${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('success', 'Audit ledger exported to CSV successfully!');
    } catch (err) {
      console.error('CSV Export Error:', err);
      showToast('error', 'Failed to export CSV file');
    } finally {
      setIsExportingCSV(false);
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
      {/* Unified Search and Filter Bar */}
      <SearchFilter
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search audit logs by actor, action verb, or description..."
        filters={[
          {
            label: 'Audit Tier',
            type: 'select',
            value: filterGovernanceTier,
            onChange: setFilterGovernanceTier,
            options: [
              { label: 'All Audit Records', value: 'all' },
              { label: 'High-Risk Governance Actions', value: 'governance' },
              { label: 'Routine Operational Events', value: 'operational' }
            ]
          },
          {
            label: 'Module',
            type: 'select',
            value: filterModule,
            onChange: setFilterModule,
            options: [
              { label: 'All Modules', value: '' },
              { label: 'Payments', value: 'Payments' },
              { label: 'Billing', value: 'Billing' },
              { label: 'Violations', value: 'Violations' },
              { label: 'Accounts', value: 'Accounts' },
              { label: 'Emergency', value: 'Emergency' },
              { label: 'System', value: 'System' }
            ]
          },
          {
            label: 'Actor Role',
            type: 'select',
            value: filterRole,
            onChange: setFilterRole,
            options: [
              { label: 'All Roles', value: '' },
              { label: 'Admin', value: 'admin' },
              { label: 'Staff', value: 'staff' },
              { label: 'Homeowner', value: 'homeowner' },
              { label: 'System Automated', value: 'system' }
            ]
          },
          {
            label: 'Status',
            type: 'select',
            value: filterStatus,
            onChange: setFilterStatus,
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Success', value: 'success' },
              { label: 'Failed', value: 'failed' },
              { label: 'Pending', value: 'pending' }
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

      {/* Unified Data Table with Desktop Grid and Mobile Cards */}
      <AuditLogTable
        logs={paginatedLogs}
        loading={loading}
        error={error}
        onView={viewLogDetails}
        title="Audit Logs Ledger"
        headerRight={
          <Button
            variant="secondary"
            size="sm"
            onClick={exportToCSV}
            disabled={isExportingCSV || filteredLogs.length === 0}
          >
            {isExportingCSV ? 'Exporting...' : 'Export CSV'}
          </Button>
        }
        currentPage={currentPage}
        totalPages={totalPages}
        rowsPerPage={rowsPerPage}
        totalItems={totalFiltered}
        onPageChange={setCurrentPage}
        onRowsPerPageChange={(newLimit) => {
          setRowsPerPage(newLimit);
          setCurrentPage(1);
        }}
      />

      {/* Unified Modal Preview */}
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
