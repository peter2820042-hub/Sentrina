import React from 'react';
import './Table.css';
import Button from '../buttons/Button';

function HomeownerViolationsTable({ violations, error, formatDate, formatCurrency, onView, onReceipt }) {
  if (error) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Homeowner Violations</h3>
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
        <h3 className="vt-section-title">Homeowner Violations</h3>
      </div>
      <div className="vt-table-container vt-desktop-only">
      <table className="vt-table">
        {!violations || violations.length === 0 ? (
          <tbody>
            <tr>
              <td colSpan="7" className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No violation records</p>
                    <p className="vt-empty-message">Thank you for following community guidelines.</p>
                  </div>
                </div>
              </td>
            </tr>
          </tbody>
        ) : (
          <>
            <thead>
              <tr>
                <th>Ticket / Ref No.</th>
                <th>Violation Type</th>
                <th>Description</th>
                <th>Date Issued</th>
                <th>Penalty / Fine</th>
                <th>Status</th>
                <th style={{ textAlign: 'center' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {violations.map((v) => {
                const isPaidOrResolved = v.status?.toLowerCase() === 'resolved' || v.status?.toLowerCase() === 'paid';
                return (
                  <tr key={v.id} className={!isPaidOrResolved ? 'row-pending' : ''}>
                    <td className="vt-ref-cell">
                      <span className="vt-ref-number">{v.referenceNumber || `VIO-${v.id}`}</span>
                    </td>
                    <td>
                      <span className="vt-type-badge">{v.violationType}</span>
                    </td>
                    <td className="desc-cell" title={v.description}>
                      {v.description || 'No additional details provided'}
                    </td>
                    <td>{formatDate(v.dateIssued)}</td>
                    <td className="penalty-cell">
                      {Number(v.penalty) > 0 ? (
                        <span className="penalty-amount">{formatCurrency(v.penalty)}</span>
                      ) : (
                        <span className="penalty-amount warning">Warning Only</span>
                      )}
                    </td>
                    <td>
                      <span className={`vt-status-badge vt-status-${(v.status || 'pending').replace(' ', '_').toLowerCase()}`}>
                        {(v.status || 'Pending').replace('_', ' ')}
                      </span>
                    </td>
                    <td className="vt-actions-cell" style={{ textAlign: 'center', verticalAlign: 'middle' }}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto' }}>
                        {v.status?.toLowerCase() === 'paid' ? (
                          <button
                            type="button"
                            className="table-action-btn table-action-view-btn"
                            onClick={() => onReceipt ? onReceipt(v) : onView?.(v)}
                          >
                            View
                          </button>
                        ) : (
                          <Button
                            item={v}
                            showView={!!onView}
                            onView={() => onView(v)}
                            viewLabel="View"
                            variant="violation"
                          />
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </>
        )}
      </table>
    </div>

      {/* Mobile Stackable Cards View */}
      <div className="vt-mobile-cards">
        {!violations || violations.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">No violation records</p>
                <p className="vt-empty-message">Thank you for following community guidelines.</p>
              </div>
            </div>
          </div>
        ) : (
          violations.map((v) => (
            <div key={`mob-hv-${v.id}`} className="vt-mobile-card">
              <div className="vt-card-header">
                <span className="vt-ref-number">{v.referenceNumber || `VIO-${v.id}`}</span>
                <span className={`vt-status-badge vt-status-${(v.status || 'pending').replace(' ', '_').toLowerCase()}`}>
                  {(v.status || 'Pending').replace('_', ' ')}
                </span>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{v.violationType}</strong>
                <p className="vt-card-desc">{v.description || 'No additional details provided'}</p>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Date Issued</span>
                  <span className="vt-card-val">{formatDate(v.dateIssued)}</span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Penalty / Fine</span>
                  <span className="vt-card-val">
                    {Number(v.penalty) > 0 ? (
                      <span className="penalty-amount">{formatCurrency(v.penalty)}</span>
                    ) : (
                      <span className="penalty-amount warning">Warning Only</span>
                    )}
                  </span>
                </div>
              </div>

              <div className="vt-card-actions">
                {v.status?.toLowerCase() === 'paid' ? (
                  <button
                    type="button"
                    className="table-action-btn table-action-view-btn"
                    onClick={() => onReceipt ? onReceipt(v) : onView?.(v)}
                  >
                    View
                  </button>
                ) : (
                  <Button
                    item={v}
                    showView={!!onView}
                    onView={() => onView(v)}
                    viewLabel="View"
                    variant="violation"
                  />
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}

export default HomeownerViolationsTable;
