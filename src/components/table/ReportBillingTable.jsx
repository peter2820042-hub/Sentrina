import React from 'react';
import './Table.css';

function ReportBillingTable({ pageData, formatCurrency, formatDate, loading = false }) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Billing Ledger</h3>
      </div>
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table">
          {!loading && pageData.length > 0 && (
            <thead>
              <tr>
                <th>Bill Reference</th>
                <th>Block / Lot</th>
                <th>Resident Name</th>
                <th>Bill Type</th>
                <th>Period</th>
                <th>Date Issued</th>
                <th>Due Date</th>
                <th>Amount</th>
                <th>Status</th>
              </tr>
            </thead>
          )}
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={9} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading bills...</span>
                  </div>
                </td>
              </tr>
            ) : pageData.length === 0 ? (
              <tr>
                <td colSpan={9} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No bills found</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.billReference || `BILL-${b.id}`}</strong></td>
                  <td>
                    {b.block && b.lotNumber
                      ? `Blk ${b.block}, Lot ${b.lotNumber}`
                      : b.block
                      ? `Blk ${b.block}`
                      : b.lotNumber
                      ? `Lot ${b.lotNumber}`
                      : '-'}
                  </td>
                  <td>{b.residentName}</td>
                  <td><span className="vt-type-badge">{b.billType}</span></td>
                  <td>{b.billingPeriod || '-'}</td>
                  <td>{formatDate(b.dateIssued || b.issueDate)}</td>
                  <td>{formatDate(b.dueDate)}</td>
                  <td className="vt-amount">{formatCurrency(b.amount)}</td>
                  <td>
                    <span className={`vt-status-badge ${b.status?.toLowerCase()}`}>
                      {b.status || 'Pending'}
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
              <span>Loading bills...</span>
            </div>
          </div>
        ) : pageData.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">No bills found</p>
              </div>
            </div>
          </div>
        ) : (
          pageData.map((b) => (
            <div key={`mob-rb-${b.id}`} className="vt-mobile-card">
              <div className="vt-card-header">
                <span className="vt-ref-number">{b.billReference || `BILL-${b.id}`}</span>
                <span className={`vt-status-badge ${b.status?.toLowerCase()}`}>
                  {b.status || 'Pending'}
                </span>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{b.residentName || '-'}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {b.block && b.lotNumber
                    ? `Blk ${b.block}, Lot ${b.lotNumber}`
                    : b.block
                    ? `Blk ${b.block}`
                    : b.lotNumber
                    ? `Lot ${b.lotNumber}`
                    : '-'}
                </span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Bill Type</span>
                  <span className="vt-card-val"><span className="vt-type-badge">{b.billType}</span></span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Amount</span>
                  <span className="vt-card-val vt-amount">{formatCurrency(b.amount)}</span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Date Issued</span>
                  <span className="vt-card-val">{formatDate(b.dateIssued || b.issueDate)}</span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Due Date</span>
                  <span className="vt-card-val">{formatDate(b.dueDate)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default ReportBillingTable;
