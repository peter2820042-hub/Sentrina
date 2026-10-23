import React, {  } from 'react';
import './ViewReportedViolationModal.css';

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


function ReportedViolationViewContent({ data: report, formatDateFn , onClose}) {
  const status = (report.status || 'pending').toLowerCase();

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">CONFIDENTIAL CITIZEN REPORT</span>
          <h3 className="vvm-title">{report.violation_type || 'Reported Incident'}</h3>
          <div className="vbm-ref-wrapper">
            <span>Ref: {report.reference_number || `VR-${report.id}`}</span>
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
              <span>Incident Location</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Reported Offender</span>
                <span className="vbm-value highlight">{report.resident_name || 'N/A'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Location</span>
                <span className="vbm-value">Block {report.block || 'N/A'}, Lot {report.lot_number || 'N/A'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Date of Incident</span>
                <span className="vbm-value">{formatDateFn(report.incident_date)}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Report Status</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Current Stage</span>
                <span className="vbm-value highlight" style={{ textTransform: 'capitalize' }}>{status}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Filed On</span>
                <span className="vbm-value">{formatDateFn(report.created_at)}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Description &amp; Photographic Evidence</span>
            </div>
            <div className="vbm-card-body">
              <p className="vvm-description">{report.description || 'No description provided.'}</p>
              {report.image && (
                <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'center' }}>
                  <img src={report.image} alt="Evidence" style={{ maxWidth: '100%', maxHeight: '260px', borderRadius: '8px', border: '1.5px solid #cbd5e1' }} />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 5: EMERGENCY ALERT INCIDENT
// =============================================================

export default function ViewReportedViolationModal(props) {
  const { show, onClose, report, data, variant, formatDate, onMarkAsPaid, onSendNotice, onReject } = props;
  if (!show) return null;

  const targetData = report || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <ReportedViolationViewContent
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

export { ViewReportedViolationModal };
