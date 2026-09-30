import React, { useState, useEffect } from 'react';
import SearchFilter from '../../components/shared/SearchFilter';
import LogIncidentModal from '../../components/modals/LogIncidentModal';
import '../../components/modals/CreateViolationModal.css';
import Button from '../../components/buttons/Button';
import './IncidentLogging.css';
import PageHeader from '../../layouts/PageHeader';
import { IncidentIcon } from '../components/GuardIcons';
import GuardIncidentTable from '../../components/table/GuardIncidentTable';
import { useToast } from '../../contexts/ToastContext';

const INCIDENT_TYPES = ['theft', 'vandalism', 'disturbance', 'accident', 'other'];
const SEVERITY_OPTIONS = ['low', 'medium', 'high', 'critical'];

function IncidentLogging({ user }) {
  const { showToast } = useToast();
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [showForm, setShowForm] = useState(false);
  const [search, setSearch] = useState('');
  const [severityFilter, setSeverityFilter] = useState('');
  
  const [homeowners, setHomeowners] = useState([]);
  const [uniqueBlocks, setUniqueBlocks] = useState([]);
    
  useEffect(() => {
    const fetchHomeowners = async () => {
      try {
        const res = await fetch('/api/homeowners');
        if (res.ok) {
          const data = await res.json();
          setHomeowners(data);
          const blocks = [...new Set(data.map(h => h.block).filter(Boolean))].sort((a, b) => a - b);
          setUniqueBlocks(blocks);
        }
      } catch (err) {
        console.error('Error fetching homeowners:', err);
      }
    };
    fetchHomeowners();
  }, []);

  const [formData, setFormData] = useState({
    title: '',
    type: '',
    severity: 'low',
    location: '',
    description: '',
    reportedBy: user?.username || 'Guard',
  });

  const fetchIncidents = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', currentPage);
      params.set('limit', itemsPerPage);
      if (severityFilter) params.set('priority', severityFilter);
      if (search.trim()) params.set('q', search.trim());

      const res = await fetch(`/api/emergencies?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const incidentsArray = Array.isArray(data?.data) ? data.data : [];
        setIncidents(incidentsArray);
        setTotalPages(data?.pagination?.totalPages || 1);
        setTotalCount(data?.pagination?.total || 0);
      }
    } catch (err) {
      console.error('Error fetching incidents:', err);
      showToast('error', 'Failed to fetch incident log from database');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchIncidents();
  }, [currentPage, itemsPerPage, severityFilter, search]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    try {
      const res = await fetch('/api/emergencies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title,
          description: formData.description || 'N/A',
          priority: formData.severity || 'low',
          location: formData.location || 'N/A',
          alertedBy: user?.username || 'Guard',
          userType: 'guard',
        }),
      });

      if (res.ok) {
        showToast('success', 'Incident logged to database!');
        setShowForm(false);
        setFormData({
          title: '',
          type: '',
          severity: 'low',
          location: '',
          description: '',
          reportedBy: user?.username || 'Guard',
        });
        setCurrentPage(1);
      } else {
        const errData = await res.json();
        showToast('error', errData.error || 'Failed to submit incident');
      }
    } catch {
      showToast('error', 'Error connecting to server');
    }
  };

  const handleDispatch = async (id) => {
    try {
      const res = await fetch(`/api/emergencies/${id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'acknowledged' }),
      });
      if (res.ok) {
        showToast('info', 'Incident marked as acknowledged/dispatched');
        fetchIncidents();
      }
    } catch {
      showToast('error', 'Server error');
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
        showToast('success', 'Incident resolved');
        fetchIncidents();
      }
    } catch {
      showToast('error', 'Server error');
    }
  };

  const pendingCount = incidents.filter((i) => i.status === 'pending' || i.status === 'active').length;
  const dispatchedCount = incidents.filter((i) => i.status === 'dispatched' || i.status === 'acknowledged').length;
  const resolvedCount = incidents.filter((i) => i.status === 'resolved').length;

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

  const filteredIncidents = incidents.filter((i) => {
    const matchSearch =
      !search ||
      i.title?.toLowerCase().includes(search.toLowerCase()) ||
      i.description?.toLowerCase().includes(search.toLowerCase());
    const matchSeverity = !severityFilter || (i.priority || i.severity) === severityFilter;
    return matchSearch && matchSeverity;
  });

  return (
    <div className="incident-logging-container">
      <PageHeader
        icon={<IncidentIcon width={28} height={28} 
          infoNotice={{ label: 'Incident Reporting Notice', text: 'Log all security breaches and complaints with detailed observations and timestamp accuracy.' }}/>}
        title="Incident Logging"
        subtitle="Log and track live security incidents"
        actions={<Button variant="primary" icon="plus" onClick={() => setShowForm(true)}>Log Incident</Button>}
      />

      {/* KPI Dashboard */}
      <div className="il-kpi-grid">
        <div className="il-kpi-card">
          <div className="il-kpi-icon icon-pending">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div className="il-kpi-content">
            <span className="il-kpi-label">Pending</span>
            <span className="il-kpi-value">{pendingCount}</span>
          </div>
        </div>

        <div className="il-kpi-card">
          <div className="il-kpi-icon icon-dispatched">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <path d="M5 12h14M12 5l7 7-7 7" />
            </svg>
          </div>
          <div className="il-kpi-content">
            <span className="il-kpi-label">Dispatched</span>
            <span className="il-kpi-value">{dispatchedCount}</span>
          </div>
        </div>

        <div className="il-kpi-card">
          <div className="il-kpi-icon icon-resolved">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div className="il-kpi-content">
            <span className="il-kpi-label">Resolved</span>
            <span className="il-kpi-value">{resolvedCount}</span>
          </div>
        </div>

        <div className="il-kpi-card">
          <div className="il-kpi-icon icon-total">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
              <line x1="16" y1="2" x2="16" y2="6" />
              <line x1="8" y1="2" x2="8" y2="6" />
              <line x1="3" y1="10" x2="21" y2="10" />
            </svg>
          </div>
          <div className="il-kpi-content">
            <span className="il-kpi-label">Total</span>
            <span className="il-kpi-value">{totalCount}</span>
          </div>
        </div>
      </div>

      {/* Filters */}
        <SearchFilter 
          searchQuery={search}
          onSearchChange={(val) => { setSearch(val); setCurrentPage(1); }}
          searchPlaceholder="Search incidents..."
          filters={[
            {
              type: 'select',
              label: 'Severity Level',
              value: severityFilter,
              onChange: (val) => { setSeverityFilter(val); setCurrentPage(1); },
              options: [
                { label: 'All Severities', value: '' },
                ...SEVERITY_OPTIONS.map(s => ({ label: s.charAt(0).toUpperCase() + s.slice(1), value: s }))
              ]
            }
          ]}
        />

      {/* Incidents Table */}
      {loading ? (
        <div className="guard-empty">
          <p>Loading incident records...</p>
        </div>
      ) : (
        <div className="incident-table-wrapper">
          <GuardIncidentTable
            incidents={filteredIncidents}
            loading={false}
            onRespond={handleDispatch}
            onResolve={handleResolve}
          />
        </div>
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
              <option value={10}>10 / page</option>
              <option value={25}>25 / page</option>
              <option value={50}>50 / page</option>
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

      
      <LogIncidentModal
        show={showForm}
        onClose={() => setShowForm(false)}
        onSuccess={() => { showToast('Incident logged', 'success'); fetchIncidents(); }}
        homeowners={homeowners}
        uniqueBlocks={uniqueBlocks}
        reporterName={user?.username}
      />
    </div>
  );
}


export default IncidentLogging;
