import React from 'react';
import './Table.css';

function HomeownerEmergencyTable({ title, reports, loading, formatDateTime, statusMap }) {
  if (loading) {
    return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">{title || "Homeowner Emergency"}</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table" style={{ tableLayout: 'fixed', width: '100%' }}>
          <tbody>
            <tr>
              <td colSpan="4" className="vt-empty-row">
                <div className="vt-loading-state">
                  <div className="vt-spinner"></div>
                  <span>Loading emergency reports...</span>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

  if (!reports || reports.length === 0) {
    return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">{title || "Homeowner Emergency"}</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table" style={{ tableLayout: 'fixed', width: '100%' }}>
          <tbody>
            <tr>
              <td colSpan="4" className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No emergency records filed</p>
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
        <h3 className="vt-section-title">{title || "Homeowner Emergency"}</h3>
      </div>
      {/* Desktop Table View */}
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table" style={{ tableLayout: 'fixed', width: '100%' }}>
          <thead>
            <tr>
              <th style={{ width: '22%', textAlign: 'center' }}>Date & Time</th>
              <th style={{ width: '38%', textAlign: 'center' }}>Incident Details</th>
              <th style={{ width: '22%', textAlign: 'center' }}>Location</th>
              <th style={{ width: '18%', textAlign: 'center' }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => {
              const rawStatus = (report.status || 'pending').toLowerCase();
              const statusClass = rawStatus === 'resolved' ? 'vt-status-paid paid' :
                                  rawStatus === 'active' ? 'vt-status-rejected rejected' :
                                  rawStatus === 'acknowledged' ? 'vt-status-unpaid acknowledged' : 'vt-status-pending pending';

              const statusLabel = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);

              return (
                <tr key={report.id}>
                  <td className="vt-cell-date" style={{ textAlign: 'center' }}>{formatDateTime(report.submittedAt || report.createdAt)}</td>
                  <td className="vt-cell-title" style={{ textAlign: 'center', wordBreak: 'break-word' }}>
                    <strong style={{ display: 'block' }}>{report.title}</strong>
                    {report.description && <p className="vt-table-desc" style={{ textAlign: 'center', margin: '4px 0 0' }}>{report.description}</p>}
                  </td>
                  <td className="vt-cell-loc" style={{ textAlign: 'center', wordBreak: 'break-word' }}>{report.location || '-'}</td>
                  <td style={{ textAlign: 'center' }}>
                    <span className={`vt-status-badge ${statusClass}`}>
                      {statusLabel}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Mobile Stackable Cards */}
      <div className="vt-mobile-cards">
        {reports.map((report) => {
          const rawStatus = (report.status || 'pending').toLowerCase();
          const statusClass = rawStatus === 'resolved' ? 'vt-status-paid paid' :
                              rawStatus === 'active' ? 'vt-status-rejected rejected' :
                              rawStatus === 'acknowledged' ? 'vt-status-unpaid acknowledged' : 'vt-status-pending pending';
          const statusLabel = rawStatus.charAt(0).toUpperCase() + rawStatus.slice(1);

          return (
            <div key={report.id} className="vt-mobile-card">
              <div className="vt-card-header">
                <div className="vt-card-date">{formatDateTime(report.submittedAt || report.createdAt)}</div>
                <div className="vt-card-status">
                  <span className={`vt-status-badge ${statusClass}`}>{statusLabel}</span>
                </div>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{report.title}</strong>
                {report.description && <p className="vt-card-desc">{report.description}</p>}
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                  <span className="vt-card-label">Location</span>
                  <span className="vt-card-val">{report.location || '-'}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default HomeownerEmergencyTable;
