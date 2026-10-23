import React, {  } from 'react';
import './ViewEmergencyModal.css';

const formatPeso = (val) => {
  const num = parseFloat(val);
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(num || 0);
};

const formatDateDefault = (dateStr) => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

const getMethodDisplayName = (method) => {
  if (!method) return '-';
  const m = String(method).toLowerCase();
  if (m.includes('gcash')) return 'GCash';
  if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
  if (m.includes('card')) return 'Credit / Debit Card';
  if (m.includes('cash')) return 'Cash Payment';
  return method;
};


function EmergencyViewContent({ data: alert, formatDateFn , onClose}) {
  const status = (alert.status || 'pending').toLowerCase();
  const isResolved = status === 'resolved';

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
        )}</div>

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
            {isResolved ? '✓ Resolved' : 'Active Alert'}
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
                <span className="vbm-value highlight">{alert.alertedBy || 'Resident'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Location</span>
                <span className="vbm-value">{alert.location || `Block ${alert.block || '-'}, Lot ${alert.lotNumber || '-'}`}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Timeline</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Logged At</span>
                <span className="vbm-value">{formatDateFn(alert.alertedAt || alert.createdAt)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Resolved At</span>
                <span className="vbm-value">{alert.resolvedAt ? formatDateFn(alert.resolvedAt) : 'Pending resolution'}</span>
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
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 6: SYSTEM AUDIT LOG
// =============================================================

export default function ViewEmergencyModal(props) {
  const { show, onClose, alert, data, variant, formatDate, onMarkAsPaid, onSendNotice, onReject } = props;
  if (!show) return null;

  const targetData = alert || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <EmergencyViewContent
      data={targetData}
      payment={props.payment}
      formatDateFn={formatDateFn}
      peso={peso}
      onClose={onClose}
      onMarkAsPaid={onMarkAsPaid}
      variant={variant}
    />
      </div>
    </div>
  );
}

export { ViewEmergencyModal };
