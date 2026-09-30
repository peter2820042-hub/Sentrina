import React from 'react';
import './Table.css';

function GuardIncidentTable({
  incidents = [],
  loading = false,
  onRespond,
  onResolve,
  title = 'Incidents',
  showHeader = true,
}) {
  const getSeverityBadge = (severity) => {
    const map = {
      'low': 'sev-low',
      'medium': 'sev-medium',
      'high': 'sev-high',
      'critical': 'sev-critical',
    };
    return map[severity?.toLowerCase()] || 'sev-low';
  };

  const getStatusBadge = (status) => {
    const map = {
      'pending': 'status-pending',
      'dispatched': 'status-dispatched',
      'resolved': 'status-resolved',
    };
    return map[status?.toLowerCase()] || 'status-default';
  };

  return (
    <section className="vt-table-section">
      {showHeader && (
        <div className="vt-section-header">
          <h3 className="vt-section-title">{title}</h3>
        </div>
      )}
      <div className="vt-table-container">
      <table className="vt-table">
        <colgroup>
          <col style={{ width: '18%' }} />
          <col style={{ width: '10%' }} />
          <col style={{ width: '13%' }} />
          <col style={{ width: '12%' }} />
          <col style={{ width: '22%' }} />
          <col style={{ width: '13%' }} />
          <col style={{ width: '12%' }} />
        </colgroup>
        <thead>
          <tr>
            <th>Title</th>
            <th>Type</th>
            <th>Severity</th>
            <th>Location</th>
            <th>Description</th>
            <th>Reported</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={7} className="vt-loading-cell">
                <div className="vt-loading-state">
                  <div className="vt-spinner"></div>
                  <span>Loading incidents...</span>
                </div>
              </td>
            </tr>
          ) : incidents.length === 0 ? (
            <tr>
              <td colSpan={7} className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No incidents found</p>
                  </div>
                </div>
              </td>
            </tr>
          ) : (
            incidents.map((incident) => (
              <tr key={incident.id}>
                <td className="vt-title-cell">
                  <span className="vt-title">{incident.title || '-'}</span>
                </td>
                <td>{incident.type || 'N/A'}</td>
                <td>
                  <span className={`vt-status-badge ${getSeverityBadge(incident.severity)}`}>
                    {(incident.severity || 'low').toUpperCase()}
                  </span>
                </td>
                <td className="vt-location-cell">{incident.location || '—'}</td>
                <td className="vt-desc-cell">{incident.description?.substring(0, 60) || '—'}</td>
                <td className="vt-timecell">{incident.reportedAt || '—'}</td>
                <td>
                  <span className={`vt-status-badge ${getStatusBadge(incident.status)}`}>
                    {(incident.status || 'pending').charAt(0).toUpperCase() + (incident.status || 'pending').slice(1)}
                  </span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
      {!loading && incidents.length > 0 && (
        <div className="vt-actions-bar">
          {incidents.filter(i => i.status === 'pending').length > 0 && onRespond && (
            <span className="vt-action-hint">Use individual dispatch buttons for pending items</span>
          )}
          {incidents.filter(i => i.status === 'dispatched').length > 0 && onResolve && (
            <span className="vt-action-hint">Use individual resolve buttons for dispatched items</span>
          )}
        </div>
      )}
    </div>
    </section>
  );
}

export default GuardIncidentTable;
