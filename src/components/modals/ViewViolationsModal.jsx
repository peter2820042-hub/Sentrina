import React, { useState } from 'react';
import './ViewViolationsModal.css';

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


function ViolationViewContent({ data: violation, peso, formatDateFn , onClose}) {
  const [copied, setCopied] = useState(false);
  const status = (violation.status || 'pending').toLowerCase();
  const penalty = parseFloat(violation.penalty || violation.fine || 0);

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">VIOLATION CITATION</span>
          <h3 className="vvm-title">{violation.violationType || 'Notice of Violation'}</h3>
          {violation.referenceNumber && (
            <div className="vbm-ref-wrapper" onClick={() => handleCopyRef(violation.referenceNumber)} title="Click to copy citation reference">
              <span>Ref: {violation.referenceNumber}</span>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="12" height="12">
                <path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"></path>
                <rect x="8" y="2" width="8" height="4" rx="1" ry="1"></rect>
              </svg>
              {copied && <span className="vbm-copied-toast">Copied!</span>}
            </div>
          )}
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
        {/* Fine Box Banner */}
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Penalty Assessment</span>
            <div className="vbm-hero-amount">
              {penalty > 0 ? peso(penalty) : <span style={{ color: '#d97706', fontWeight: 800 }}>Warning</span>}
            </div>
          </div>
          <div className={`vbm-status-pill vbm-status-${status}`}>
            <span className="vbm-status-dot"></span>
            {status}
          </div>
        </div>

        {/* Conflict-Prevention In-App Mediation Banner */}
        <div style={{
          backgroundColor: '#eff6ff',
          border: '1px solid #bfdbfe',
          borderRadius: '10px',
          padding: '12px 16px',
          display: 'flex',
          alignItems: 'center',
          gap: '12px'
        }}>
          <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2563eb', flexShrink: 0 }} />
          <div style={{ fontSize: '0.82rem', color: '#1e3a8a', lineHeight: 1.45 }}>
            <strong>HOA Fair-Hearing Buffer:</strong> Homeowners have a 48-hour resolution window to file clarification or amicable mediation before penalties apply.
          </div>
        </div>

        {/* 2-Column Responsive Information Grid */}
        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Resident &amp; Property</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Homeowner Name</span>
                <span className="vbm-value highlight">{violation.residentName || violation.resident_name || 'Resident'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Block &amp; Lot</span>
                <span className="vbm-value">Block {violation.block || '-'}, Lot {violation.lotNumber || violation.lot_number || '-'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Notice Timeline</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Date Issued</span>
                <span className="vbm-value">{formatDateFn(violation.dateIssued || violation.created_at)}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Due Date</span>
                <span className="vbm-value">{formatDateFn(violation.dueDate)}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card vvm-card-full">
            <div className="vbm-card-header">
              <span>Incident Notes &amp; Narrative</span>
            </div>
            <div className="vbm-card-body">
              <p className="vvm-description">{violation.description || 'No detailed incident description provided.'}</p>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

// =============================================================
// SUB-VIEW 4: CITIZEN REPORTED VIOLATION
// =============================================================

export default function ViewViolationsModal(props) {
  const { show, onClose, violation, data, variant, formatDate, onMarkAsPaid, onSendNotice, onReject } = props;
  if (!show) return null;

  const targetData = violation || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <ViolationViewContent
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

export { ViewViolationsModal };
