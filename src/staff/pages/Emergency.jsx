import React, { useState, useEffect, useCallback } from 'react';
import EmergencyAlertTable from '../../components/table/EmergencyAlertTable';
import '../../components/table/Table.css';
import '../../components/shared/ViolationsWrapper.css';
import PageHeader from '../../layouts/PageHeader';
import { ViolationsIcon, NotificationIcon } from '../../assets/Icons';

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
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', '1');
      params.set('limit', '100');
      if (priorityFilter) params.set('priority', priorityFilter);
      if (searchTerm.trim()) params.set('q', searchTerm.trim());

      const res = await fetch(`/api/emergencies?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const alertsArray = Array.isArray(data?.data) ? data.data : [];
        setAlerts(alertsArray);
        setTotalPages(data?.pagination?.totalPages || 1);
        setTotalCount(data?.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAlerts();
    const interval = setInterval(fetchAlerts, 15000);
    return () => clearInterval(interval);
  }, [priorityFilter, searchTerm]);

  const handleAcknowledge = async (id) => {
    try {
      const res = await fetch(`/api/emergencies/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'acknowledged' }),
      });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) =>
            a.id === id ? { ...a, status: 'acknowledged', acknowledgedAt: new Date().toISOString() } : a
          )
        );
      }
    } catch (err) {
      console.error('Error acknowledging alert:', err);
    }
  };

  const handleResolve = async (id) => {
    try {
      const res = await fetch(`/api/emergencies/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'resolved' }),
      });
      if (res.ok) {
        setAlerts((prev) =>
          prev.map((a) =>
            a.id === id ? { ...a, status: 'resolved', resolvedAt: new Date().toISOString() } : a
          )
        );
      }
    } catch (err) {
      console.error('Error resolving alert:', err);
    }
  };

  // Active emergencies: reports that are newly alerted/pending
  const activeAlerts = alerts.filter((a) => a.status === 'active' || a.status === 'pending');
  // Resolved & Acknowledged incidents: reports that are acknowledged by security or fully resolved
  const handledAlerts = alerts.filter((a) => a.status === 'acknowledged' || a.status === 'resolved');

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

  const startEntry = totalCount === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const endEntry = Math.min(currentPage * itemsPerPage, totalCount);

  return (
    <div className="vw-premium-container">
      <PageHeader
        icon={<ViolationsIcon />}
        title="Emergency Alerts"
        subtitle="Monitor community emergencies and coordinate response with security"
      />

      {activeAlerts.length > 0 && (
        <div className="ga-active-banner">
          <NotificationIcon width={22} height={22} />
          <span>
            <strong>{activeAlerts.length} Active Emergency Alert{activeAlerts.length > 1 ? 's' : ''}</strong> — Response required.
          </span>
        </div>
      )}

      <div className="vw-table-section" style={{ marginTop: '24px' }}>
        {loading ? (
          <EmergencyAlertTable
            loading={true}
            formatDateTime={formatDateTime}
            title={statusFilter === 'handled' ? 'Resolved & Acknowledged Incidents' : 'Emergency Alerts'}
          />
        ) : (
          <EmergencyAlertTable
            type={statusFilter === 'handled' ? 'resolved' : 'active'}
            alerts={statusFilter === 'handled' ? (alerts.filter(a => a.status === 'acknowledged' || a.status === 'resolved')) : (alerts.filter(a => a.status !== 'resolved'))}
            formatDateTime={formatDateTime}
            onAcknowledge={handleAcknowledge}
            onResolve={handleResolve}
            statusMap={STATUS_MAP}
            title={statusFilter === 'handled' ? 'Resolved & Acknowledged Incidents' : 'Emergency Alerts'}
            recordCount={statusFilter === 'handled' ? (alerts.filter(a => a.status === 'acknowledged' || a.status === 'resolved').length) : (alerts.filter(a => a.status !== 'resolved').length)}
            actionHeader={
              statusFilter === 'handled' ? (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('');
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
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="19" y1="12" x2="5" y2="12"></line>
                    <polyline points="12 19 5 12 12 5"></polyline>
                  </svg>
                  <span>Back</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('handled');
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
                >
                  <span>Resolved & Acknowledged</span>
                </button>
              )
            }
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
    </div>
  );
}

export default Emergency;
