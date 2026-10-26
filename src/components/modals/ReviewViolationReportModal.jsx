import React, { useState, useMemo } from 'react';
import './ReviewViolationReportModal.css';
import './SolidFormModal.css';

function ReviewViolationContent({ report, loading, onClose, onSubmit, showToast, violationsHistory = [] }) {
  const [reviewNotes, setReviewNotes] = useState('');
  const [action, setAction] = useState('approve'); // 'approve' | 'reject'
  const [submitting, setSubmitting] = useState(false);
  const [penalty, setPenalty] = useState('0');
  const [offenseTier, setOffenseTier] = useState(1);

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

  // Check history for reported unit & violation type
  const priorRecords = useMemo(() => {
    if (!report?.block || !report?.lot_number || !report?.violation_type) return [];
    return (violationsHistory || []).filter(v =>
      String(v.block) === String(report.block) &&
      String(v.lotNumber) === String(report.lot_number) &&
      String(v.violationType || '').toLowerCase() === String(report.violation_type || '').toLowerCase()
    );
  }, [report, violationsHistory]);

  const priorCount = priorRecords.length;

  const handleSelectTier = (tier) => {
    setOffenseTier(tier);
    if (tier === 1) setPenalty('0');
    else if (tier === 2) setPenalty('500');
    else if (tier === 3) setPenalty('1000');
    else if (tier === 4) setPenalty('2000');
  };

  const status = (report.status || 'pending').toLowerCase();
  const isApproved = status.includes('verified') || status.includes('actioned') || status === 'approved';
  const isRejected = status.includes('dismissed') || status.includes('rejected');
  const isPending = !isApproved && !isRejected;

  const handleActionSubmit = async (selectedAction) => {
    if (selectedAction === 'reject' && !reviewNotes.trim()) {
      if (showToast) showToast('error', 'Please provide review notes before rejecting / dismissing.');
      return;
    }
    
    setAction(selectedAction);
    setSubmitting(true);
    try {
      await onSubmit(report.id, selectedAction, reviewNotes, penalty, offenseTier);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <header className="vvm-header vfm-header">
        <div className="vvm-header-info">
          <h3 className="vvm-title">{report.violation_type || 'Review Violation Report'}</h3>
          <div className="vvm-ref-wrapper">
            <span className="vvm-ref-label">Ref ID:</span>
            <span className="vvm-ref-value">{report.reference_number || `VR-${report.id}`}</span>
          </div>
        </div>
      </header>

      <main className="vvm-body vfm-main">
        {/* Continuous Solid Form Fields */}
        <div className="solid-form-grid">
          <div className="solid-form-field">
            <span className="solid-form-label">Reported Unit Location</span>
            <div className="solid-form-value" style={{ fontWeight: 700, color: '#0f172a' }}>
              Block {report.block}, Lot {report.lot_number}
            </div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Resident Accused</span>
            <div className="solid-form-value">{report.resident_name || 'Resident'}</div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Incident Date</span>
            <div className="solid-form-value">{formatDate(report.incident_date || report.created_at)}</div>
          </div>

          <div className="solid-form-field">
            <span className="solid-form-label">Review Status</span>
            <div className="solid-form-value" style={{ textTransform: 'capitalize' }}>{report.status || 'Pending'}</div>
          </div>

          <div className="solid-form-field solid-form-full">
            <span className="solid-form-label">Incident Description</span>
            <div className="solid-form-textarea">{report.description || 'No detailed narrative provided by the reporter.'}</div>
          </div>

          {/* Photo Evidence */}
          {report.image && (
            <div className="solid-form-field solid-form-full solid-evidence-preview">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="solid-form-label">Photo Evidence</span>
                <a
                  href={report.image}
                  target="_blank"
                  rel="noreferrer"
                  style={{ fontSize: '11.5px', fontWeight: 700, color: '#2563eb', textDecoration: 'none' }}
                >
                  Open Original ↗
                </a>
              </div>
              <img src={report.image} alt="Incident Evidence" />
            </div>
          )}
        </div>

        {/* Offense History Banner */}
        {action === 'approve' && (
          <div style={{
            background: priorCount === 0 ? '#f0fdf4' : priorCount === 1 ? '#fefce8' : '#fef2f2',
            border: `1px solid ${priorCount === 0 ? '#bbf7d0' : priorCount === 1 ? '#fef08a' : '#fecaca'}`,
            borderRadius: '8px',
            padding: '10px 12px',
            marginTop: '14px',
            display: 'flex',
            flexDirection: 'column',
            gap: '4px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: priorCount === 0 ? '#166534' : priorCount === 1 ? '#854d0e' : '#991b1b' }}>
                Unit Infraction History: Block {report.block}, Lot {report.lot_number}
              </span>
              <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', background: '#fff' }}>
                {priorCount} prior {report.violation_type} offense{priorCount === 1 ? '' : 's'}
              </span>
            </div>
            <span style={{ fontSize: '11.5px', color: '#475569' }}>
              {priorCount === 0
                ? 'No previous offense recorded. Recommended tier: 1st Offense (Warning).'
                : priorCount === 1
                ? 'Unit has 1 previous offense. Recommended tier: 2nd Offense (₱500).'
                : `Unit has ${priorCount} previous offenses. Recommended tier: 3rd Offense (₱1,000 + Hearing Notice).`}
            </span>
          </div>
        )}

        {/* Review Action Controls */}
        <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
            <button
              type="button"
              className={`vvm-review-choice ${action === 'approve' ? 'is-selected is-approve' : ''}`}
              onClick={() => setAction('approve')}
            >
              Approve &amp; Issue Citation
            </button>

            <button
              type="button"
              className={`vvm-review-choice ${action === 'reject' ? 'is-selected is-reject' : ''}`}
              onClick={() => setAction('reject')}
            >
              Dismiss / Reject Report
            </button>
          </div>

          {action === 'approve' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {/* Offense Tier Selection Buttons */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <span className="vvm-label">Select Offense Tier</span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px' }}>
                  <button
                    type="button"
                    onClick={() => handleSelectTier(1)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: offenseTier === 1 ? '2px solid #2563eb' : '1px solid #cbd5e1',
                      background: offenseTier === 1 ? '#eff6ff' : '#ffffff',
                      color: offenseTier === 1 ? '#1d4ed8' : '#334155',
                      fontWeight: offenseTier === 1 ? 700 : 500,
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px'
                    }}
                  >
                    <span>1st Offense</span>
                    <span style={{ fontSize: '10px', color: offenseTier === 1 ? '#2563eb' : '#64748b' }}>Warning (₱0)</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTier(2)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: offenseTier === 2 ? '2px solid #d97706' : '1px solid #cbd5e1',
                      background: offenseTier === 2 ? '#fefce8' : '#ffffff',
                      color: offenseTier === 2 ? '#b45309' : '#334155',
                      fontWeight: offenseTier === 2 ? 700 : 500,
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px'
                    }}
                  >
                    <span>2nd Offense</span>
                    <span style={{ fontSize: '10px', color: offenseTier === 2 ? '#d97706' : '#64748b' }}>₱500</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTier(3)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: offenseTier === 3 ? '2px solid #dc2626' : '1px solid #cbd5e1',
                      background: offenseTier === 3 ? '#fef2f2' : '#ffffff',
                      color: offenseTier === 3 ? '#b91c1c' : '#334155',
                      fontWeight: offenseTier === 3 ? 700 : 500,
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px'
                    }}
                  >
                    <span>3rd Offense</span>
                    <span style={{ fontSize: '10px', color: offenseTier === 3 ? '#dc2626' : '#64748b' }}>₱1,000</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => handleSelectTier(4)}
                    style={{
                      padding: '8px 4px',
                      borderRadius: '6px',
                      border: offenseTier >= 4 ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                      background: offenseTier >= 4 ? '#f5f3ff' : '#ffffff',
                      color: offenseTier >= 4 ? '#6d28d9' : '#334155',
                      fontWeight: offenseTier >= 4 ? 700 : 500,
                      fontSize: '11px',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      gap: '2px'
                    }}
                  >
                    <span>Custom</span>
                    <span style={{ fontSize: '10px', color: offenseTier >= 4 ? '#7c3aed' : '#64748b' }}>Custom ₱</span>
                  </button>
                </div>
              </div>

              {/* Penalty Amount Input */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="vvm-label">Manual Penalty Amount (₱)</span>
                  <span style={{ fontSize: '11px', color: '#64748b' }}>Enter 0 for Warning Notice</span>
                </div>
                <input
                  className="vvm-review-input"
                  type="number"
                  min="0"
                  step="1"
                  placeholder="0.00 (Enter 0 for Warning, or specify fine amount)"
                  value={penalty}
                  onChange={(e) => setPenalty(e.target.value)}
                  disabled={submitting || loading}
                />
              </div>
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
            <span className="vvm-label">
              Review Notes {action === 'reject' ? <span style={{ color: '#dc2626' }}>* (Required Reason)</span> : <span style={{ color: '#64748b', textTransform: 'none' }}>(Optional Remarks)</span>}
            </span>
            <textarea
              className="vvm-review-input vvm-review-notes"
              placeholder={action === 'reject' ? "Provide reason for dismissing report..." : "Optional remarks for homeowner..."}
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              disabled={submitting || loading}
            />
          </div>
        </div>
      </main>

      <footer className="vvm-footer vfm-footer">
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
      </footer>
    </>
  );
}

export default function ReviewViolationReportModal(props) {
  const { show, onClose, ...rest } = props;
  if (!show) return null;
  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <ReviewViolationContent onClose={onClose} {...rest} />
      </div>
    </div>
  );
}

export { ReviewViolationReportModal };
