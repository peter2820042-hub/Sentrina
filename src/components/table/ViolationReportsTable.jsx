import React from 'react';
import './Table.css';
import Button from '../buttons/Button';

function ViolationReportsTable({ 
  reports = [], 
  loading = false, 
  error = null, 
  formatDate, 
  getViolationTypeColor, 
  statusClass, 
  onView,
  onDelete 
}) {
  if (error) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Reported Violations</h3>
        </div>
        <div className="vt-table-container">
          <div className="vt-error-state">
            <p>{error}</p>
            <button className="vt-retry-btn" onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Reported Violations</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table">
          {!loading && reports.length > 0 && (
            <thead>
              <tr>
                <th>Ref No.</th>
                <th>Resident Name</th>
                <th>Lot / Block</th>
                <th>Violation Type</th>
                <th>Incident Date</th>
                <th>Status</th>
                <th>Date Reported</th>
                <th>Actions</th>
              </tr>
            </thead>
          )}
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading violation reports...</span>
                  </div>
                </td>
              </tr>
            ) : reports.length === 0 ? (
              <tr>
                <td colSpan={8} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No Reports Found</p>
                      <p className="vt-empty-message">There are no violation reports matching your filters.</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              reports
                .filter((report) => (report.status || '').toLowerCase() !== 'approved')
                .map((report) => {
                const isPending = report.status === 'pending';
                const typeColor = getViolationTypeColor(report.violation_type) || { bg: '#eff6ff', text: '#1d4ed8' };
                return (
                  <tr key={report.id} className={!isPending ? 'row-resolved' : ''}>
                    <td>
                      <span className="vt-ref-number">{report.reference_number || `VR - ${String(report.id).padStart(2, '0')}`}</span>
                    </td>
                    <td>{report.resident_name || '-'}</td>
                    <td>{report.lot_number || '-'} / {report.block || '-'}</td>
                    <td>
                      <span className="vt-type-badge" style={{ backgroundColor: typeColor.bg, color: typeColor.text }}>
                        {report.violation_type}
                      </span>
                    </td>
                    <td>{formatDate(report.incident_date)}</td>
                    <td>
                      <span className={`vt-status-badge ${statusClass(report.status)}`}>
                        {(report.status || 'pending').toLowerCase()}
                      </span>
                    </td>
                    <td>{formatDate(report.created_at)}</td>
                    <td className="vt-actions-cell">
                      <Button
                        item={report}
                        onView={onView ? () => onView(report) : undefined}
                        showView={!!onView}
                        viewLabel={isPending ? "Review" : "View"}
                        onDelete={onDelete ? () => onDelete(report) : undefined}
                        showDelete={!!onDelete}
                        variant="violation"
                      />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default ViolationReportsTable;
