import React, { useState, useEffect, useCallback, useMemo } from 'react';
import UnifiedTable from '../../components/table/UnifiedTable';
import '../../components/modals/UnifiedCreateModal.css';
import Button from '../../components/buttons/Button';
import SearchFilter from '../../components/shared/SearchFilter';
import './Emergency.css';
import PageHeader from '../../layouts/PageHeader';
import { ViewEmergencyModal } from '../../components/modals/UnifiedViewModal';
import '../../components/cards/OperationsCards.css';
import { EmergencyIcon, AlertBellIcon } from '../../assets/Icons';
import { useToast } from '../../contexts/ToastContext';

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
  const { showToast } = useToast();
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
  const [selectedViewAlert, setSelectedViewAlert] = useState(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [filterDate, setFilterDate] = useState('');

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
        showToast('success', 'Emergency report submitted successfully. Security and Admin have been alerted.');
        fetchReports();
      } else {
        const errData = await res.json();
        showToast('error', errData.error || 'Failed to submit emergency report');
      }
    } catch (error) {
      console.error('Submit emergency report error:', error);
      showToast('error', 'Failed to connect to server. Please try again.');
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

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      const q = searchTerm.toLowerCase().trim();
      const matchSearch =
        !q ||
        (r.title && r.title.toLowerCase().includes(q)) ||
        (r.description && r.description.toLowerCase().includes(q)) ||
        (r.location && r.location.toLowerCase().includes(q));

      const rawStatus = (r.status || 'pending').toLowerCase();
      const matchStatus = !statusFilter || rawStatus === statusFilter.toLowerCase();

      const matchDate = !filterDate || (() => {
        const dateToCheck = r.submittedAt || r.createdAt || r.date;
        if (!dateToCheck) return false;
        const d = new Date(dateToCheck);
        if (isNaN(d.getTime())) return false;
        const yearMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        return yearMonth === filterDate;
      })();

      return matchSearch && matchStatus && matchDate;
    });
  }, [reports, searchTerm, statusFilter, filterDate]);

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

      {/* Search and Filters */}
      <SearchFilter
        searchQuery={searchTerm}
        onSearchChange={(val) => setSearchTerm(val)}
        searchPlaceholder="Search incident, description, location..."
        filters={[
          {
            type: 'select',
            label: 'Status',
            value: statusFilter,
            onChange: (val) => setStatusFilter(val),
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
            onChange: (val) => setFilterDate(val)
          }
        ]}
        onClear={() => {
          setSearchTerm('');
          setStatusFilter('');
          setFilterDate('');
        }}
      />

      {/* Reports Card Grid Section */}
      <section className="vt-table-section">
        <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
          <div>
            <h3 className="vt-section-title" style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0B2239' }}>My Emergency Alerts</h3>
            <span style={{ fontSize: '13px', color: '#64748b' }}>Live real-time incident reports sent to Sentrina security and responders</span>
          </div>
          <div className="vt-section-right">
            <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>
              Showing <strong>{filteredReports.length}</strong> record{filteredReports.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {filteredReports.length === 0 ? (
          <div className="acc-empty-card-container">
            <div className="acc-empty-check">✓</div>
            <h4 className="acc-empty-title">No Emergency Reports</h4>
            <p className="acc-empty-desc">You have not submitted any emergency alerts yet. Click 'Report Emergency' above if you need urgent assistance.</p>
          </div>
        ) : (
          <div className="bv-cards-grid">
            {filteredReports.map((report) => {
              const priority = (report.priority || 'medium').toLowerCase();
              const pStyle = priority === 'critical'
                ? { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'CRITICAL' }
                : priority === 'high'
                ? { bg: '#fff7ed', border: '#fed7aa', text: '#ea580c', label: 'HIGH' }
                : priority === 'medium'
                ? { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'MEDIUM' }
                : { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a', label: 'LOW' };

              const status = (report.status || 'pending').toLowerCase();
              const isResolved = status === 'resolved';
              const statusClass = isResolved ? 'paid' : (status === 'active' || priority === 'critical') ? 'unpaid' : 'pending';
              const statusLabel = isResolved ? 'Resolved' : status === 'acknowledged' ? 'Acknowledged' : status === 'active' ? 'Active' : 'Pending';

              const dateStr = report.created_at || report.createdAt;
              const formattedDate = dateStr
                ? new Date(dateStr).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                : '-';

              const lotInfo = report.location || (user?.block && user?.lotNumber ? `Block ${user.block}, Lot ${user.lotNumber}` : 'Property Location');

              return (
                <div key={report.id} className="bv-card">
                  <div>
                    {/* Header */}
                    <div className="bv-card-header">
                      <div className="bv-card-title-group">
                        <h4 className="bv-card-primary-title" title={report.title || 'Emergency Alert'}>
                          {report.title || 'Emergency Alert'}
                        </h4>
                        <p className="bv-card-sub">{lotInfo}</p>
                      </div>
                      <span className={`bv-status-badge ${statusClass}`}>
                        {isResolved && '✓ '}
                        {statusLabel}
                      </span>
                    </div>

                    {/* Amount / Priority Box matching Violation Penalty Box */}
                    <div className="bv-amount-box">
                      <span className="bv-amount-label">Emergency Priority</span>
                      <span className="bv-amount-value" style={{ fontSize: '15px', color: pStyle.text, fontWeight: 800 }}>
                        {pStyle.label}
                      </span>
                    </div>

                    {/* Details List */}
                    <div className="bv-details-list">
                      <div className="bv-detail-row">
                        <span className="bv-detail-lbl">Incident Type:</span>
                        <span className="bv-detail-val" style={{ color: '#2563eb', fontWeight: '700' }}>
                          {report.title || 'Emergency Assistance'}
                        </span>
                      </div>
                      <div className="bv-detail-row">
                        <span className="bv-detail-lbl">Date Reported:</span>
                        <span className="bv-detail-val">{formattedDate}</span>
                      </div>
                      <div className="bv-detail-row">
                        <span className="bv-detail-lbl">Location:</span>
                        <span className="bv-detail-val">{report.location || '-'}</span>
                      </div>
                    </div>
                  </div>

                  {/* Footer Actions: Solid Blue Button */}
                  <div className="bv-card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedViewAlert(report)}
                      style={{
                        width: '100%',
                        height: '36px',
                        background: '#2563eb',
                        border: '1px solid #1d4ed8',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        boxSizing: 'border-box'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                    >
                      View Incident Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* View Emergency Details Modal */}
      {selectedViewAlert && (
        <ViewEmergencyModal
          show={!!selectedViewAlert}
          alert={selectedViewAlert}
          formatDate={(d) => d ? new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
          onClose={() => setSelectedViewAlert(null)}
        />
      )}
      {/* Submit Emergency Modal */}
      {showForm && (
        <div className="crvm-modal-overlay" onClick={() => setShowForm(false)}>
          <div className="crvm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px', width: '100%' }}>
            {/* Modal Header */}
            <div className="crvm-modal-header">
              <div className="crvm-header-title-wrap">
                <h3 className="crvm-modal-title">Report Emergency Incident</h3>
                <span className="crvm-target-subtitle">Dispatch immediate notification to security and emergency responders</span>
              </div>
              <button
                type="button"
                className="crvm-close-btn"
                onClick={() => setShowForm(false)}
                aria-label="Close"
              >
                <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
                  <line x1="18" y1="6" x2="6" y2="18"></line>
                  <line x1="6" y1="6" x2="18" y2="18"></line>
                </svg>
              </button>
            </div>

            {/* Modal Form */}
            <form className="crvm-modal-form" onSubmit={handleSubmit}>
              <div className="crvm-form-body" style={{ padding: '24px 28px' }}>



                {/* Emergency Type Segmented Tabs */}
                <div className="crvm-form-group" style={{ marginBottom: '18px' }}>
                  <label style={{ fontSize: '13.5px', fontWeight: '600' }}>Emergency Type <span className="required">*</span></label>
                  <div
                    className="em-type-presets-grid"
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(4, 1fr)',
                      gap: '8px',
                      marginTop: '8px',
                      marginBottom: '12px'
                    }}
                  >
                    {[
                      { label: 'Medical Emergency', val: 'Medical Assistance' },
                      { label: 'Fire Incident', val: 'Fire Alert' },
                      { label: 'Security / Intruder', val: 'Security Threat' },
                      { label: 'Utility / Road Hazard', val: 'Hazard & Obstruction' }
                    ].map((preset) => {
                      const isActive = formData.title === preset.val;
                      return (
                        <button
                          type="button"
                          key={preset.val}
                          onClick={() => setFormData((prev) => ({ ...prev, title: preset.val }))}
                          style={{
                            padding: '11px 8px',
                            borderRadius: '8px',
                            border: isActive ? '1.5px solid #0B2239' : '1px solid #cbd5e1',
                            backgroundColor: isActive ? '#0B2239' : '#ffffff',
                            color: isActive ? '#ffffff' : '#334155',
                            fontSize: '12.5px',
                            fontWeight: isActive ? '700' : '600',
                            cursor: 'pointer',
                            textAlign: 'center',
                            whiteSpace: 'normal',
                            lineHeight: 1.3,
                            boxShadow: isActive ? '0 2px 5px rgba(11, 34, 57, 0.22)' : '0 1px 2px rgba(0, 0, 0, 0.04)',
                            transition: 'all 0.18s ease'
                          }}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                  <input
                    id="title"
                    type="text"
                    name="title"
                    placeholder="Or type custom emergency type / details..."
                    value={formData.title}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Location / Property Details */}
                <div className="crvm-form-group" style={{ marginBottom: '14px' }}>
                  <label htmlFor="location">Incident Location <span className="required">*</span></label>
                  <input
                    id="location"
                    type="text"
                    name="location"
                    placeholder={`e.g. Block ${user?.block || 1} Lot ${user?.lotNumber || 1}, or Clubhouse Area`}
                    value={formData.location || (user?.block && user?.lotNumber ? `Block ${user.block} Lot ${user.lotNumber}` : '')}
                    onChange={handleChange}
                    required
                  />
                </div>

                {/* Description */}
                <div className="crvm-form-group">
                  <label htmlFor="description">Details / Description <span className="required">*</span></label>
                  <textarea
                    id="description"
                    name="description"
                    rows="3"
                    placeholder="Describe the situation clearly for security guards and first responders..."
                    value={formData.description}
                    onChange={handleChange}
                    required
                  />
                </div>
              </div>

              {/* Action Footer */}
              <div className="crvm-modal-actions">
                <button
                  type="button"
                  className="crvm-cancel-btn"
                  onClick={() => setShowForm(false)}
                  disabled={submitting}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="crvm-submit-btn"
                  disabled={submitting}
                  style={{
                    backgroundColor: '#dc2626',
                    borderColor: '#b91c1c'
                  }}
                >
                  {submitting ? (
                    <span className="crvm-spinner-container">
                      <span className="crvm-spinner"></span>
                      Sending...
                    </span>
                  ) : (
                    'Report Emergency'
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
