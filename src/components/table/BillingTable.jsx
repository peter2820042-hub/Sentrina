import { formatFullTimestamp } from '../../utils/dateUtils';
import React from 'react';
import './Table.css';
import Button from '../buttons/Button';


const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association')) return { bg: '#e0e7ff', text: '#4338ca' };
  if (t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


function BillingTable({
  bills = [],
  loading = false,
  error = null,
  formatCurrency,
  formatDate,
  onView,
  onEdit,
  onDelete,
  onRestore,
  showDelete = true,
  showRestore = false,
  title = 'Bills',
  emptyTitle = 'No Bills Found',
  emptyMessage = 'There are no bills matching your filters.',
  showHeader = true,
  headerRight = null
}) {
  const [localPage, setLocalPage] = React.useState(1);
  const [localRowsPerPage, setLocalRowsPerPage] = React.useState(10);
  const current = localPage;
  const limit = localRowsPerPage;
  const total = bills ? bills.length : 0;
  const pages = Math.ceil(total / limit) || 1;
  const startEntry = total === 0 ? 0 : (current - 1) * limit + 1;
  const endEntry = Math.min(current * limit, total);
  const paginatedData = bills || [];
  const goToPage = (p) => setLocalPage(p);
  const handleRowsPerPageChange = (e) => {
    setLocalRowsPerPage(Number(e.target.value));
    setLocalPage(1);
  };
  const getPageNumbers = (curr, tot) => {
    if (tot <= 7) return Array.from({ length: tot }, (_, i) => i + 1);
    if (curr <= 4) return [1, 2, 3, 4, 5, '...', tot];
    if (curr >= tot - 3) return [1, '...', tot - 4, tot - 3, tot - 2, tot - 1, tot];
    return [1, '...', curr - 1, curr, curr + 1, '...', tot];
  };

  const money =
    formatCurrency ||
    ((val) => `\u20B1${Number(val || 0).toLocaleString('en-PH', { minimumFractionDigits: 2 })}`);

  const dateFn =
    formatDate ||
    ((d) => {
      if (!d) return '-';
      return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    });

  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

  const normalizeStatus = (status) => {
    const s = (status || 'unpaid').toLowerCase().trim();
    return s === 'pending' ? 'unpaid' : s;
  };

  const statusClass = (status) => {
    return `vt-status-${normalizeStatus(status).replace(' ', '_')}`;
  };

  if (error) {
    return (
      <section className="vt-table-section">
        {showHeader && (
          <div className="vt-section-header">
            <h3 className="vt-section-title">{title}</h3>
          </div>
        )}
        <div className="vt-table-container vt-no-scroll">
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
      {showHeader && (
        <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
          <h3 className="vt-section-title">{title}</h3>
          {headerRight && <div className="vt-section-right">{headerRight}</div>}
        </div>
      )}
      <div className="vt-table-container vt-no-scroll vt-desktop-only">
        <table className="vt-table">
          {!loading && paginatedData.length > 0 && (
          <thead>
            <tr>
              <th>Ref No.</th>
              <th>Resident Name</th>
              <th>Block / Lot</th>
              <th>Bill Type</th>
              <th>Due Date</th>
              <th>Amount</th>
              <th>Status</th>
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
                    <span>Loading bills...</span>
                  </div>
                </td>
              </tr>
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={8} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">{emptyTitle}</p>
                      <p className="vt-empty-message">{emptyMessage}</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((bill) => (
                <tr key={bill.id}>
                  <td className="vt-ref-cell">
                    <span className="vt-ref-number">{bill.billReference || `BILL-${bill.id}`}</span>
                  </td>
                  <td>{bill.residentName || '-'}</td>
                  <td>
                    {bill.block && bill.lotNumber
                      ? `Blk ${bill.block}, Lot ${bill.lotNumber}`
                      : bill.block
                      ? `Blk ${bill.block}`
                      : bill.lotNumber
                      ? `Lot ${bill.lotNumber}`
                      : '-'}
                  </td>
                  <td>
                    <span className="vt-type-badge" style={{ backgroundColor: getBillTypeColor(bill.billType).bg, color: getBillTypeColor(bill.billType).text }}>{bill.billType || '-'}</span>
                  </td>
                  <td>
                    <div style={{ fontSize: "12.5px", fontWeight: 700, color: "#0f172a" }}>{dateFn(bill.dueDate)}</div>
                    <div style={{ fontSize: "10.5px", color: "#64748b" }}>Issued: {formatFullTimestamp(bill.createdAt || bill.dateIssued)}</div>
                  </td>
                  <td className="vt-amount">
                    {money(bill.grandTotal !== undefined ? bill.grandTotal : (Number(bill.amount || 0) + Number(bill.penaltyAmount || 0)))}
                    {Number(bill.penaltyAmount || 0) > 0 && (bill.status || '').toLowerCase() !== 'paid' && (
                      <div style={{ fontSize: '10.5px', color: '#dc2626', fontWeight: 600 }}>
                        +{money(bill.penaltyAmount)} penalty
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`vt-status-badge ${statusClass(bill.status)}`}>
                      {cap(normalizeStatus(bill.status))}
                    </span>
                  </td>
                  <td>
                    {(() => {
                      const isPaid = (bill.status || '').toLowerCase() === 'paid';
                      return (
                        <Button
                          onView={onView}
                          onEdit={onEdit}
                          onDelete={onDelete}
                          onRestore={onRestore}
                          item={bill}
                          showView={!showRestore && !!onView}
                          showEdit={!showRestore && !isPaid && !!onEdit}
                          showDelete={!isPaid && showDelete && !!onDelete}
                          viewLabel={isPaid ? "View Receipt" : "View"}
                          deleteLabel={showRestore ? 'Delete' : 'Remove'}
                          showRestore={showRestore && !!onRestore}
                          variant="billing"
                        />
                      );
                    })()}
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
        ) : paginatedData.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">{emptyTitle}</p>
                <p className="vt-empty-message">{emptyMessage}</p>
              </div>
            </div>
          </div>
        ) : (
          paginatedData.map((bill) => {
          const isPaid = (bill.status || '').toLowerCase() === 'paid';
          return (
            <div key={bill.id} className="vt-mobile-card">
              <div className="vt-card-header">
                <span className="vt-ref-number">{bill.billReference || `BILL-${bill.id}`}</span>
                <span className={`vt-status-badge ${statusClass(bill.status)}`}>
                  {cap(normalizeStatus(bill.status))}
                </span>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{bill.residentName || '-'}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {bill.block && bill.lotNumber
                    ? `Block ${bill.block}, Lot ${bill.lotNumber}`
                    : bill.block
                    ? `Block ${bill.block}`
                    : bill.lotNumber
                    ? `Lot ${bill.lotNumber}`
                    : '-'}
                </span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Bill Type</span>
                  <span className="vt-card-val">
                    <span className="vt-type-badge" style={{ backgroundColor: getBillTypeColor(bill.billType).bg, color: getBillTypeColor(bill.billType).text }}>
                      {bill.billType || '-'}
                    </span>
                  </span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Amount</span>
                  <span className="vt-card-val vt-amount">{money(bill.amount)}</span>
                </div>
                <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                  <span className="vt-card-label">Due Date</span>
                  <span className="vt-card-val">{dateFn(bill.dueDate)}</span>
                </div>
              </div>

              <div className="vt-card-actions">
                <Button
                  onView={onView}
                  onEdit={onEdit}
                  onDelete={onDelete}
                  onRestore={onRestore}
                  item={bill}
                  showView={!showRestore && !!onView}
                  showEdit={!showRestore && !isPaid && !!onEdit}
                  showDelete={!isPaid && showDelete && !!onDelete}
                  viewLabel={isPaid ? "View Receipt" : "View"}
                  deleteLabel={showRestore ? 'Delete' : 'Remove'}
                  showRestore={showRestore && !!onRestore}
                  variant="billing"
                />
              </div>
            </div>
          );
        })
        )}
      </div>
      {false && (
        <div className="vt-pagination">
          <div className="vt-pagination-info">
            Showing {startEntry} to {endEntry} of {total} entries
          </div>
          <div className="vt-pagination-controls">
            <select
              className="vt-pagination-select"
              value={limit}
              onChange={handleRowsPerPageChange}
            >
              {[10, 25, 50].map(opt => (
                <option key={opt} value={opt}>{opt} / page</option>
              ))}
            </select>
            <button
              className="vt-pagination-btn"
              onClick={() => goToPage(current - 1)}
              disabled={current === 1}
            >
              Previous
            </button>
            <div className="vt-pagination-pages">
              {getPageNumbers(current, pages).map((p, idx) =>
                p === '...' ? (
                  <span key={'ellipsis-' + idx} className="vt-pagination-ellipsis">...</span>
                ) : (
                  <button
                    key={p}
                    className={'vt-pagination-page ' + (current === p ? 'vt-pagination-page-active' : '')}
                    onClick={() => goToPage(p)}
                  >
                    {p}
                  </button>
                )
              )}
            </div>
            <button
              className="vt-pagination-btn"
              onClick={() => goToPage(current + 1)}
              disabled={current === pages}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

export default BillingTable;
