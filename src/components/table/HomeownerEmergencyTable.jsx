import React from 'react';
import './HomeownerEmergencyTable.css';

function HomeownerEmergencyTable({ reports, loading, formatDateTime, statusMap, priorityOptions }) {
  if (loading) {
    return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Homeowner Emergency</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table">
          <tbody>
            <tr>
              <td colSpan="5" className="vt-empty-row">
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
        <h3 className="vt-section-title">Homeowner Emergency</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table">
          <tbody>
            <tr>
              <td colSpan="5" className="vt-empty-row">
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
        <h3 className="vt-section-title">Homeowner Emergency</h3>
      </div>
      <div className="vt-table-container">
      <table className="vt-table">
        <thead>
          <tr>
            <th>Date & Time</th>
            <th>Incident Title</th>
            <th>Location</th>
            <th>Priority</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {reports.map((report) => {
            const statusInfo = statusMap[report.status] || {
              label: report.status || 'Pending',
              badgeClass: 'vt-status-pending',
            };
            const priorityObj = priorityOptions.find((p) => p.value === report.priority) || {
              label: report.priority || 'Medium',
              badgeClass: 'vt-status-pending',
            };

            // Map old em-badge to standard vt-badge
            const priorityClass = priorityObj.badgeClass.includes('critical') ? 'vt-status-rejected' : 
                                  priorityObj.badgeClass.includes('high') ? 'vt-status-unpaid' : 
                                  priorityObj.badgeClass.includes('low') ? 'vt-status-paid' : 'vt-status-pending';

            const statusClass = statusInfo.badgeClass.includes('resolved') ? 'vt-status-paid' : 
                                statusInfo.badgeClass.includes('active') ? 'vt-status-rejected' : 
                                statusInfo.badgeClass.includes('acknowledged') ? 'vt-status-unpaid' : 'vt-status-pending';

            return (
              <tr key={report.id}>
                <td className="vt-cell-date" style={{fontWeight:500}}>{formatDateTime(report.submittedAt || report.createdAt)}</td>
                <td className="vt-cell-title">
                  <strong style={{color:'#0f172a'}}>{report.title}</strong>
                  {report.description && <p className="vt-table-desc" style={{margin:'4px 0 0 0', fontSize:'13px', color:'#64748b'}}>{report.description}</p>}
                </td>
                <td className="vt-cell-loc">{report.location || '-'}</td>
                <td>
                  <span className={`vt-status-badge ${priorityClass}`}>
                    {priorityObj.label}
                  </span>
                </td>
                <td>
                  <span className={`vt-status-badge ${statusClass}`}>
                    {statusInfo.label}
                  </span>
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

export default HomeownerEmergencyTable;
