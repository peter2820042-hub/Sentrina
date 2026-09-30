import React from 'react';
import './ViolationReportsTable.css';
import Button from '../buttons/Button';

function ViolationReportsTable({ reports, formatDate, getViolationTypeColor, statusClass, onView }) {
  if (!reports || reports.length === 0) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Reported Violations</h3>
        </div>
        <div className="vt-table-container">
          <table className="vt-table">
            <tbody>
              <tr>
                <td colSpan={9} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No Reports Found</p>
                      <p className="vt-empty-message">There are no violation reports matching your filters.</p>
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
        <h3 className="vt-section-title">Reported Violations</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table">
          <thead>
            <tr>
              <th>Ref No.</th>
              <th>Resident Name</th>
              <th>Block</th>
              <th>Lot</th>
              <th>Violation Type</th>
              <th>Incident Date</th>
              <th>Status</th>
              <th>Date Reported</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => {
              const isPending = report.status === 'pending';
              const typeColor = getViolationTypeColor(report.violation_type) || { bg: '#eff6ff', text: '#1d4ed8' };
              return (
                <tr key={report.id} className={!isPending ? 'row-resolved' : ''}>
                  <td>
                    <span className="vt-ref-number" style={{fontFamily:'monospace', color:'#64748b'}}>{report.reference_number || `VR - ${report.id}`}</span>
                  </td>
                  <td>{report.resident_name || '-'}</td>
                  <td>{report.block || '-'}</td>
                  <td>{report.lot_number || '-'}</td>
                  <td>
                    <span className="vt-type-badge" style={{ backgroundColor: typeColor.bg, color: typeColor.text }}>
                      {report.violation_type}
                    </span>
                  </td>
                  <td>{formatDate(report.incident_date)}</td>
                  <td>
                    <span className={`vt-status-badge ${statusClass(report.status)}`}>
                      {report.status}
                    </span>
                  </td>
                  <td>{formatDate(report.created_at)}</td>
                  <td>
                    <div className="vt-actions">
                      <Button
                        item={report}
                        onView={() => onView(report)}
                        showView={true}
                        viewLabel="View"
                        variant="violation"
                      />
                    </div>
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

export default ViolationReportsTable;
