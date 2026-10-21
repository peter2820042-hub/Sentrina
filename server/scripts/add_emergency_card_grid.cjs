const fs = require('fs');

let s = fs.readFileSync('src/components/cards/OperationsCards.jsx', 'utf8');

const additionalCardGrid = `
// ============================================================
// EMERGENCY CARDS GRID (Unified Modern UI)
// ============================================================
export function EmergencyCardGrid({
  alerts = [],
  loading = false,
  formatDateTime,
  onReview,
  onView,
  onDelete,
  onRestore,
  showRestore = false,
  headerRight = null
}) {
  const getPriorityStyle = (priority) => {
    const p = (priority || 'medium').toLowerCase();
    switch (p) {
      case 'critical':
        return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'CRITICAL' };
      case 'high':
        return { bg: '#fff7ed', border: '#fed7aa', text: '#ea580c', label: 'HIGH' };
      case 'medium':
        return { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'MEDIUM' };
      case 'low':
      default:
        return { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a', label: 'LOW' };
    }
  };

  const getStatusStyle = (status) => {
    const s = (status || 'pending').toLowerCase();
    switch (s) {
      case 'resolved':
        return { bg: '#ecfdf5', border: '#a7f3d0', text: '#059669', label: '✓ RESOLVED' };
      case 'acknowledged':
        return { bg: '#eff6ff', border: '#bfdbfe', text: '#2563eb', label: 'ACKNOWLEDGED' };
      case 'active':
        return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'ACTIVE' };
      case 'pending':
      default:
        return { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'PENDING' };
    }
  };

  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">{showRestore ? 'Archived Emergency Incidents' : 'Emergency Alerts'}</h3>
        {headerRight && <div className="vt-section-right">{headerRight}</div>}
      </div>

      {alerts.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">{showRestore ? 'No Archived Emergencies' : 'No Emergency Incidents'}</h4>
          <p className="acc-empty-desc">{showRestore ? 'There are no archived emergency records.' : 'No active community emergencies or incidents recorded.'}</p>
        </div>
      ) : (
        <div className="bv-cards-grid">
          {alerts.map((alert) => {
            const pStyle = getPriorityStyle(alert.priority);
            const sStyle = getStatusStyle(alert.status);
            const lotInfo = alert.block && alert.lotNumber
              ? \`Blk \${alert.block}, Lot \${alert.lotNumber}\`
              : (alert.location || 'Location Unspecified');

            return (
              <div key={alert.id} className="bv-card" style={{ borderTop: \`3px solid \${pStyle.text}\` }}>
                <div>
                  <div className="bv-card-header">
                    <div className="bv-card-title-group">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: pStyle.bg, border: \`1px solid \${pStyle.border}\`, color: pStyle.text }}>
                          {pStyle.label}
                        </span>
                        <h4 className="bv-card-primary-title" title={alert.title || 'Emergency Incident'}>
                          {alert.title || 'Emergency Incident'}
                        </h4>
                      </div>
                      <p className="bv-card-sub">{lotInfo}</p>
                    </div>
                    <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '20px', background: sStyle.bg, border: \`1px solid \${sStyle.border}\`, color: sStyle.text, whiteSpace: 'nowrap' }}>
                      {sStyle.label}
                    </span>
                  </div>

                  <div className="bv-amount-box" style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', margin: '10px 0' }}>
                    <span className="bv-amount-label" style={{ fontSize: '11px', color: '#64748b' }}>Reported By</span>
                    <span className="bv-amount-value" style={{ fontSize: '14px', color: '#0B2239' }}>
                      {alert.alertedBy || alert.residentName || alert.fullName || 'Resident'}
                    </span>
                  </div>

                  <div className="bv-details-list">
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Date &amp; Time:</span>
                      <span className="bv-detail-val" style={{ fontWeight: 600 }}>
                        {formatDateTime ? formatDateTime(alert.alertedAt || alert.createdAt || alert.created_at) : (alert.alertedAt || alert.createdAt || '-')}
                      </span>
                    </div>
                    {alert.description && (
                      <div className="bv-detail-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '2px', background: '#f8fafc', padding: '8px 10px', borderRadius: '8px', border: '1px solid #f1f5f9', marginTop: '4px' }}>
                        <span className="bv-detail-lbl" style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Description:</span>
                        <span className="bv-detail-val" style={{ fontSize: '12.5px', color: '#334155', fontWeight: 500, lineHeight: '1.4', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                          {alert.description}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bv-card-footer">
                  {onReview && (
                    <button
                      type="button"
                      className="table-action-btn table-action-review-btn"
                      onClick={() => onReview(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#2563eb',
                        border: '1px solid #1d4ed8',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                    >
                      Review Incident
                    </button>
                  )}
                  {onView && (
                    <button
                      type="button"
                      className="table-action-btn table-action-view-btn"
                      onClick={() => onView(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#0B2239',
                        border: '1px solid #0B2239',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#1e3a5f'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#0B2239'; }}
                    >
                      View Details
                    </button>
                  )}
                  {onDelete && !showRestore && (
                    <button
                      type="button"
                      className="table-action-btn table-action-delete-btn"
                      onClick={() => onDelete(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#dc2626',
                        border: '1px solid #b91c1c',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#b91c1c'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#dc2626'; }}
                    >
                      Archive
                    </button>
                  )}
                  {onRestore && showRestore && (
                    <button
                      type="button"
                      className="table-action-btn table-action-restore-btn"
                      onClick={() => onRestore(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#10b981',
                        border: '1px solid #059669',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#059669'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#10b981'; }}
                    >
                      Restore
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
`;

if (!s.includes('export function EmergencyCardGrid')) {
  s += additionalCardGrid;
  fs.writeFileSync('src/components/cards/OperationsCards.jsx', s, 'utf8');
  console.log('SUCCESS: EmergencyCardGrid added to OperationsCards.jsx!');
} else {
  console.log('EmergencyCardGrid already exists');
}
