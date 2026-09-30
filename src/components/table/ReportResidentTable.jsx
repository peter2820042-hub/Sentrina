import React from 'react';
import './ViolationTable.css';

function ReportResidentTable({ pageData }) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Homeowners Master List</h3>
      </div>
      <div className="vt-table-container">
      <table className="vt-table">
        <thead>
          <tr>
            <th>Resident ID</th>
            <th>Full Name</th>
            <th>Lot / Block</th>
            <th>Contact No.</th>
            <th>Email Address</th>
            <th>Account Status</th>
          </tr>
        </thead>
        <tbody>
          {pageData.length === 0 ? (
            <tr>
              <td colSpan={6} className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No residents found</p>
                  </div>
                </div>
              </td>
            </tr>
          ) : (
            pageData.map((r) => (
              <tr key={r.id}>
                <td><strong>RES-{r.id}</strong></td>
                <td><strong>{r.fullName}</strong></td>
                <td>Lot {r.lotNumber}, Blk {r.block || '-'}</td>
                <td>{r.phone || '-'}</td>
                <td>{r.email || '-'}</td>
                <td>
                  <span className="vt-status-badge paid">Active</span>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
    </section>
  );
}

export default ReportResidentTable;
