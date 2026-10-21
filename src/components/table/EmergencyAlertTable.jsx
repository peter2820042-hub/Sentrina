import React from 'react';
import Button from '../buttons/Button';
import './Table.css';

function EmergencyAlertTable({
  type = 'active',
  alerts = [],
  loading = false,
  formatDateTime,
  onReview,
  onView,
  onDelete,
  onRestore,
  isArchiveMode = false,
  priorityOptions,
  statusMap,
  title = 'Emergency Alert',
  recordCount,
  actionHeader
}) {
  if (loading) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <h3 className="vt-section-title">{title}</h3>
            {recordCount !== undefined && (
              <span className="ga-record-count">Showing <strong>{alerts.length}</strong> of <strong>{recordCount}</strong> {isArchiveMode ? 'archived emergencies' : 'emergency incidents'}</span>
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
                Showing <strong>{alerts.length}</strong> of <strong>{recordCount}</strong> {isArchiveMode ? 'archived emergencies' : 'emergency incidents'}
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
              Showing <strong>{alerts.length}</strong> of <strong>{recordCount}</strong> {isArchiveMode ? 'archived emergencies' : 'emergency incidents'}
            </span>
          )}
        </div>
        {actionHeader && <div>{actionHeader}</div>}
      </div>
      {/* Desktop Table View */}
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table" style={{ tableLayout: 'fixed', width: '100%' }}>
          <thead>
            <tr>
              <th style={{ width: '15%', textAlign: 'center', padding: '8px 10px' }}>Date &amp; Time</th>
              <th style={{ width: '30%', textAlign: 'center', padding: '8px 10px' }}>Incident Details</th>
              <th style={{ width: '16%', textAlign: 'center', padding: '8px 10px' }}>Location</th>
              <th style={{ width: '13%', textAlign: 'center', padding: '8px 10px' }}>Reported By</th>
              <th style={{ width: '10%', textAlign: 'center', padding: '8px 10px' }}>Status</th>
              <th style={{ width: '16%', textAlign: 'center', padding: '8px 10px' }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {alerts.map((alert) => {
              return (
                <tr key={alert.id} className={alert.status === 'active' || alert.status === 'pending' ? 'ga-active-row' : ''}>
                  <td className="ga-cell-date" style={{ textAlign: 'center', padding: '8px 10px', whiteSpace: 'nowrap', fontSize: '12px' }}>
                    {formatDateTime(alert.alertedAt || alert.createdAt)}
                  </td>
                  <td className="ga-cell-title" style={{ textAlign: 'center', padding: '8px 10px', wordBreak: 'break-word' }}>
                    <strong style={{ display: 'block', fontSize: '13px' }}>{alert.title}</strong>
                    {alert.description && (
                      <p className="vt-table-desc" style={{ textAlign: 'center', margin: '2px 0 0', fontSize: '11.5px', color: '#64748b', lineHeight: '1.35' }}>
                        {alert.description}
                      </p>
                    )}
                  </td>
                  <td className="ga-cell-loc" style={{ textAlign: 'center', padding: '8px 10px', wordBreak: 'break-word', fontSize: '12.5px' }}>
                    {alert.location || '-'}
                  </td>
                  <td className="ga-cell-reporter" style={{ textAlign: 'center', padding: '8px 10px', fontSize: '12.5px' }}>
                    {alert.alertedBy || 'Resident'}
                  </td>
                  <td style={{ textAlign: 'center', padding: '8px 6px' }}>
                    {alert.status === 'resolved' ? (
                      <span className="vt-status-badge vt-status-paid paid" style={{ padding: '3px 8px', fontSize: '11px' }}>
                        Resolved
                      </span>
                    ) : alert.status === 'acknowledged' ? (
                      <span className="vt-status-badge vt-status-unpaid acknowledged" style={{ padding: '3px 8px', fontSize: '11px' }}>
                        Acknowledged
                      </span>
                    ) : (
                      <span className="vt-status-badge vt-status-rejected active" style={{ padding: '3px 8px', fontSize: '11px' }}>
                        Active
                      </span>
                    )}
                  </td>
                  <td style={{ textAlign: 'center', padding: '8px 10px' }}>
                    <Button
                      showReview={!isArchiveMode && alert.status !== 'resolved'}
                      onReview={() => onReview && onReview(alert)}
                      showView={isArchiveMode || alert.status === 'resolved'}
                      onView={() => onView && onView(alert)}
                      showDelete={!isArchiveMode}
                      deleteLabel="Remove"
                      onDelete={() => onDelete && onDelete(alert)}
                      showRestore={isArchiveMode}
                      restoreLabel="Restore"
                      onRestore={() => onRestore && onRestore(alert)}
                      item={alert}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile-First Stackable Card List */}
      <div className="vt-mobile-cards">
        {alerts.map((alert) => (
          <div
            key={alert.id}
            className={`vt-mobile-card ${alert.status === 'active' || alert.status === 'pending' ? 'vt-card-active' : ''}`}
          >
            <div className="vt-card-header">
              <div className="vt-card-date">
                {formatDateTime(alert.alertedAt || alert.createdAt)}
              </div>
              <div className="vt-card-status">
                {alert.status === 'resolved' ? (
                  <span className="vt-status-badge vt-status-paid paid">Resolved</span>
                ) : alert.status === 'acknowledged' ? (
                  <span className="vt-status-badge vt-status-unpaid acknowledged">Acknowledged</span>
                ) : (
                  <span className="vt-status-badge vt-status-rejected active">Active</span>
                )}
              </div>
            </div>

            <div className="vt-card-title-wrap">
              <strong className="vt-card-title">{alert.title}</strong>
              {alert.description && (
                <p className="vt-card-desc">{alert.description}</p>
              )}
            </div>

            <div className="vt-card-grid">
              <div className="vt-card-item">
                <span className="vt-card-label">Location</span>
                <span className="vt-card-val">{alert.location || '-'}</span>
              </div>
              <div className="vt-card-item">
                <span className="vt-card-label">Reported By</span>
                <span className="vt-card-val">{alert.alertedBy || 'Resident'}</span>
              </div>
            </div>

            <div className="vt-card-actions">
              <Button
                showReview={!isArchiveMode && alert.status !== 'resolved'}
                onReview={() => onReview && onReview(alert)}
                showView={isArchiveMode || alert.status === 'resolved'}
                onView={() => onView && onView(alert)}
                showDelete={!isArchiveMode}
                deleteLabel="Remove"
                onDelete={() => onDelete && onDelete(alert)}
                showRestore={isArchiveMode}
                restoreLabel="Restore"
                onRestore={() => onRestore && onRestore(alert)}
                item={alert}
              />
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}

export default EmergencyAlertTable;
