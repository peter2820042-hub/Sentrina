import React, { useState } from 'react';
import './Table.css';
import Button from '../buttons/Button';

function SignedAccountsTable({
  accounts = [],
  loading = false,
  initialLoadDone = false,
  onApprove,
  onReject,
  onView,
  onRowClick,
  showActions = true,
  showHeader = true,
  error
}) {
  if (error) {
    return (
      <section className="vt-table-section">
        {showHeader && (
          <div className="vt-section-header">
            <h3 className="vt-section-title">Signed Accounts</h3>
          </div>
        )}
        <div className="vt-table-container">
          <div className="vt-error-state">
            <p>{error}</p>
            <button className="vt-retry-btn" onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      </section>
    );
  }

  const [selectedId, setSelectedId] = useState(null);

  const handleRowClick = (id) => {
    setSelectedId(prev => prev === id ? null : id);
    if (onRowClick) {
      onRowClick(selectedId === id ? null : accounts.find(a => a.id === id) || null);
    }
  };

  const showViewButton = !!onView;
  const colCount = showActions || showViewButton ? 6 : 5;

  return (
    <section className="vt-table-section">
      {showHeader && (
        <div className="vt-section-header">
          <h3 className="vt-section-title">Registered Homeowner Accounts</h3>
        </div>
      )}
      <div className="vt-table-container vt-desktop-only">
      <table className="vt-table">
        <colgroup>
          <col style={{ width: '26%' }} />
          <col style={{ width: '18%' }} />
          <col style={{ width: '20%' }} />
          <col style={{ width: '16%' }} />
          <col style={{ width: '14%' }} />
          {(showActions || showViewButton) && <col style={{ width: '14%' }} />}
        </colgroup>
        {!loading && accounts.length > 0 && (
        <thead>
          <tr>
            <th>Full Name</th>
            <th>Block / Lot</th>
            <th>Email</th>
            <th>Phone</th>
            <th>Status</th>
            {(showActions || showViewButton) && <th>Actions</th>}
          </tr>
        </thead>
        )}
        <tbody>
          {loading ? (
            <tr>
              <td colSpan={colCount} className="vt-loading-cell">
                <div className="vt-loading-state">
                  <div className="vt-spinner"></div>
                  <span>Loading signed accounts...</span>
                </div>
              </td>
            </tr>
          ) : !initialLoadDone ? (
            <tr>
              <td colSpan={colCount} className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No Signed Accounts Yet</p>
                    <p className="vt-empty-message">There are no signed accounts in the system yet.</p>
                  </div>
                </div>
              </td>
            </tr>
          ) : accounts.length === 0 ? (
            <tr>
              <td colSpan={colCount} className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No Signed Accounts Found</p>
                    <p className="vt-empty-message">There are no signed accounts matching your filters.</p>
                  </div>
                </div>
              </td>
            </tr>
          ) : (
            accounts.map((acc) => (
              <tr
                key={acc.id}
                onClick={() => handleRowClick(acc.id)}
                className={selectedId === acc.id ? 'sat-row-selected' : ''}
              >
                <td>{acc.fullName || '-'}</td>
                <td>
                  {acc.block && (acc.lotNumber || acc.lot_number)
                    ? `Blk ${acc.block}, Lot ${acc.lotNumber || acc.lot_number}`
                    : acc.block
                    ? `Blk ${acc.block}`
                    : (acc.lotNumber || acc.lot_number)
                    ? `Lot ${acc.lotNumber || acc.lot_number}`
                    : '-'}
                </td>
                <td>{acc.email || '-'}</td>
                <td>{acc.phone || '-'}</td>
                <td>
                  <span className={`vt-status-badge vt-status-${acc.status || 'unknown'}`}>
                    {acc.status || 'unknown'}
                  </span>
                </td>
                {showActions ? (
                  <td className="vt-actions" onClick={(e) => e.stopPropagation()}>
                    <Button
                      item={acc}
                      showView={false}
                      showApprove={acc.status === 'pending'}
                      showReject={acc.status === 'pending'}
                      onApprove={onApprove}
                      onReject={onReject}
                      onView={onView}
                      variant="signed"
                    />
                  </td>
                ) : (
                  <td className="vt-actions" onClick={(e) => e.stopPropagation()}>
                    <Button
                      item={acc}
                      showView={true}
                      onView={onView}
                      variant="signed"
                    />
                  </td>
                )}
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
              <span>Loading signed accounts...</span>
            </div>
          </div>
        ) : !initialLoadDone || accounts.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">{!initialLoadDone ? 'No Signed Accounts Yet' : 'No Signed Accounts Found'}</p>
                <p className="vt-empty-message">{!initialLoadDone ? 'There are no signed accounts in the system yet.' : 'There are no signed accounts matching your filters.'}</p>
              </div>
            </div>
          </div>
        ) : (
          accounts.map((acc) => (
            <div
              key={`mob-sa-${acc.id}`}
              onClick={() => handleRowClick(acc.id)}
              className={`vt-mobile-card ${selectedId === acc.id ? 'sat-row-selected' : ''}`}
            >
              <div className="vt-card-header">
                <strong className="vt-card-title">{acc.fullName || '-'}</strong>
                <span className={`vt-status-badge vt-status-${acc.status || 'unknown'}`}>
                  {acc.status || 'unknown'}
                </span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Block / Lot</span>
                  <span className="vt-card-val">
                    {acc.block && (acc.lotNumber || acc.lot_number)
                      ? `Blk ${acc.block}, Lot ${acc.lotNumber || acc.lot_number}`
                      : acc.block
                      ? `Blk ${acc.block}`
                      : (acc.lotNumber || acc.lot_number)
                      ? `Lot ${acc.lotNumber || acc.lot_number}`
                      : '-'}
                  </span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Phone</span>
                  <span className="vt-card-val">{acc.phone || '-'}</span>
                </div>
                <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                  <span className="vt-card-label">Email</span>
                  <span className="vt-card-val">{acc.email || '-'}</span>
                </div>
              </div>

              <div className="vt-card-actions" onClick={(e) => e.stopPropagation()}>
                {showActions ? (
                  <Button
                    item={acc}
                    showView={false}
                    showApprove={acc.status === 'pending'}
                    showReject={acc.status === 'pending'}
                    onApprove={onApprove}
                    onReject={onReject}
                    onView={onView}
                    variant="signed"
                  />
                ) : (
                  <Button
                    item={acc}
                    showView={true}
                    onView={onView}
                    variant="signed"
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

export default SignedAccountsTable;
