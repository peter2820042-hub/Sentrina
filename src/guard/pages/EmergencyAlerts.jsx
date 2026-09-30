import React, { useState, useEffect, useCallback } from 'react';
import EmergencyAlertTable from '../../components/table/EmergencyAlertTable';
import '../../components/shared/ViolationsWrapper.css';
import '../../components/table/Table.css';
import '../../components/modals/CreateViolationModal.css';
import Button from '../../components/buttons/Button';
import './EmergencyAlerts.css';
import PageHeader from '../../layouts/PageHeader';
import { EmergencyIcon, AlertBellIcon } from '../components/GuardIcons';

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

function EmergencyAlerts({ user }) {
  const [activeTab, setActiveTab] = useState('active');
  const [alerts, setAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage, setItemsPerPage] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  
  const [homeowners, setHomeowners] = useState([]);
  const [uniqueBlocks, setUniqueBlocks] = useState([]);
  const [selectedBlock, setSelectedBlock] = useState('');
  const [selectedLot, setSelectedLot] = useState('');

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
    description: '',
    priority: 'high',
    location: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchAlerts = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.set('page', currentPage);
      params.set('limit', itemsPerPage);
      if (statusFilter) params.set('status', statusFilter);
      if (priorityFilter) params.set('priority', priorityFilter);
      if (searchTerm.trim()) params.set('q', searchTerm.trim());

      const res = await fetch(`/api/emergencies?${params.toString()}`);
      if (res.ok) {
        const data = await res.json();
        const alertsArray = Array.isArray(data?.data) ? data.data : [];
        setAlerts(alertsArray);
        setTotalPages(data?.pagination?.totalPages || 1);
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
  }, [currentPage, itemsPerPage, statusFilter, priorityFilter, searchTerm]);

  const handleEscape = useCallback(
    (e) => {
      if (e.key === 'Escape') setShowForm(false);
    },
    []
  );

  useEffect(() => {
    if (showForm) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [showForm, handleEscape]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim() || !formData.description.trim()) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/emergencies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          description: formData.description.trim(),
          priority: formData.priority,
          location: formData.location.trim() || 'Community Vicinity',
          userType: 'guard',
          alertedBy: user?.username ? `Guard ${user.username}` : 'Security Guard',
        }),
      });

      if (res.ok) {
        setShowForm(false);
        setFormData({ title: '', description: '', priority: 'high', location: '' });
        setSuccessMsg('Emergency alert broadcasted successfully to all residents and management.');
        setTimeout(() => setSuccessMsg(''), 5000);
        fetchAlerts();
      } else {
        const data = await res.json();
        alert(data.error || 'Failed to trigger emergency alert');
      }
    } catch (err) {
      console.error('Error submitting alert:', err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleAcknowledge = async (id) => {
    try {
      const res = await fetch(`/api/emergencies/${id}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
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
        headers: {
          'Content-Type': 'application/json',
        },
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

  const activeAlerts = alerts.filter((a) => a.status === 'active' || a.status === 'pending');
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

  return (
    <div className="ga-container">
      <PageHeader
        icon={<EmergencyIcon 
          infoNotice={{ label: 'Emergency Notice', text: 'All SOS signals must be dispatched and addressed immediately. Mark as resolved only when the area is confirmed safe.' }}/>}
        title="Emergency Alerts & Dispatch"
        subtitle="Live incident response monitoring, security dispatch, and community broadcast"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setShowForm(true)}>Trigger Emergency Alert</Button>
        }
      />

      {successMsg && (
        <div className="ga-success-banner">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <span>{successMsg}</span>
        </div>
      )}

      {activeAlerts.length > 0 && (
        <div className="ga-active-banner">
          <AlertBellIcon width={22} height={22} />
          <span>
            <strong>{activeAlerts.length} Active Emergency Alert{activeAlerts.length > 1 ? 's' : ''}</strong> — Security response required immediately.
          </span>
        </div>
      )}

      <div className="ga-kpi-grid">
        <div className="ga-kpi-card">
          <div className="ga-kpi-icon icon-critical">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <div className="ga-kpi-content">
            <span className="ga-kpi-label">Critical Alerts</span>
            <span className="ga-kpi-value">{alerts.filter((a) => a.priority === 'critical' && a.status !== 'resolved').length}</span>
          </div>
        </div>

        <div className="ga-kpi-card">
          <div className="ga-kpi-icon icon-active">
            <AlertBellIcon width={24} height={24} />
          </div>
          <div className="ga-kpi-content">
            <span className="ga-kpi-label">Active / Pending</span>
            <span className="ga-kpi-value">{activeAlerts.length}</span>
          </div>
        </div>

        <div className="ga-kpi-card">
          <div className="ga-kpi-icon icon-handled">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div className="ga-kpi-content">
            <span className="ga-kpi-label">Handled / Resolved</span>
            <span className="ga-kpi-value">{handledAlerts.length}</span>
          </div>
        </div>
      </div>

      
      <div className="vw-tabs-row" style={{ marginTop: '24px' }}>
        <div className="vw-tabs-unified">
          <button
            className={`vw-tab-btn ${activeTab === 'active' ? 'active' : ''}`}
            onClick={() => setActiveTab('active')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            Active Emergencies
          </button>
          <button
            className={`vw-tab-btn ${activeTab === 'resolved' ? 'active' : ''}`}
            onClick={() => setActiveTab('resolved')}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
            Resolved & Acknowledged
          </button>
        </div>
      </div>

      <div className="vw-tab-content-card">
        {activeTab === 'active' && (
          <>

          {loading ? (
             
            <EmergencyAlertTable 
              type="resolved" 
              alerts={handledAlerts} 
              formatDateTime={formatDateTime} 
              priorityOptions={PRIORITY_OPTIONS} 
              statusMap={STATUS_MAP}
            />
    
          ) : (
            <EmergencyAlertTable 
              type="active" 
              alerts={activeAlerts} 
              formatDateTime={formatDateTime} 
              onAcknowledge={handleAcknowledge} 
              onResolve={handleResolve} 
              priorityOptions={PRIORITY_OPTIONS} 
            />
          )}
    

      {totalPages > 1 && (
        <div className="ga-pagination">
          <button className="ga-page-btn" onClick={() => setCurrentPage(1)} disabled={currentPage === 1}>«</button>
          <button className="ga-page-btn" onClick={() => setCurrentPage(currentPage - 1)} disabled={currentPage === 1}>‹</button>
          <div className="ga-page-info">Page {currentPage} of {totalPages}</div>
          <button className="ga-page-btn" onClick={() => setCurrentPage(currentPage + 1)} disabled={currentPage === totalPages}>›</button>
          <button className="ga-page-btn" onClick={() => setCurrentPage(totalPages)} disabled={currentPage === totalPages}>»</button>
          <select className="ga-page-size" value={itemsPerPage} onChange={(e) => { setItemsPerPage(Number(e.target.value)); setCurrentPage(1); }}>
            <option value={10}>10 / page</option>
            <option value={25}>25 / page</option>
            <option value={50}>50 / page</option>
          </select>
        </div>
      )}

      
          </>
        )}

        {activeTab === 'resolved' && (
          <>

        <div className="vt-table-section">
          <div className="vt-section-header">
            <h3 className="vt-section-title">Resolved & Acknowledged Incidents</h3>
            <span className="ga-record-count">{handledAlerts.length} past record{handledAlerts.length !== 1 ? 's' : ''}</span>
          </div>

          <div className="vt-table-container">
            <table className="vt-table">
              <thead>
                <tr>
                  <th>Date & Time</th>
                  <th>Incident Details</th>
                  <th>Location</th>
                  <th>Priority</th>
                  <th>Reported By</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {handledAlerts.map((alert) => {
                  const statusInfo = STATUS_MAP[alert.status] || {
                    label: alert.status || 'Resolved',
                    badgeClass: 'vt-status-paid',
                  };
                  const priorityObj = PRIORITY_OPTIONS.find((p) => p.value === alert.priority) || {
                    label: alert.priority || 'Medium',
                    badgeClass: 'vt-status-pending',
                  };
                  return (
                    <tr key={alert.id}>
                      <td className="ga-cell-date">{formatDateTime(alert.alertedAt || alert.createdAt)}</td>
                      <td className="ga-cell-title">
                        <strong>{alert.title}</strong>
                        {alert.description && <p className="vt-table-desc">{alert.description}</p>}
                      </td>
                      <td className="ga-cell-loc">{alert.location || '-'}</td>
                      <td>
                        <span className={`vt-status-badge ${priorityObj.badgeClass}`}>
                          {priorityObj.label}
                        </span>
                      </td>
                      <td className="ga-cell-reporter">{alert.alertedBy || 'Resident'}</td>
                      <td>
                        <span className={`vt-status-badge ${statusInfo.badgeClass}`}>
                          {statusInfo.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      
          </>
        )}
      </div>

      {/* Trigger Emergency Modal (Matches AddViolation Architecture) */}
      {showForm && (
        <div className="ga-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="ga-modal" onClick={(e) => e.stopPropagation()}>
            <div className="ga-modal-header">
              <h3 className="ga-modal-title">Trigger Emergency Alert</h3>
            </div>

            <form className="ga-modal-form" onSubmit={handleSubmit}>
              <div className="ga-form-body">
                {/* Priority Selection */}
                <div className="ga-form-group">
                  <label>Alert Severity / Priority <span className="required">*</span></label>
                  <div className="ga-priority-chips">
                    {PRIORITY_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.value}
                        className={`ga-chip-btn ${opt.value} ${formData.priority === opt.value ? 'selected' : ''}`}
                        onClick={() => setFormData((prev) => ({ ...prev, priority: opt.value }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title & Location Row */}
                <div className="ga-form-row" style={{display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "15px"}}>
                  <div className="ga-form-group">
                    <label htmlFor="ga-title">Emergency Title <span className="required">*</span></label>
                    <input
                      id="ga-title"
                      type="text"
                      name="title"
                      placeholder="e.g. Fire Alert, Medical Incident..."
                      value={formData.title}
                      onChange={handleChange}
                      required
                    />
                  </div>

                  <div className="ga-form-group">
                    <label>Block (Optional)</label>
                    <select
                      value={selectedBlock}
                      onChange={(e) => {
                        setSelectedBlock(e.target.value);
                        setSelectedLot('');
                        setFormData(prev => ({ ...prev, location: e.target.value ? `Block ${e.target.value}` : '' }));
                      }}
                    >
                      <option value="">Select Block</option>
                      {uniqueBlocks.map(b => <option key={b} value={b}>Block {b}</option>)}
                    </select>
                  </div>
                  <div className="ga-form-group">
                    <label>Lot (Optional)</label>
                    <select
                      value={selectedLot}
                      onChange={(e) => {
                        setSelectedLot(e.target.value);
                        setFormData(prev => ({ ...prev, location: `Block ${selectedBlock} Lot ${e.target.value}` }));
                      }}
                      disabled={!selectedBlock}
                    >
                      <option value="">Select Lot</option>
                      {homeowners.filter(h => String(h.block) === String(selectedBlock)).map(h => (
                        <option key={h.id} value={h.lot_number || h.lotNumber}>Lot {h.lot_number || h.lotNumber}</option>
                      ))}
                    </select>
                  </div>
                  <div className="ga-form-group">
                    <label htmlFor="ga-location">Specific Location <span className="required">*</span></label>
                    <input
                      id="ga-location"
                      type="text"
                      name="location"
                      placeholder="e.g. Gate 1, Building A, Block 3..."
                      value={formData.location}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Description Textarea */}
                <div className="ga-form-group">
                  <label htmlFor="ga-description">Situation Details <span className="required">*</span></label>
                  <textarea
                    id="ga-description"
                    name="description"
                    rows="3"
                    placeholder="Describe the incident, immediate instructions, or response team dispatched..."
                    value={formData.description}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* Action Buttons Footer */}
              <div className="av-modal-actions">
                <button type="button" className="av-cancel-btn" onClick={() => setShowForm(false)} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="av-submit-btn" disabled={submitting}>
                  {submitting ? (
                  <span className="av-spinner-container">
                    <span className="av-spinner"></span>
                    Broadcasting Alert...
                  </span>
                ) : (
                  'Broadcast Alert'
                )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default EmergencyAlerts;
