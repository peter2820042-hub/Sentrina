import React, { useState } from 'react';
import './ViewReportedViolationModal.css';
import './FigmaCitationForm.css';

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

function ReportedViolationViewContent({ data: report, formatDateFn, onClose }) {
  const [copied, setCopied] = useState(false);
  const status = (report?.status || 'pending').toLowerCase();

  const handleCopyRef = (ref) => {
    if (!ref) return;
    navigator.clipboard.writeText(ref);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const isApproved = status.includes('verified') || status.includes('actioned') || status === 'approved';
  const isRejected = status.includes('dismissed') || status.includes('rejected');

  const stampClass = isApproved
    ? 'figma-stamp-paid'
    : isRejected
    ? 'figma-stamp-unpaid'
    : 'figma-stamp-warning';

  const stampText = isApproved
    ? 'APPROVED & ACTIONED'
    : isRejected
    ? 'DISMISSED / REJECTED'
    : 'UNDER VERIFICATION';

  const refNumber = report?.reference_number || (report?.id ? `VR-${report.id}` : '');

  return (
    <>
      {/* 1. Header: Top bar with formal document title, reference pill, and close icon */}
      <header className="figma-citation-header">
        <div className="figma-header-left">
          <span className="figma-doc-title">Citizen Incident Report</span>
          {refNumber && (
            <button
              type="button"
              className="figma-ref-pill"
              onClick={() => handleCopyRef(refNumber)}
              title="Click to copy reference"
            >
              REF: {refNumber}
              {copied && <span style={{ marginLeft: '4px', color: '#16A34A', fontWeight: 800 }}>✓ Copied</span>}
            </button>
          )}
        </div>
        {onClose && (
          <button
            type="button"
            className="figma-close-btn"
            onClick={onClose}
            aria-label="Close"
            title="Close modal"
          >
            ✕
          </button>
        )}
      </header>

      {/* 2. Sub-Header: Prominent Violation Title + Official Solid Stamp Badge */}
      <div className="figma-subheader">
        <h2 className="figma-violation-title">{report?.violation_type || 'Reported Incident'}</h2>
        <span className={`figma-stamp-badge ${stampClass}`}>
          {stampText}
        </span>
      </div>

      <main className="figma-citation-body">
        {/* SECTION 1: Incident & Target Location Details */}
        <div>
          <div className="figma-section-title">Section 1: Incident &amp; Unit Details</div>
          <div className="figma-grid-2x2">
            <div className="figma-form-field">
              <span className="figma-field-label">Reported Resident / Offender</span>
              <div className="figma-field-box">{report?.resident_name || 'Resident'}</div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Target Location (Block &amp; Lot)</span>
              <div className="figma-field-box">Block {report?.block || '-'}, Lot {report?.lot_number || '-'}</div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Date of Incident</span>
              <div className="figma-field-box">{formatDateFn(report?.incident_date)}</div>
            </div>

            <div className="figma-form-field">
              <span className="figma-field-label">Date Filed by Resident</span>
              <div className="figma-field-box">{formatDateFn(report?.created_at)}</div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Incident Narrative */}
        <div>
          <div className="figma-section-title">Section 2: Incident Narrative</div>
          <div className="figma-textarea-box" style={{ minHeight: '80px', lineHeight: '1.5' }}>
            {report?.description || 'No detailed incident description provided in the report.'}
          </div>
        </div>

        {/* SECTION 3: Photographic Proof & Review Remarks */}
        <div>
          <div className="figma-section-title">Section 3: Photographic Evidence &amp; HOA Action</div>
          <div className="figma-split-evidence">
            {/* Left: Framed Photographic Evidence */}
            <div className="figma-evidence-thumbnail">
              {report?.image ? (
                <a href={report.image} target="_blank" rel="noreferrer" title="Click to view full image">
                  <img src={report.image} alt="Photographic Proof" style={{ cursor: 'pointer' }} />
                </a>
              ) : (
                <div className="figma-evidence-empty">No photographic evidence attached.</div>
              )}
            </div>

            {/* Right: HOA Review Notes / Action Audit */}
            <div className="figma-textarea-box" style={{ height: '100%', minHeight: '140px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, textTransform: 'uppercase', color: '#64748B' }}>
                HOA Governance Remarks
              </span>
              <div style={{ fontSize: '0.84rem', color: '#334155', flex: 1, lineHeight: '1.45' }}>
                {report?.review_notes ? (
                  report.review_notes
                ) : isApproved ? (
                  'Report verified by HOA staff and approved into an official violation citation.'
                ) : isRejected ? (
                  'Report dismissed after evaluation.'
                ) : (
                  'Citizen report is under active verification by security and administrative staff.'
                )}
              </div>
              {report?.reviewed_at && (
                <div style={{ fontSize: '0.78rem', color: '#475569', fontWeight: 600, borderTop: '1px solid #e2e8f0', paddingTop: '6px' }}>
                  Reviewed on: {formatDateFn(report.reviewed_at)}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>


    </>
  );
}

export default function ViewReportedViolationModal(props) {
  const { show, onClose, report, data, formatDate } = props;
  if (!show) return null;

  const targetData = report || data;
  const formatDateFn = formatDate || formatDateDefault;

  return (
    <div className="figma-citation-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="figma-citation-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <ReportedViolationViewContent
          data={targetData}
          formatDateFn={formatDateFn}
          onClose={onClose}
        />
      </div>
    </div>
  );
}

export { ViewReportedViolationModal };
