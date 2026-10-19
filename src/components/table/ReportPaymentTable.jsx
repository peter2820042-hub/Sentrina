import React from 'react';
import './Table.css';

function ReportPaymentTable({ pageData, formatCurrency, formatDate, loading = false }) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Collections & Cashflow</h3>
      </div>
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table">
          {!loading && pageData.length > 0 && (
            <thead>
              <tr>
                <th>Transaction ID</th>
                <th>Block / Lot</th>
                <th>Resident Name</th>
                <th>Bill Ref</th>
                <th>Method</th>
                <th>Payment Date</th>
                <th>Amount Paid</th>
                <th>Status</th>
              </tr>
            </thead>
          )}
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading payments...</span>
                  </div>
                </td>
              </tr>
            ) : pageData.length === 0 ? (
              <tr>
                <td colSpan={8} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No payments found</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              pageData.map((p) => (
                <tr key={p.id}>
                  <td><strong>PAY-{p.id}</strong></td>
                  <td>
                    {p.block && p.lotNumber
                      ? `Blk ${p.block}, Lot ${p.lotNumber}`
                      : p.block
                      ? `Blk ${p.block}`
                      : p.lotNumber
                      ? `Lot ${p.lotNumber}`
                      : '-'}
                  </td>
                  <td>{p.residentName}</td>
                  <td>{p.billReference || '-'}</td>
                  <td><span className="vt-type-badge">{p.paymentMethod}</span></td>
                  <td>{formatDate(p.paymentDate)}</td>
                  <td className="vt-amount">
                    {p.feeAmount > 0 ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                        <span style={{ fontWeight: '700', color: '#0f172a' }}>
                          {formatCurrency(p.amount || p.netAmount)}
                        </span>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          Total: <span style={{ textDecoration: 'line-through' }}>{formatCurrency(p.grossAmount)}</span>
                        </span>
                        <span style={{ fontSize: '10.5px', color: '#dc2626', fontWeight: '500' }}>
                          - {formatCurrency(p.feeAmount)} fee <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>(12% VAT incl.)</span>
                        </span>
                      </div>
                    ) : (
                      formatCurrency(p.amount)
                    )}
                  </td>
                  <td>
                    <span className={`vt-status-badge ${p.status?.toLowerCase()}`}>
                      {p.status || 'Pending'}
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
              <span>Loading payments...</span>
            </div>
          </div>
        ) : pageData.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">No payments found</p>
              </div>
            </div>
          </div>
        ) : (
          pageData.map((p) => (
            <div key={`mob-rp-${p.id}`} className="vt-mobile-card">
              <div className="vt-card-header">
                <span className="vt-ref-number">PAY-{p.id}</span>
                <span className={`vt-status-badge ${p.status?.toLowerCase()}`}>
                  {p.status || 'Pending'}
                </span>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{p.residentName || '-'}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {p.block && p.lotNumber
                    ? `Blk ${p.block}, Lot ${p.lotNumber}`
                    : p.block
                    ? `Blk ${p.block}`
                    : p.lotNumber
                    ? `Lot ${p.lotNumber}`
                    : '-'}
                </span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Bill Ref</span>
                  <span className="vt-card-val">{p.billReference || '-'}</span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Amount Paid</span>
                  <span className="vt-card-val vt-amount">{formatCurrency(p.amount || p.netAmount)}</span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Method</span>
                  <span className="vt-card-val"><span className="vt-type-badge">{p.paymentMethod}</span></span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Payment Date</span>
                  <span className="vt-card-val">{formatDate(p.paymentDate)}</span>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default ReportPaymentTable;
