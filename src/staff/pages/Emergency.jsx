import React, { useState, useEffect, useCallback, useMemo } from 'react';
import EmergencyAlertTable from '../../components/table/EmergencyAlertTable';
import '../../components/table/Table.css';
import PageHeader from '../../layouts/PageHeader';
import { EmergencyCardGrid } from '../../components/cards/OperationsCards';
import '../../components/cards/OperationsCards.css';
import SearchFilter from '../../components/shared/SearchFilter';
import { NotificationIcon } from '../../assets/Icons';
import { ViewEmergencyModal } from '../../components/modals/UnifiedViewModal';
import { ReviewEmergencyModal } from '../../components/modals/UnifiedReviewModal';
import ConfirmDialog from '../../components/shared/ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';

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
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [filterDate, setFilterDate] = useState('');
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
    const interval = setInterval(() => fetchAlerts(isArchiveMode), 15000);
    return () => clearInterval(interval);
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
            setTotalCount((prev) => Math.max(0, prev - 1));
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
            setTotalCount((prev) => Math.max(0, prev - 1));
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

      const matchDate = !filterDate || (() => {
        const dateToCheck = a.alertedAt || a.createdAt || a.date;
        if (!dateToCheck) return false;
        const d = new Date(dateToCheck);
        if (isNaN(d.getTime())) return false;
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchPriority && matchStatus && matchDate;
    });
  }, [alerts, searchTerm, priorityFilter, statusFilter, filterDate]);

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
      <PageHeader
        icon={<NotificationIcon />}
        title="Emergency Alerts"
        subtitle="Monitor community emergencies and coordinate response with security"
      />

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
          setFilterDate('');
          setCurrentPage(1);
        }}
      />

      {/* View Toggle: Visual Cards vs Table */}
      <div className="acc-view-toggle-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '16px 0 12px 0' }}>
        <div className="acc-view-stats" style={{ fontSize: '13.5px', fontWeight: 600, color: '#64748b' }}>
          Showing <strong>{Math.min(itemsPerPage, totalCount)}</strong> of <strong>{totalCount}</strong> {isArchiveMode ? 'archived emergencies' : 'emergency incidents'}
        </div>
        <div className="acc-view-mode-btns" style={{ display: 'inline-flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0', gap: '4px' }}>
          <button
            type="button"
            className={`acc-view-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              border: 'none',
              background: viewMode === 'grid' ? '#ffffff' : 'transparent',
              color: viewMode === 'grid' ? '#0B2239' : '#64748b',
              fontSize: '12.5px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              boxShadow: viewMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none'
            }}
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
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              border: 'none',
              background: viewMode === 'table' ? '#ffffff' : 'transparent',
              color: viewMode === 'table' ? '#0B2239' : '#64748b',
              fontSize: '12.5px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none'
            }}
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
            <button
              type="button"
              onClick={() => {
                setIsArchiveMode(prev => !prev);
                setCurrentPage(1);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#94a3b8';
                e.currentTarget.style.backgroundColor = '#f8fafc';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.backgroundColor = '#ffffff';
              }}
              title={isArchiveMode ? "Back to active emergency incidents" : "View resolved & archived incidents"}
            >
              <span>{isArchiveMode ? "Back" : "Archive"}</span>
            </button>
          }
        />
      ) : (
        <div className="vw-table-section" style={{ marginTop: '16px' }}>
          <EmergencyAlertTable
            loading={loading}
            alerts={paginatedAlerts}
            formatDateTime={formatDateTime}
            onReview={(alert) => setSelectedAlertForReview(alert)}
            onView={(alert) => setSelectedAlertForView(alert)}
            onDelete={handleDeleteAlert}
            onRestore={handleRestoreAlert}
            isArchiveMode={isArchiveMode}
            statusMap={STATUS_MAP}
            title={isArchiveMode ? "Archived Emergency Incidents" : "Emergency Incidents"}
            recordCount={totalCount}
            actionHeader={
              <button
                type="button"
                onClick={() => {
                  setIsArchiveMode(prev => !prev);
                  setCurrentPage(1);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#94a3b8';
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#cbd5e1';
                  e.currentTarget.style.backgroundColor = '#ffffff';
                }}
                title={isArchiveMode ? "Back to active emergency incidents" : "View resolved & archived incidents"}
              >
                <span>{isArchiveMode ? "Back" : "Archive"}</span>
              </button>
            }
          />
        </div>
      )}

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
                <option value="10">10 / page</option>
                <option value="25">25 / page</option>
                <option value="50">50 / page</option>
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
