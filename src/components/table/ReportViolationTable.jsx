import React from 'react';
import './Table.css';

function ReportViolationTable({ pageData, formatCurrency, formatDate, loading = false }) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Violations & Penalties</h3>
      </div>
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table">
          {!loading && pageData.length > 0 && (
            <thead>
              <tr>
                <th>Ticket No.</th>
                <th>Block / Lot</th>
                <th>Resident Name</th>
                <th>Violation Type</th>
                <th>Date Issued</th>
                <th>Penalty Fine</th>
                <th>Status</th>
              </tr>
            </thead>
          )}
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={7} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading violations...</span>
                  </div>
                </td>
              </tr>
            ) : pageData.length === 0 ? (
              <tr>
                <td colSpan={7} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No violations found</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((v) => (
                <tr key={v.id}>
                  <td><strong>VIO-{v.id}</strong></td>
                  <td>
                    {v.block && v.lotNumber
                      ? `Blk ${v.block}, Lot ${v.lotNumber}`
                      : v.block
                      ? `Blk ${v.block}`
                      : v.lotNumber
                      ? `Lot ${v.lotNumber}`
                      : '-'}
                  </td>
                  <td>{v.residentName}</td>
                  <td><span className="vt-type-badge">{v.violationType}</span></td>
                  <td>{formatDate(v.dateIssued)}</td>
                  <td className="vt-amount">
                    {Number(v.penalty) > 0 ? formatCurrency(v.penalty) : 'Warning'}
                  </td>
                  <td>
                    <span className={`vt-status-badge ${v.status?.toLowerCase()}`}>
                      {v.status || 'Pending'}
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
              <span>Loading violations...</span>
            </div>
          </div>
        ) : pageData.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">No violations found</p>
              </div>
            </div>
          </div>
        ) : (
          pageData.map((v) => (
            <div key={`mob-rv-${v.id}`} className="vt-mobile-card">
              <div className="vt-card-header">
                <span className="vt-ref-number">VIO-{v.id}</span>
                <span className={`vt-status-badge ${v.status?.toLowerCase()}`}>
                  {v.status || 'Pending'}
                </span>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{v.residentName || '-'}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {v.block && v.lotNumber
                    ? `Blk ${v.block}, Lot ${v.lotNumber}`
                    : v.block
                    ? `Blk ${v.block}`
                    : v.lotNumber
                    ? `Lot ${v.lotNumber}`
                    : '-'}
                </span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Violation Type</span>
                  <span className="vt-card-val"><span className="vt-type-badge">{v.violationType}</span></span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Penalty Fine</span>
                  <span className="vt-card-val vt-amount">
                    {Number(v.penalty) > 0 ? formatCurrency(v.penalty) : 'Warning'}
                  </span>
                </div>
                <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                  <span className="vt-card-label">Date Issued</span>
                  <span className="vt-card-val">{formatDate(v.dateIssued)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default ReportViolationTable;
