import React from 'react';
import './Table.css';

function ReportResidentTable({ pageData, loading = false }) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Homeowners Master List</h3>
      </div>
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table">
          {!loading && pageData.length > 0 && (
            <thead>
              <tr>
                <th>Resident ID</th>
                <th>Full Name</th>
                <th>Block / Lot</th>
                <th>Contact No.</th>
                <th>Email Address</th>
                <th>Account Status</th>
              </tr>
            </thead>
          )}
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={6} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading residents...</span>
                  </div>
                </td>
              </tr>
            ) : pageData.length === 0 ? (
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
                  <td>
                    {r.block && r.lotNumber
                      ? `Blk ${r.block}, Lot ${r.lotNumber}`
                      : r.block
                      ? `Blk ${r.block}`
                      : r.lotNumber
                      ? `Lot ${r.lotNumber}`
                      : '-'}
                  </td>
                  <td>{r.phone || '-'}</td>
                  <td>{r.email || '-'}</td>
                  <td>
                    <span className="vt-status-badge vt-status-paid">
                      Active
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stackable Cards View */}
      <div className="vt-mobile-cards">
        {loading ? (
          <div className="vt-mobile-card">
            <div className="vt-loading-state">
              <div className="vt-spinner"></div>
              <span>Loading residents...</span>
            </div>
          </div>
        ) : pageData.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">No residents found</p>
              </div>
            </div>
          </div>
        ) : (
          pageData.map((r) => (
            <div key={`mob-rr-${r.id}`} className="vt-mobile-card">
              <div className="vt-card-header">
                <span className="vt-ref-number">RES-{r.id}</span>
                <span className="vt-status-badge vt-status-paid">Active</span>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{r.fullName || '-'}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {r.block && r.lotNumber
                    ? `Blk ${r.block}, Lot ${r.lotNumber}`
                    : r.block
                    ? `Blk ${r.block}`
                    : r.lotNumber
                    ? `Lot ${r.lotNumber}`
                    : '-'}
                </span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Contact No.</span>
                  <span className="vt-card-val">{r.phone || '-'}</span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Email</span>
                  <span className="vt-card-val">{r.email || '-'}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default ReportResidentTable;
