import React, {  } from 'react';
import './ViewEmergencyModal.css';

const formatDateDefault = (dateStr) => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch {
    return dateStr;
  }
};

function EmergencyViewContent({ data: alert, formatDateFn, onClose }) {
  const status = (alert.status || 'pending').toLowerCase();
  const isResolved = status === 'resolved';

  const handlePrintSlip = () => {
    window.print();
  };

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">DISPATCH &amp; SECURITY ALERT</span>
          <h3 className="vvm-title">{alert.title || 'Emergency Incident'}</h3>
          <div className="vbm-ref-wrapper">
            <span>Ref: EMG-{alert.id}</span>
          </div>
        </div>
      
        {onClose && (
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close" title="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}
      </div>

      <div className="vbm-body">
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Priority Assessment</span>
            <div className="vbm-hero-amount" style={{ textTransform: 'capitalize' }}>
              {alert.priority || 'High'} Priority
            </div>
          </div>
          <div className={`vbm-status-pill ${isResolved ? 'vbm-status-resolved' : 'vbm-status-unpaid'}`}>
            <span className="vbm-status-dot"></span>
            {isResolved ? '✓ Resolved' : status === 'acknowledged' ? 'Under Response' : 'Active Alert'}
          </div>
        </div>

        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Alert Origin</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Reported By</span>
                <span className="vbm-value highlight">{alert.alertedBy || alert.alerted_by || 'Resident'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Location</span>
                <span className="vbm-value">{alert.location || `Block ${alert.block || '-'}, Lot ${alert.lotNumber || alert.lot_number || '-'}`}</span>
              </div>
              {alert.contactNumber && (
                <div className="vbm-data-row">
                  <span className="vbm-label">Contact #</span>
                  <span className="vbm-value">{alert.contactNumber}</span>
                </div>
              )}
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Dispatch Timeline</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Logged At</span>
                <span className="vbm-value">{formatDateFn(alert.alertedAt || alert.createdAt || alert.created_at)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Acknowledged At</span>
                <span className="vbm-value">{alert.acknowledgedAt || alert.acknowledged_at ? formatDateFn(alert.acknowledgedAt || alert.acknowledged_at) : 'Pending response'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Resolved At</span>
                <span className="vbm-value">{alert.resolvedAt || alert.resolved_at ? formatDateFn(alert.resolvedAt || alert.resolved_at) : 'Pending resolution'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Incident Situation Report</span>
            </div>
            <div className="vbm-card-body">
              <p className="vvm-description">{alert.description || 'No additional details logged.'}</p>
            </div>
          </div>
        </div>

        {/* Action Footer with Print Official Dispatch Slip */}
        <div style={{ marginTop: '20px', paddingTop: '14px', borderTop: '1px solid #e2e8f0', display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
          <button
            type="button"
            onClick={handlePrintSlip}
            style={{
              backgroundColor: '#0B2239',
              color: '#ffffff',
              border: 'none',
              padding: '7px 16px',
              borderRadius: '6px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px'
            }}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
              <polyline points="6 9 6 2 18 2 18 9"></polyline>
              <path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"></path>
              <rect x="6" y="14" width="12" height="8"></rect>
            </svg>
            Print Dispatch Slip
          </button>
          <button
            type="button"
            onClick={onClose}
            style={{
              backgroundColor: '#f1f5f9',
              color: '#334155',
              border: '1px solid #cbd5e1',
              padding: '7px 14px',
              borderRadius: '6px',
              fontSize: '0.82rem',
              fontWeight: 600,
              cursor: 'pointer'
            }}
          >
            Close
          </button>
        </div>
      </div>
    </>
  );
}

export default function ViewEmergencyModal(props) {
  const { show, onClose, alert, data, variant, formatDate } = props;
  if (!show) return null;

  const targetData = alert || data;
  const formatDateFn = formatDate || formatDateDefault;

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <EmergencyViewContent
          data={targetData}
          formatDateFn={formatDateFn}
          onClose={onClose}
          variant={variant}
        />
      </div>
    </div>
  );
}

export { ViewEmergencyModal };
