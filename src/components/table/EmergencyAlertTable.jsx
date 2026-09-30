import React from 'react';

function EmergencyAlertTable({ type = 'active', alerts = [], loading = false, formatDateTime, onAcknowledge, onResolve, priorityOptions, statusMap }) {
  if (loading) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Emergency Alert</h3>
        </div>
        <div className="vt-table-container">
          <table className="vt-table">
            <tbody>
              <tr>
                <td colSpan="6" className="vt-empty-row">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading alerts...</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (!alerts || alerts.length === 0) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Emergency Alert</h3>
        </div>
        <div className="vt-table-container">
          <table className="vt-table">
            <tbody>
              <tr>
                <td colSpan="6" className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">{type === 'active' ? 'No active emergencies' : 'No past records'}</p>
                      {type === 'active' && <p className="vt-empty-message">Community vicinity is all clear.</p>}
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Emergency Alert</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table">
          <thead>
            <tr>
              <th>Date & Time</th>
              <th>Incident Details</th>
              <th>Location</th>
              <th>Priority</th>
              <th>Reported By</th>
              <th>{type === 'active' ? 'Actions' : 'Status'}</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => {
              const priorityObj = priorityOptions.find((p) => p.value === alert.priority) || {
                label: alert.priority || 'Medium',
                badgeClass: 'vt-status-pending',
              };
              
              let statusInfo = null;
              if (type === 'resolved') {
                 statusInfo = statusMap[alert.status] || {
                   label: alert.status || 'Resolved',
                   badgeClass: 'vt-status-paid',
                 };
              }

              return (
                <tr key={alert.id} className={type === 'active' ? 'ga-active-row' : ''}>
                  <td className="ga-cell-date" style={{fontWeight:500}}>{formatDateTime(alert.alertedAt || alert.createdAt)}</td>
                  <td className="ga-cell-title">
                    <strong style={{color:'#0f172a'}}>{alert.title}</strong>
                    {alert.description && <p className="vt-table-desc" style={{margin:'4px 0 0 0', fontSize:'13px', color:'#64748b'}}>{alert.description}</p>}
                  </td>
                  <td className="ga-cell-loc">{alert.location || '-'}</td>
                  <td>
                    <span className={`vt-status-badge ${priorityObj.badgeClass}`}>
                      {priorityObj.label}
                    </span>
                  </td>
                  <td className="ga-cell-reporter">{alert.alertedBy || 'Resident'}</td>
                  <td>
                    {type === 'active' ? (
                      <div className="ga-action-buttons" style={{display:'flex', gap:'8px'}}>
                        {alert.status !== 'acknowledged' && (
                          <button
                            type="button"
                            className="vt-action-btn"
                            style={{padding:'4px 10px', borderRadius:'6px', background:'#eff6ff', color:'#1d4ed8', border:'none', cursor:'pointer', fontWeight:'600'}}
                            onClick={() => onAcknowledge(alert.id)}
                          >
                            Acknowledge
                          </button>
                        )}
                        <button
                          type="button"
                          className="vt-action-btn"
                          style={{padding:'4px 10px', borderRadius:'6px', background:'#f0fdf4', color:'#16a34a', border:'none', cursor:'pointer', fontWeight:'600'}}
                          onClick={() => onResolve(alert.id)}
                        >
                          Resolve
                        </button>
                      </div>
                    ) : (
                      <span className={`vt-status-badge ${statusInfo.badgeClass}`}>
                        {statusInfo.label}
                      </span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default EmergencyAlertTable;
