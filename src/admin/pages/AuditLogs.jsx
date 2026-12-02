import React, { useState, useMemo, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import './AuditLogs.css';
import AuditLogTable from '../../components/table/AuditLogTable';
import ViewAuditLogsModal from '../../components/modals/ViewAuditLogsModal';
import SearchFilter from '../../components/shared/SearchFilter';
import { useAuditLogs } from '../../hooks/useAuditLogs';
import KpiCards from '../../components/dashboard/KpiCards';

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

// ============================================================================
// MAIN COMPONENT
// ============================================================================

function AuditLogs() {
  const [selectedLog, setSelectedLog] = useState(null);
  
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

  const auditKpiCards = useMemo(() => {
    const today = format(new Date(), 'yyyy-MM-dd');
    const isGovernanceAction = (log) => {
      const action = (log.action || '').toUpperCase();
      const description = (log.description || '').toUpperCase();
      return (
        action.includes('WAIVE') ||
        action.includes('APPEAL') ||
        action.includes('PROMISSORY') ||
        action.includes('COMMUNITY_SERVICE') ||
        action.includes('OTC') ||
        action.includes('DELETE') ||
        action.includes('DEACTIVATE') ||
        action.includes('STATUS') ||
        description.includes('WAIVE') ||
        description.includes('APPEAL')
      );
    };
    const eventsToday = filteredLogs.filter((log) => {
      if (!log.timestamp) return false;
      const timestamp = log.timestamp.includes(' ')
        ? log.timestamp.replace(' ', 'T')
        : log.timestamp;
      const date = parseISO(timestamp);
      return !Number.isNaN(date.getTime()) && format(date, 'yyyy-MM-dd') === today;
    }).length;
    const governanceActions = filteredLogs.filter(isGovernanceAction).length;
    const failedActions = filteredLogs.filter(
      (log) => (log.status || '').toLowerCase() === 'failed'
    ).length;
    const valueOrLoading = (value) => loading || error ? '—' : value;

    return [
      {
        label: 'Total Audit Logs',
        value: valueOrLoading(filteredLogs.length),
        desc: 'Records matching current filters',
        iconClass: 'total-payments',
        icon: 'bills'
      },
      {
        label: 'Activity Today',
        value: valueOrLoading(eventsToday),
        desc: 'Audit events recorded today',
        iconClass: 'active-homeowners',
        icon: 'payments'
      },
      {
        label: 'Governance Actions',
        value: valueOrLoading(governanceActions),
        desc: 'High-risk or policy-impacting events',
        iconClass: 'violations',
        icon: 'violations'
      },
      {
        label: 'Failed Actions',
        value: valueOrLoading(failedActions),
        desc: 'Events recorded with failed status',
        iconClass: 'pending-review',
        icon: 'pending'
      }
    ];
  }, [filteredLogs, loading, error]);

  const viewLogDetails = (log) => {
    setSelectedLog(log);
  };

  const closeModal = () => {
    setSelectedLog(null);
  };

  return (
    <div className="adm-reports-container">
      <KpiCards customCards={auditKpiCards} />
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
            placeholder: 'Month/Year',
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
