const fs = require('fs');

let s = fs.readFileSync('src/components/modals/UnifiedReviewModal.jsx', 'utf8');

const startIdx = s.indexOf('function ReviewViolationContent({ report, loading, onClose, onSubmit, showToast }) {');
const endIdx = s.indexOf('// =============================================================\n// MAIN UNIFIED REVIEW MODAL EXPORT');

if (startIdx === -1 || endIdx === -1) {
  console.error('Could not find ReviewViolationContent range');
  process.exit(1);
}

const newReviewViolationContent = `function ReviewViolationContent({ report, loading, onClose, onSubmit, showToast }) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [action, setAction] = useState('approve'); // 'approve' | 'reject'
  const [submitting, setSubmitting] = useState(false);
  const [penalty, setPenalty] = useState('');

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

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

  const isPending = (report.status || 'pending').toLowerCase() === 'pending';

  return (
    <>
      {/* Premium Corporate Navy Header */}
      <div className="vbm-header" style={{
        background: 'linear-gradient(135deg, #0B2239 0%, #17365d 100%)',
        padding: '24px 28px',
        borderTopLeftRadius: '16px',
        borderTopRightRadius: '16px',
        position: 'relative',
        color: '#ffffff'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '4px 10px',
              borderRadius: '20px',
              background: 'rgba(255, 255, 255, 0.15)',
              border: '1px solid rgba(255, 255, 255, 0.25)',
              fontSize: '11px',
              fontWeight: 700,
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
              color: '#ffffff',
              marginBottom: '10px'
            }}>
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
              </svg>
              <span>HOA Incident Verification</span>
            </div>
            
            <h3 style={{
              margin: '0 0 6px 0',
              fontSize: '22px',
              fontWeight: 800,
              color: '#ffffff',
              letterSpacing: '-0.02em'
            }}>
              {report.violation_type || 'Reported Violation'}
            </h3>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', fontSize: '13px', color: '#94a3b8' }}>
              <span style={{ fontFamily: 'monospace', fontWeight: 700, color: '#f1f5f9' }}>
                Ref: {report.reference_number || \`VR-\${String(report.id).padStart(2, '0')}\`}
              </span>
              <span>•</span>
              <span style={{
                padding: '2px 8px',
                borderRadius: '6px',
                fontSize: '11.5px',
                fontWeight: 700,
                background: isPending ? 'rgba(245, 158, 11, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                color: isPending ? '#fbbf24' : '#34d399',
                border: \`1px solid \${isPending ? 'rgba(245, 158, 11, 0.3)' : 'rgba(16, 185, 129, 0.3)'}\`
              }}>
                {isPending ? 'Pending Verification' : report.status}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            style={{
              background: 'rgba(255, 255, 255, 0.1)',
              border: 'none',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              cursor: 'pointer',
              transition: 'background 0.15s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.2)'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(255, 255, 255, 0.1)'; }}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>
      </div>

      <div className="vbm-body" style={{ padding: '24px 28px', maxHeight: 'calc(85vh - 120px)', overflowY: 'auto' }}>
        {/* Incident Summary Info Card */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '12px',
          background: '#f8fafc',
          padding: '16px 18px',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          marginBottom: '20px'
        }}>
          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Reported Offender
            </span>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#0B2239', marginTop: '2px' }}>
              {report.resident_name || 'Resident'}
            </div>
          </div>

          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Location / Property
            </span>
            <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a', marginTop: '2px' }}>
              Block {report.block || '-'}, Lot {report.lot_number || '-'}
            </div>
          </div>

          <div>
            <span style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Incident Date
            </span>
            <div style={{ fontSize: '14px', fontWeight: 600, color: '#334155', marginTop: '2px' }}>
              {formatDate(report.incident_date || report.created_at)}
            </div>
          </div>
        </div>

        {/* 2-Column Split: Evidence & Incident Description */}
        <div style={{ display: 'grid', gridTemplateColumns: report.image ? '1.2fr 1fr' : '1fr', gap: '18px', marginBottom: '20px' }}>
          {/* Left: Description */}
          <div style={{
            background: '#ffffff',
            borderRadius: '12px',
            border: '1px solid #e2e8f0',
            padding: '16px',
            display: 'flex',
            flexDirection: 'column'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2.5">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
                <line x1="16" y1="13" x2="8" y2="13"></line>
                <line x1="16" y1="17" x2="8" y2="17"></line>
              </svg>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#0B2239', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                Incident Description &amp; Details
              </span>
            </div>

            <div style={{
              background: '#f8fafc',
              padding: '12px 14px',
              borderRadius: '8px',
              border: '1px solid #f1f5f9',
              fontSize: '13.5px',
              lineHeight: '1.6',
              color: '#334155',
              flex: 1,
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-word'
            }}>
              {report.description || 'No detailed narrative provided by the reporter.'}
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '10px', fontSize: '11.5px', color: '#64748b' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"></rect>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"></path>
              </svg>
              <span>Privacy Shield Active: Reporter identity remains protected.</span>
            </div>
          </div>

          {/* Right: Photographic Evidence */}
          {report.image && (
            <div style={{
              background: '#ffffff',
              borderRadius: '12px',
              border: '1px solid #e2e8f0',
              padding: '16px',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '12px', fontWeight: 700, color: '#0B2239', textTransform: 'uppercase', letterSpacing: '0.03em' }}>
                  Photo Evidence
                </span>
                <a
                  href={report.image}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '11.5px', fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}
                >
                  View Full ↗
                </a>
              </div>

              <div style={{
                background: '#f8fafc',
                borderRadius: '8px',
                border: '1px solid #f1f5f9',
                padding: '8px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                flex: 1,
                minHeight: '160px'
              }}>
                <img
                  src={report.image}
                  alt="Incident Evidence"
                  style={{
                    maxHeight: '190px',
                    maxWidth: '100%',
                    objectFit: 'contain',
                    borderRadius: '6px',
                    boxShadow: '0 2px 8px rgba(0,0,0,0.06)'
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Action Decision Selector: Solid Red vs Solid Blue / Green */}
        <div style={{
          background: '#ffffff',
          borderRadius: '12px',
          border: '1px solid #e2e8f0',
          padding: '18px 20px',
          marginBottom: '20px'
        }}>
          <span style={{ fontSize: '12px', fontWeight: 800, color: '#0B2239', textTransform: 'uppercase', letterSpacing: '0.04em', display: 'block', marginBottom: '12px' }}>
            Verification Decision
          </span>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <button
              type="button"
              onClick={() => setAction('approve')}
              style={{
                padding: '12px 16px',
                borderRadius: '10px',
                border: action === 'approve' ? '2px solid #2563eb' : '1px solid #cbd5e1',
                background: action === 'approve' ? '#2563eb' : '#ffffff',
                color: action === 'approve' ? '#ffffff' : '#334155',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.15s ease',
                boxShadow: action === 'approve' ? '0 4px 14px rgba(37, 99, 235, 0.25)' : 'none'
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <polyline points="20 6 9 17 4 12"></polyline>
              </svg>
              <span>Approve &amp; Issue Citation</span>
            </button>

            <button
              type="button"
              onClick={() => setAction('reject')}
              style={{
                padding: '12px 16px',
                borderRadius: '10px',
                border: action === 'reject' ? '2px solid #dc2626' : '1px solid #cbd5e1',
                background: action === 'reject' ? '#dc2626' : '#ffffff',
                color: action === 'reject' ? '#ffffff' : '#334155',
                fontWeight: 700,
                fontSize: '13.5px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                transition: 'all 0.15s ease',
                boxShadow: action === 'reject' ? '0 4px 14px rgba(220, 38, 38, 0.25)' : 'none'
              }}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
              <span>Dismiss / Reject Report</span>
            </button>
          </div>

          {action === 'approve' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '14px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#0B2239', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Penalty Fee Amount (₱)
                </label>
                <span style={{ fontSize: '11px', color: '#64748b' }}>
                  Leave blank for Dynamic Matrix auto-calculation
                </span>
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
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: '1px solid #cbd5e1',
                  fontSize: '14px',
                  backgroundColor: '#ffffff',
                  color: '#0f172a',
                  fontWeight: 600
                }}
              />
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <label style={{ fontSize: '11.5px', fontWeight: 700, color: '#0B2239', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Official Review Notes {action === 'reject' ? <span style={{ color: '#dc2626' }}>* (Mandatory Reason)</span> : <span style={{ color: '#64748b', textTransform: 'none' }}>(Optional Remarks for Homeowner)</span>}
            </label>
            <textarea
              style={{
                width: '100%',
                minHeight: '80px',
                padding: '10px 14px',
                borderRadius: '8px',
                border: '1px solid #cbd5e1',
                fontSize: '13.5px',
                color: '#0f172a',
                resize: 'vertical',
                lineHeight: '1.5'
              }}
              placeholder={action === 'reject' ? "State clearly why this report was dismissed (e.g. Insufficient photo evidence, unit number mistyped)..." : "Add any official notes or directives to the offender/reporter..."}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              disabled={submitting || loading}
            />
          </div>
        </div>

        {/* Modal Bottom Action Buttons: Solid Colors, Aligned, Side-by-Side */}
        <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', alignItems: 'center' }}>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || loading}
            style={{
              padding: '10px 20px',
              borderRadius: '8px',
              border: '1px solid #cbd5e1',
              background: '#ffffff',
              color: '#334155',
              fontSize: '13.5px',
              fontWeight: 700,
              cursor: 'pointer',
              height: '42px',
              transition: 'all 0.15s ease'
            }}
            onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; }}
            onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; }}
          >
            Cancel
          </button>

          {action === 'reject' ? (
            <button
              type="button"
              onClick={() => handleActionSubmit('reject')}
              disabled={submitting || loading}
              style={{
                padding: '10px 24px',
                borderRadius: '8px',
                border: '1px solid #b91c1c',
                background: '#dc2626',
                color: '#ffffff',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
                height: '42px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(220, 38, 38, 0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#b91c1c'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = '#dc2626'; }}
            >
              {submitting ? 'Dismissing Report...' : 'Confirm Dismissal'}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => handleActionSubmit('approve')}
              disabled={submitting || loading}
              style={{
                padding: '10px 24px',
                borderRadius: '8px',
                border: '1px solid #1d4ed8',
                background: '#2563eb',
                color: '#ffffff',
                fontSize: '13.5px',
                fontWeight: 700,
                cursor: 'pointer',
                height: '42px',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(37, 99, 235, 0.25)',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
              onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
            >
              {submitting ? 'Approving & Issuing Citation...' : 'Approve & Issue Citation'}
            </button>
          )}
        </div>
      </div>
    </>
  );
}
`;

s = s.substring(0, startIdx) + newReviewViolationContent + s.substring(endIdx);
fs.writeFileSync('src/components/modals/UnifiedReviewModal.jsx', s, 'utf8');
console.log('SUCCESS: ReviewViolationContent updated with modern enterprise design!');

