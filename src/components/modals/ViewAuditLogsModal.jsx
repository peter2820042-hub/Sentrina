import React, { useState } from 'react';
import './ViewAuditLogsModal.css';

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


function AuditLogViewContent({ data: log, formatDateFn , onClose}) {
  const [copied, setCopied] = useState(false);

  const handleCopyId = (id) => {
    if (!id) return;
    navigator.clipboard.writeText(String(id));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">SYSTEM AUDIT TRAIL</span>
          <h3 className="vvm-title">{log.action || 'Audit Event'}</h3>
          <div className="vbm-ref-wrapper" onClick={() => handleCopyId(log.id)} title="Click to copy log ID">
            <span>Log #{log.id || 'N/A'}</span>
            {copied && <span className="vbm-copied-toast">Copied!</span>}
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
        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Event Details</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Timestamp</span>
                <span className="vbm-value">{formatDateFn(log.timestamp || log.created_at)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Target Module</span>
                <span className="vbm-value">{log.module || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Initiator</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">User</span>
                <span className="vbm-value highlight">{log.user || 'System'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Role</span>
                <span className="vbm-value" style={{ textTransform: 'capitalize' }}>{log.userRole || 'N/A'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Event Payload &amp; Notes</span>
            </div>
            <div className="vbm-card-body">
              <div className="valm-desc-box">{log.description || 'No additional log remarks.'}</div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 7: STAFF / SIGNED ACCOUNT VIEW
// =============================================================

export default function ViewAuditLogsModal(props) {
  const { show, onClose, log, data, variant, formatDate, onMarkAsPaid, onSendNotice, onReject } = props;
  if (!show) return null;

  const targetData = log || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <AuditLogViewContent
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

export { ViewAuditLogsModal };
