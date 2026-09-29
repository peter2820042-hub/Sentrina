import React, { useState, useEffect, useCallback } from 'react';
import HomeownerEmergencyTable from '../../components/table/HomeownerEmergencyTable';
import '../../components/modals/CreateViolationModal.css';
import Button from '../../components/buttons/Button';
import './Emergency.css';
import PageHeader from '../../layouts/PageHeader';
import { EmergencyIcon, AlertBellIcon } from '../../guard/components/GuardIcons';

const PRIORITY_OPTIONS = [
  { value: 'low', label: 'Low', badgeClass: 'em-badge-low' },
  { value: 'medium', label: 'Medium', badgeClass: 'em-badge-medium' },
  { value: 'high', label: 'High', badgeClass: 'em-badge-high' },
  { value: 'critical', label: 'Critical', badgeClass: 'em-badge-critical' },
];

const STATUS_MAP = {
  active: { label: 'Active', badgeClass: 'em-status-active' },
  pending: { label: 'Pending', badgeClass: 'em-status-pending' },
  acknowledged: { label: 'Acknowledged', badgeClass: 'em-status-acknowledged' },
  resolved: { label: 'Resolved', badgeClass: 'em-status-resolved' },
};

function Emergency({ user }) {
  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    priority: 'medium',
    location: '',
  });
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const fetchReports = async () => {
    try {
      setLoading(true);
      const identifier = user?.lotNumber || user?.lot_number || user?.id || 'all';
      const res = await fetch(`/api/emergencies/user/${encodeURIComponent(identifier)}`);
      if (res.ok) {
        const data = await res.json();
        setReports(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Error fetching emergency reports:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [user]);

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
      const defaultLoc = user?.block && user?.lotNumber ? `Block ${user.block} Lot ${user.lotNumber}` : 'Community Area';
      const res = await fetch('/api/emergencies', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          title: formData.title.trim(),
          description: formData.description.trim(),
          priority: formData.priority,
          location: formData.location.trim() || defaultLoc,
          block: user?.block || '',
          lotNumber: user?.lotNumber || user?.lot_number || '',
          userType: 'homeowner',
        }),
      });

      if (res.ok) {
        setFormData({ title: '', description: '', priority: 'medium', location: '' });
        setShowForm(false);
        setSuccessMsg('Emergency report submitted successfully. Security and Admin have been alerted.');
        setTimeout(() => setSuccessMsg(''), 5000);
        fetchReports();
      } else {
        const errData = await res.json();
        alert(errData.error || 'Failed to submit emergency report');
      }
    } catch (error) {
      console.error('Submit emergency report error:', error);
    } finally {
      setSubmitting(false);
    }
  };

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

  const totalReports = reports.length;
  const pendingCount = reports.filter((r) => r.status === 'pending' || r.status === 'active').length;
  const resolvedCount = reports.filter((r) => r.status === 'resolved').length;

  return (
    <div className="em-container">
      {/* Standard Sentrina Page Header */}
      <PageHeader
        icon={<EmergencyIcon />}
        title="Emergency Reports"
        subtitle="Report urgent incidents and track dispatch status from security personnel"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setShowForm(true)}>Report Emergency</Button>
        }
      />

      {/* Success Notification Banner */}
      {successMsg && (
        <div className="em-success-banner">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18">
            <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
            <polyline points="22 4 12 14.01 9 11.01" />
          </svg>
          <span>{successMsg}</span>
        </div>
      )}

      {/* Sentrina Modern KPI Grid */}
      <div className="em-kpi-grid">
        <div className="em-kpi-card">
          <div className="em-kpi-icon icon-total">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
            </svg>
          </div>
          <div className="em-kpi-content">
            <span className="em-kpi-label">Total Reports</span>
            <span className="em-kpi-value">{totalReports}</span>
          </div>
        </div>

        <div className="em-kpi-card">
          <div className="em-kpi-icon icon-active">
            <AlertBellIcon width={24} height={24} />
          </div>
          <div className="em-kpi-content">
            <span className="em-kpi-label">Active / In Progress</span>
            <span className="em-kpi-value">{pendingCount}</span>
          </div>
        </div>

        <div className="em-kpi-card">
          <div className="em-kpi-icon icon-resolved">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="24" height="24">
              <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" />
              <polyline points="22 4 12 14.01 9 11.01" />
            </svg>
          </div>
          <div className="em-kpi-content">
            <span className="em-kpi-label">Resolved Incidents</span>
            <span className="em-kpi-value">{resolvedCount}</span>
          </div>
        </div>
      </div>

      {/* Reports Table Section */}
      <div className="em-table-section">
        <div className="sh-wrapper">
          <div className="sh-main">
            <div className="sh-title-group">
              <h3 className="sh-title">My Submitted Incidents</h3>
            </div>
            <div className="sh-actions">
              <span className="sh-badge">{`${reports.length} record${reports.length !== 1 ? 's' : ''}`}</span>
            </div>
          </div>
        </div>

        <HomeownerEmergencyTable reports={reports} loading={loading} formatDateTime={formatDateTime} statusMap={STATUS_MAP} priorityOptions={PRIORITY_OPTIONS} />
      </div>

      {/* Submit Emergency Modal (Matching AddViolation & CreateReportViolationModal) */}
      {showForm && (
        <div className="em-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="em-modal" onClick={(e) => e.stopPropagation()}>
            {/* Modal Header */}
            <div className="em-modal-header">
              <h3 className="em-modal-title">Submit Emergency Report</h3>
            </div>

            {/* Modal Form */}
            <form className="em-modal-form" onSubmit={handleSubmit}>
              <div className="em-form-body">
                {/* Priority Selector Row */}
                <div className="em-form-group">
                  <label>Priority Level <span className="required">*</span></label>
                  <div className="em-priority-chips">
                    {PRIORITY_OPTIONS.map((opt) => (
                      <button
                        type="button"
                        key={opt.value}
                        className={`em-chip-btn ${opt.value} ${formData.priority === opt.value ? 'selected' : ''}`}
                        onClick={() => setFormData((prev) => ({ ...prev, priority: opt.value }))}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Title & Location Row */}
                <div className="em-form-row">
                  <div className="em-form-group" style={{width: '100%'}}>
                    <label htmlFor="title">Emergency Title <span className="required">*</span></label>
                    <input
                      id="title"
                      type="text"
                      name="title"
                      placeholder="e.g. Fire, Medical, Intruder..."
                      value={formData.title}
                      onChange={handleChange}
                      required
                    />
                  </div>
                </div>

                {/* Description Row */}
                <div className="em-form-group">
                  <label htmlFor="description">Details / Description <span className="required">*</span></label>
                  <textarea
                    id="description"
                    name="description"
                    rows="3"
                    placeholder="Provide details of the emergency situation..."
                    value={formData.description}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* Action Footer (Exact match to AddViolation) */}
              <div className="av-modal-actions">
                <button type="button" className="av-cancel-btn" onClick={() => setShowForm(false)} disabled={submitting}>
                  Cancel
                </button>
                <button type="submit" className="av-submit-btn" disabled={submitting}>
                  {submitting ? (
                  <span className="av-spinner-container">
                    <span className="av-spinner"></span>
                    Submitting Report...
                  </span>
                ) : (
                  'Submit Report'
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

export default Emergency;
