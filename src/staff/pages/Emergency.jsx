import React, { useState, useEffect, useCallback, useMemo } from 'react';

import '../../components/table/Table.css';
import PageHeader from '../../layouts/PageHeader';
import { EmergencyCardGrid } from '../../components/cards/OperationsCards';
import '../../components/cards/OperationsCards.css';
import SearchFilter from '../../components/shared/SearchFilter';
import { NotificationIcon } from '../../assets/Icons';
import ViewEmergencyModal from '../../components/modals/ViewEmergencyModal';
import ReviewEmergencyModal from '../../components/modals/ReviewEmergencyModal';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import Button from '../../components/buttons/Button';
import { useToast } from '../../contexts/ToastContext';
import { RESIDENTIAL_BLOCKS, getLotsForBlock } from '../../constants/subdivisionLots';

const PRIORITY_OPTIONS = [
  { value: 'critical', label: 'Critical', badgeClass: 'vt-status-rejected' },
  { value: 'high', label: 'High', badgeClass: 'vt-status-unpaid' },
  { value: 'medium', label: 'Medium', badgeClass: 'vt-status-pending' },
  { value: 'low', label: 'Low', badgeClass: 'vt-status-paid' },
];

const STATUS_MAP = {
  active: { label: 'Active', badgeClass: 'vt-status-rejected' },
  pending: { label: 'Pending', badgeClass: 'vt-status-pending' },
  acknowledged: { label: 'Acknowledged', badgeClass: 'vt-status-unpaid' },
  resolved: { label: 'Resolved', badgeClass: 'vt-status-paid' },
};

function Emergency({ user }) {
  const { showToast } = useToast();
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(20);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
  const [filterBlock, setFilterBlock] = useState('');
  const [filterLot, setFilterLot] = useState('');
  const [isArchiveMode, setIsArchiveMode] = useState(false);
  const [viewMode, setViewMode] = useState('grid');

  // Modals state
  const [selectedAlertForView, setSelectedAlertForView] = useState(null);
  const [selectedAlertForReview, setSelectedAlertForReview] = useState(null);
  const [confirmModalConfig, setConfirmModalConfig] = useState({
    show: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    cancelText: 'Cancel',
    confirmVariant: 'danger',
    onConfirm: () => {},
  });

  const getAuthHeaders = () => {
    const token = sessionStorage.getItem('jwt_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { 'Authorization': `Bearer ${token}` } : {})
    };
  };

  const fetchAlerts = useCallback(async (archiveMode = isArchiveMode) => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', '1');
      params.set('limit', '500');
      if (archiveMode) {
        params.set('isArchived', 'true');
        params.set('is_archived', 'true');
      }

      const res = await fetch(`/api/emergencies?${params.toString()}`, {
        headers: getAuthHeaders(),
      });
      if (res.ok) {
        const data = await res.json();
        const alertsArray = Array.isArray(data?.data) ? data.data : [];
        setAlerts(alertsArray);
      }
    } catch (err) {
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  }, [isArchiveMode]);

  useEffect(() => {
    fetchAlerts(isArchiveMode);
    const handleUpdate = () => fetchAlerts(isArchiveMode);
    window.addEventListener('dashboard_update', handleUpdate);
    const interval = setInterval(() => fetchAlerts(isArchiveMode), 30000);
    return () => {
      window.removeEventListener('dashboard_update', handleUpdate);
      clearInterval(interval);
    };
  }, [fetchAlerts, isArchiveMode]);

  const handleAcknowledge = async (id) => {
    try {
      const res = await fetch(`/api/emergencies/${id}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: 'acknowledged' }),
      });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) =>
            a.id === id ? { ...a, status: 'acknowledged', acknowledgedAt: new Date().toISOString() } : a
          )
        );
        showToast('success', 'Incident acknowledged successfully');
      } else {
        showToast('error', 'Failed to acknowledge alert');
      }
    } catch (err) {
      console.error('Error acknowledging alert:', err);
      showToast('error', 'Failed to acknowledge alert');
    }
  };

  const handleResolve = async (id) => {
    try {
      const res = await fetch(`/api/emergencies/${id}/status`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status: 'resolved' }),
      });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) =>
            a.id === id ? { ...a, status: 'resolved', resolvedAt: new Date().toISOString() } : a
          )
        );
        showToast('success', 'Incident resolved successfully');
      } else {
        showToast('error', 'Failed to resolve alert');
      }
    } catch (err) {
      console.error('Error resolving alert:', err);
      showToast('error', 'Failed to resolve alert');
    }
  };

  const handleDeleteAlert = async (alert) => {
    setConfirmModalConfig({
      show: true,
      title: 'Remove Incident',
      message: 'Are you sure you want to remove this incident? It will be moved to the Archive.',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      confirmVariant: 'danger',
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/emergencies/${alert.id}`, {
            method: 'DELETE',
            headers: getAuthHeaders(),
          });
          if (res.ok) {
            setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
            showToast('deleted', 'Incident removed successfully', { title: 'Removed' });
          } else {
            const errData = await res.json().catch(() => ({}));
            showToast('error', errData.error || 'Failed to remove incident');
          }
        } catch (err) {
          console.error('Error removing incident:', err);
          showToast('error', 'Failed to remove incident');
        } finally {
          setConfirmModalConfig((prev) => ({ ...prev, show: false }));
        }
      }
    });
  };

  const handleRestoreAlert = async (alert) => {
    setConfirmModalConfig({
      show: true,
      title: 'Restore Incident',
      message: 'Are you sure you want to restore this incident to the active list?',
      confirmText: 'Confirm',
      cancelText: 'Cancel',
      confirmVariant: 'success',
      onConfirm: async () => {
        try {
          const res = await fetch(`/api/emergencies/${alert.id}/restore`, {
            method: 'PUT',
            headers: getAuthHeaders(),
          });
          if (res.ok) {
            setAlerts((prev) => prev.filter((a) => a.id !== alert.id));
            showToast('success', 'Incident restored successfully');
          } else {
            const errData = await res.json().catch(() => ({}));
            showToast('error', errData.error || 'Failed to restore incident');
          }
        } catch (err) {
          console.error('Error restoring incident:', err);
          showToast('error', 'Failed to restore incident');
        } finally {
          setConfirmModalConfig((prev) => ({ ...prev, show: false }));
        }
      }
    });
  };

  // Operational KPI metrics
  const emergencyMetrics = useMemo(() => {
    const criticalCount = alerts.filter(a => (a.priority || '').toLowerCase() === 'critical' && (a.status || '').toLowerCase() !== 'resolved').length;
    const pendingCount = alerts.filter(a => ['pending', 'active'].includes((a.status || '').toLowerCase())).length;
    const acknowledgedCount = alerts.filter(a => (a.status || '').toLowerCase() === 'acknowledged').length;
    const resolvedCount = alerts.filter(a => (a.status || '').toLowerCase() === 'resolved').length;

    return {
      criticalCount,
      pendingCount,
      acknowledgedCount,
      resolvedCount
    };
  }, [alerts]);

  const lotsForSelectedFilterBlock = useMemo(() => {
    if (!filterBlock) return [];
    return getLotsForBlock(filterBlock);
  }, [filterBlock]);

  // Filtered Alerts
  const filteredAlerts = useMemo(() => {
    return alerts.filter((a) => {
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        (a.title && a.title.toLowerCase().includes(q)) ||
        (a.description && a.description.toLowerCase().includes(q)) ||
        (a.location && a.location.toLowerCase().includes(q)) ||
        (a.alertedBy && a.alertedBy.toLowerCase().includes(q)) ||
        (a.contactNumber && a.contactNumber.toLowerCase().includes(q));

      const matchPriority =
        !priorityFilter || (a.priority && a.priority.toLowerCase() === priorityFilter.toLowerCase());

      const rawStatus = (a.status || 'pending').toLowerCase();
      const matchStatus =
        !statusFilter || rawStatus === statusFilter.toLowerCase();

      const matchBlock = !filterBlock || String(a.block) === String(filterBlock);
      const matchLot = !filterLot || String(a.lotNumber) === String(filterLot);

      const matchDate = !filterDate || (() => {
        const dateToCheck = a.alertedAt || a.createdAt || a.date;
        if (!dateToCheck) return false;
        const d = new Date(dateToCheck);
        if (isNaN(d.getTime())) return false;
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchPriority && matchStatus && matchBlock && matchLot && matchDate;
    });
  }, [alerts, searchTerm, priorityFilter, statusFilter, filterBlock, filterLot, filterDate]);

  // Pagination Logic
  const totalCount = filteredAlerts.length;
  const totalPages = Math.ceil(totalCount / itemsPerPage) || 1;
  const startEntry = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalCount);
  const paginatedAlerts = filteredAlerts.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const formatDateTime = (dateStr) => {
    if (!dateStr) return '-';
    try {
      const d = new Date(dateStr);
      return (
        d.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) +
        ' ' +
        d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })
      );
    } catch {
      return dateStr;
    }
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
    if (currentPage < totalPages - 1 && !pages.includes(totalPages)) pages.push(totalPages);
    return pages;
  };

  return (
    <div className="adm-reports-container">
      {/* Module 4: Operational Emergency KPI Banner */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '12px',
        marginBottom: '16px'
      }}>
        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#dc2626', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Active Critical Alerts</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: emergencyMetrics.criticalCount > 0 ? '#dc2626' : '#1e293b', marginTop: '4px' }}>
            {emergencyMetrics.criticalCount}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Requires immediate patrol dispatch</span>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#d97706', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Pending Response</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: emergencyMetrics.pendingCount > 0 ? '#d97706' : '#1e293b', marginTop: '4px' }}>
            {emergencyMetrics.pendingCount}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Awaiting patrol acknowledgment</span>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#2563eb', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Under Response</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: '#2563eb', marginTop: '4px' }}>
            {emergencyMetrics.acknowledgedCount}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Responders deployed on site</span>
        </div>

        <div style={{ backgroundColor: '#fff', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '12px 16px', display: 'flex', flexDirection: 'column' }}>
          <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#059669', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Incidents Resolved</span>
          <span style={{ fontSize: '1.45rem', fontWeight: 800, color: '#059669', marginTop: '4px' }}>
            {emergencyMetrics.resolvedCount}
          </span>
          <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '2px' }}>Cleared &amp; verified incidents</span>
        </div>
      </div>

      {/* Search and Filters */}
      <SearchFilter
        searchQuery={searchTerm}
        onSearchChange={(val) => {
          setSearchTerm(val);
          setCurrentPage(1);
        }}
        searchPlaceholder="Search incident, location, resident, contact..."
        filters={[
          {
            type: 'select',
            label: 'Priority',
            value: priorityFilter,
            onChange: (val) => {
              setPriorityFilter(val);
              setCurrentPage(1);
            },
            options: [
              { label: 'All Priorities', value: '' },
              { label: 'Critical', value: 'critical' },
              { label: 'High', value: 'high' },
              { label: 'Medium', value: 'medium' },
              { label: 'Low', value: 'low' },
            ]
          },
          {
            type: 'select',
            label: 'Status',
            value: statusFilter,
            onChange: (val) => {
              setStatusFilter(val);
              setCurrentPage(1);
            },
            options: [
              { label: 'All Statuses', value: '' },
              { label: 'Active', value: 'active' },
              { label: 'Pending', value: 'pending' },
              { label: 'Acknowledged', value: 'acknowledged' },
              { label: 'Resolved', value: 'resolved' },
            ]
          },
          {
            type: 'select',
            label: 'Block',
            value: filterBlock,
            onChange: (val) => {
              setFilterBlock(val);
              setFilterLot('');
              setCurrentPage(1);
            },
            options: [
              { label: 'All Blocks', value: '' },
              ...RESIDENTIAL_BLOCKS.map(b => ({ label: `Block ${b.block}`, value: b.block }))
            ]
          },
          {
            type: 'select',
            label: 'Lot',
            value: filterLot,
            disabled: !filterBlock,
            onChange: (val) => {
              setFilterLot(val);
              setCurrentPage(1);
            },
            options: [
              { label: 'All Lots', value: '' },
              ...lotsForSelectedFilterBlock.map(lot => ({ label: `Lot ${lot}`, value: String(lot) }))
            ]
          },
          {
            label: 'Month & Year',
            type: 'month',
            value: filterDate,
            onChange: (val) => {
              setFilterDate(val);
              setCurrentPage(1);
            }
          }
        ]}
        onClear={() => {
          setSearchTerm('');
          setPriorityFilter('');
          setStatusFilter('');
          setFilterBlock('');
          setFilterLot('');
          setFilterDate('');
          setCurrentPage(1);
        }}
      />

      <EmergencyCardGrid
        alerts={paginatedAlerts}
        loading={loading}
        formatDateTime={formatDateTime}
        onReview={(alert) => setSelectedAlertForReview(alert)}
        onView={(alert) => setSelectedAlertForView(alert)}
        onDelete={handleDeleteAlert}
        onRestore={handleRestoreAlert}
        showRestore={isArchiveMode}
        headerRight={
          <Button
            size="sm"
            active={isArchiveMode}
            variant={isArchiveMode ? 'primary' : 'secondary'}
            onClick={() => {
              setIsArchiveMode((prev) => !prev);
              setCurrentPage(1);
            }}
          >
            {isArchiveMode ? 'Back' : 'Archive'}
          </Button>
        }
      />

      {/* View Emergency Details Modal */}
      {selectedAlertForView && (
        <ViewEmergencyModal
          show={!!selectedAlertForView}
          alert={selectedAlertForView}
          onClose={() => setSelectedAlertForView(null)}
        />
      )}

      {/* Review Emergency Modal with Acknowledge and Resolve Inside */}
      {selectedAlertForReview && (
        <ReviewEmergencyModal
          show={!!selectedAlertForReview}
          alert={selectedAlertForReview}
          onClose={() => setSelectedAlertForReview(null)}
          onAcknowledge={handleAcknowledge}
          onResolve={handleResolve}
        />
      )}

      {/* Confirmation Dialog for Remove / Restore */}
      <ConfirmDialog
        show={confirmModalConfig.show}
        title={confirmModalConfig.title}
        message={confirmModalConfig.message}
        confirmText={confirmModalConfig.confirmText}
        cancelText={confirmModalConfig.cancelText}
        confirmVariant={confirmModalConfig.confirmVariant}
        onConfirm={confirmModalConfig.onConfirm}
        onCancel={() => setConfirmModalConfig((prev) => ({ ...prev, show: false }))}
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
                <option value="20">20 / page</option>
                <option value="40">40 / page</option>
                <option value="60">60 / page</option>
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
      </div>
  );
}

export default Emergency;
