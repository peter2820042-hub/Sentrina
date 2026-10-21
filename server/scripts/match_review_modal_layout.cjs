const fs = require('fs');

let s = fs.readFileSync('src/components/modals/UnifiedReviewModal.jsx', 'utf8');

const startIdx = s.indexOf('function ReviewViolationContent({ report, loading, onClose, onSubmit, showToast }) {');
const endIdx = s.indexOf('// =============================================================\n// MAIN UNIFIED REVIEW MODAL EXPORT');

if (startIdx === -1 || endIdx === -1) {
  console.error('Could not find ReviewViolationContent range');
  process.exit(1);
}

const matchedReviewViolationContent = `function ReviewViolationContent({ report, loading, onClose, onSubmit, showToast }) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [action, setAction] = useState('approve'); // 'approve' | 'reject'
  const [submitting, setSubmitting] = useState(false);
  const [penalty, setPenalty] = useState('');

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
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

  const status = (report.status || 'pending').toLowerCase();
  const isApproved = status.includes('verified') || status.includes('actioned') || status === 'approved';
  const isRejected = status.includes('dismissed') || status.includes('rejected');
  const isPending = !isApproved && !isRejected;

  const handleActionSubmit = async (selectedAction) => {
    if (selectedAction === 'reject' && !reviewNotes.trim()) {
      showToast('error', 'Please provide review notes before rejecting / dismissing.');
      return;
    }
    
    setAction(selectedAction);
    setSubmitting(true);
    try {
      await onSubmit(report.id, selectedAction, reviewNotes, penalty);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <div className="vvm-header">
        <div className="vvm-header-info">
          <div className="vvm-title-badge">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="12" height="12">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span>Violation Incident &amp; Review</span>
          </div>
          <h3 className="vvm-title">{report.violation_type || 'Review Violation Report'}</h3>
          <div className="vvm-ref-wrapper">
            <span className="vvm-ref-label">Ref ID:</span>
            <span className="vvm-ref-value">{report.reference_number || \`VR-\${report.id}\`}</span>
          </div>
        </div>
      </div>

      <div className="vvm-body">
        {/* Top Highlight Box: Identical to Review Emergency */}
        <div className="vvm-alert-box">
          <div>
            <span className="vvm-fine-label">Reported Category</span>
            <div className="vvm-fine-amount" style={{ textTransform: 'capitalize', color: '#0B2239' }}>
              {report.violation_type || 'Community Infraction'}
            </div>
          </div>
          <div className={\`vvm-status-pill \${isApproved ? 'vvm-status-resolved' : isRejected ? 'vvm-status-rejected' : 'vvm-status-unpaid'}\`}>
            <span className="vvm-status-dot"></span>
            {isApproved ? 'Verified & Actioned' : isRejected ? 'Dismissed / Rejected' : 'Pending Verification'}
          </div>
        </div>

        {/* 2-Column Sections Grid: Identical to Review Emergency */}
        <div className="vvm-sections-grid">
          <div className="vvm-card">
            <div className="vvm-card-header">
              <span>Report Information</span>
            </div>
            <div className="vvm-card-body">
              <div className="vvm-data-row">
                <span className="vvm-label">Offender</span>
                <span className="vvm-value highlight">{report.resident_name || 'Resident'}</span>
              </div>
              <div className="vvm-data-row">
                <span className="vvm-label">Location</span>
                <span className="vvm-value">Block {report.block || '-'}, Lot {report.lot_number || '-'}</span>
              </div>
              <div className="vvm-data-row">
                <span className="vvm-label">Privacy Shield</span>
                <span className="vvm-value" style={{ color: '#059669', fontWeight: 600 }}>Reporter Protected</span>
              </div>
            </div>
          </div>

          <div className="vvm-card">
            <div className="vvm-card-header">
              <span>Incident Timeline</span>
            </div>
            <div className="vvm-card-body">
              <div className="vvm-data-row">
                <span className="vvm-label">Incident Date</span>
                <span className="vvm-value">{formatDate(report.incident_date || report.created_at)}</span>
              </div>
              <div className="vvm-data-row">
                <span className="vvm-label">Reviewed At</span>
                <span className="vvm-value">{report.reviewed_at ? formatDate(report.reviewed_at) : 'Pending Review'}</span>
              </div>
              <div className="vvm-data-row">
                <span className="vvm-label">Status</span>
                <span className="vvm-value" style={{ textTransform: 'capitalize' }}>{report.status || 'Pending'}</span>
              </div>
            </div>
          </div>

          {/* Description Section */}
          <div className="vvm-card vvm-card-full">
            <div className="vvm-card-header">
              <span>Incident Description &amp; Details</span>
            </div>
            <div className="vvm-card-body">
              <p className="vvm-description">{report.description || 'No detailed narrative provided by the reporter.'}</p>
            </div>
          </div>

          {/* Photo Evidence Section */}
          {report.image && (
            <div className="vvm-card vvm-card-full">
              <div className="vvm-card-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Photo Evidence / Proof</span>
                <a
                  href={report.image}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '11.5px', fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}
                >
                  Open in New Tab ↗
                </a>
              </div>
              <div className="vvm-card-body" style={{ display: 'flex', justifyContent: 'center', background: '#f8fafc', padding: '16px' }}>
                <img
                  src={report.image}
                  alt="Incident Evidence"
                  style={{
                    maxHeight: '220px',
                    maxWidth: '100%',
                    objectFit: 'contain',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1'
                  }}
                />
              </div>
            </div>
          )}

          {/* Review Decision & Notes */}
          <div className="vvm-card vvm-card-full">
            <div className="vvm-card-header">
              <span>Review Assessment &amp; Directive</span>
            </div>
            <div className="vvm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <button
                  type="button"
                  onClick={() => setAction('approve')}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: action === 'approve' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    background: action === 'approve' ? '#2563eb' : '#ffffff',
                    color: action === 'approve' ? '#ffffff' : '#334155',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <polyline points="20 6 9 17 4 12"></polyline>
                  </svg>
                  Approve &amp; Issue Citation
                </button>

                <button
                  type="button"
                  onClick={() => setAction('reject')}
                  style={{
                    padding: '10px 14px',
                    borderRadius: '8px',
                    border: action === 'reject' ? '2px solid #dc2626' : '1px solid #cbd5e1',
                    background: action === 'reject' ? '#dc2626' : '#ffffff',
                    color: action === 'reject' ? '#ffffff' : '#334155',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18"></line>
                    <line x1="6" y1="6" x2="18" y2="18"></line>
                  </svg>
                  Dismiss / Reject Report
                </button>
              </div>

              {action === 'approve' && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="vvm-label">Penalty Amount (₱)</span>
                    <span style={{ fontSize: '11px', color: '#64748b' }}>Leave blank for dynamic matrix</span>
                  </div>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    placeholder="Auto-calculated (Minor: ₱0 / ₱500 / ₱1000 | Major: ₱5000)"
                    value={penalty}
                    onChange={(e) => setPenalty(e.target.value)}
                    disabled={submitting || loading}
                    style={{
                      width: '100%',
                      padding: '8px 12px',
                      borderRadius: '8px',
                      border: '1px solid #cbd5e1',
                      fontSize: '13.5px',
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      fontWeight: 600
                    }}
                  />
                </div>
              )}

              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className="vvm-label">
                  Review Notes {action === 'reject' ? <span style={{ color: '#dc2626' }}>* (Required Reason)</span> : <span style={{ color: '#64748b', textTransform: 'none' }}>(Optional Remarks)</span>}
                </span>
                <textarea
                  style={{
                    width: '100%',
                    minHeight: '75px',
                    padding: '8px 12px',
                    borderRadius: '8px',
                    border: '1px solid #cbd5e1',
                    fontSize: '13.5px',
                    color: '#0f172a',
                    resize: 'vertical'
                  }}
                  placeholder={action === 'reject' ? "Provide reason for dismissing report..." : "Optional remarks for homeowner..."}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  disabled={submitting || loading}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Identical Footer Layout matching Review Emergency */}
      <div className="vvm-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
        <button type="button" className="vvm-btn secondary" onClick={onClose} disabled={submitting || loading}>
          Cancel
        </button>

        <div style={{ display: 'flex', gap: '8px', flex: '1 1 auto', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          {action === 'reject' ? (
            <button
              type="button"
              className="vvm-btn reject-btn"
              style={{ background: '#dc2626', borderColor: '#b91c1c', color: '#ffffff', minWidth: '130px' }}
              disabled={submitting || loading}
              onClick={() => handleActionSubmit('reject')}
            >
              {submitting ? 'Dismissing...' : 'Reject Report'}
            </button>
          ) : (
            <button
              type="button"
              className="vvm-btn primary"
              style={{ background: '#2563eb', borderColor: '#1d4ed8', color: '#ffffff', minWidth: '150px' }}
              disabled={submitting || loading}
              onClick={() => handleActionSubmit('approve')}
            >
              {submitting ? 'Approving...' : 'Approve & Issue Citation'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
`;

s = s.substring(0, startIdx) + matchedReviewViolationContent + s.substring(endIdx);
fs.writeFileSync('src/components/modals/UnifiedReviewModal.jsx', s, 'utf8');
console.log('SUCCESS: ReviewViolationContent now matches ReviewEmergency modal layout exactly!');

