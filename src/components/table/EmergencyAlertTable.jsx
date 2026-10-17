import React from 'react';
import Button from '../buttons/Button';
import './Table.css';

function EmergencyAlertTable({ type = 'active', alerts = [], loading = false, formatDateTime, onAcknowledge, onResolve, priorityOptions, statusMap, title = 'Emergency Alert', recordCount, actionHeader }) {
  if (loading) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 className="vt-section-title">{title}</h3>
            {recordCount !== undefined && (
              <span className="ga-record-count">{recordCount} past record{recordCount !== 1 ? 's' : ''}</span>
            )}
          </div>
          {actionHeader && <div>{actionHeader}</div>}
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
        <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 className="vt-section-title">{title}</h3>
            {recordCount !== undefined && (
              <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>
                {recordCount} past record{recordCount !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          {actionHeader && <div>{actionHeader}</div>}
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
      <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <h3 className="vt-section-title">{title}</h3>
          {recordCount !== undefined && (
            <span style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>
              {recordCount} past record{recordCount !== 1 ? 's' : ''}
            </span>
          )}
        </div>
        {actionHeader && <div>{actionHeader}</div>}
      </div>
      <div className="vt-table-container">
        <table className="vt-table" style={{ tableLayout: 'fixed', width: '100%' }}>
          <thead>
            <tr>
              <th style={{ width: '20%', textAlign: 'center' }}>Date & Time</th>
              <th style={{ width: '32%', textAlign: 'center' }}>Incident Details</th>
              <th style={{ width: '18%', textAlign: 'center' }}>Location</th>
              <th style={{ width: '15%', textAlign: 'center' }}>Reported By</th>
              <th style={{ width: '15%', textAlign: 'center' }}>{type === 'active' ? 'Actions' : 'Status'}</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => {
              let statusInfo = null;
              if (type === 'resolved') {
                 statusInfo = statusMap[alert.status] || {
                   label: alert.status || 'Resolved',
                   badgeClass: 'vt-status-paid',
                 };
              }

              return (
                <tr key={alert.id} className={type === 'active' ? 'ga-active-row' : ''}>
                  <td className="ga-cell-date" style={{ textAlign: 'center' }}>{formatDateTime(alert.alertedAt || alert.createdAt)}</td>
                  <td className="ga-cell-title" style={{ textAlign: 'center', wordBreak: 'break-word' }}>
                    <strong style={{ display: 'block' }}>{alert.title}</strong>
                    {alert.description && <p className="vt-table-desc" style={{ textAlign: 'center', margin: '4px 0 0' }}>{alert.description}</p>}
                  </td>
                  <td className="ga-cell-loc" style={{ textAlign: 'center', wordBreak: 'break-word' }}>{alert.location || '-'}</td>
                  <td className="ga-cell-reporter" style={{ textAlign: 'center' }}>{alert.alertedBy || 'Resident'}</td>
                  <td style={{ textAlign: 'center' }}>
                    {alert.status === 'resolved' ? (
                      <span className="vt-status-badge vt-status-paid paid">
                        Resolved
                      </span>
                    ) : alert.status === 'acknowledged' ? (
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}>
                        <span className="vt-status-badge vt-status-unpaid acknowledged">
                          Acknowledged
                        </span>
                        <Button
                          showResolve={true}
                          onResolve={() => onResolve(alert.id)}
                          item={alert}
                        />
                      </div>
                    ) : (
                      <Button
                        showAcknowledge={true}
                        showResolve={true}
                        onAcknowledge={() => onAcknowledge(alert.id)}
                        onResolve={() => onResolve(alert.id)}
                        item={alert}
                      />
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
