import React from 'react';
import './Table.css';
import Button from '../buttons/Button';
import DataEmptyState from '../shared/DataEmptyState';

const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association') || t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};

function PaymentTable({
  payments = [],
  loading = false,
  error = null,
  formatCurrency,
  formatDate,
  onView,
  onEdit,
  onVerify,
  onReject,
  title = 'Payments',
  showHeader = true,
  variant = 'admin',
  viewMode = 'table'
}) {
  const [localPage, setLocalPage] = React.useState(1);
  const [localRowsPerPage, setLocalRowsPerPage] = React.useState(10);
  const current = localPage;
  const limit = localRowsPerPage;
  const total = payments ? payments.length : 0;
  const pages = Math.ceil(total / limit) || 1;
  const startEntry = total === 0 ? 0 : (current - 1) * limit + 1;
  const endEntry = Math.min(current * limit, total);
  const paginatedData = payments || [];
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

  const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1).toLowerCase() : '');

  const paymentMethodLabel = (method) => {
    if (!method) return '-';
    const m = method.toLowerCase();
    if (m.includes('gcash')) return 'GCash';
    if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
    if (m.includes('card')) return 'Card';
    if (m.includes('cash')) return 'Cash';
    return method.replace(/paymongo\s*\(/i, '').replace(/\)/i, '') || method;
  };

  const paymentMethodClass = (method) => {
    if (!method) return '';
    const m = method.toLowerCase();
    if (m.includes('gcash')) return 'vt-method-gcash';
    if (m.includes('qrph') || m.includes('qr')) return 'vt-method-qr';
    if (m.includes('card')) return 'vt-method-card';
    if (m.includes('cash')) return 'vt-method-cash';
    if (m.includes('paymongo')) return 'vt-method-paymongo';
    if (m.includes('online')) return 'vt-method-online';
    return '';
  };

  const getStatusBadgeClass = (status) => {
    return `vt-status-${(status || 'pending').toLowerCase().replace(' ', '_')}`;
  };

  if (error) {
    return (
      <section className={`vt-table-section payment-table-view payment-table-view-${viewMode}`}>
      {showHeader && (
        <div className="vt-section-header">
          <h3 className="vt-section-title">{title}</h3>
        </div>
      )}
      <div className="vt-table-container">
          <div className="vt-error-state">
            <p>{error}</p>
            <button className="vt-retry-btn" onClick={() => window.location.reload()}>
              Retry
            </button>
          </div>
        </div>
      </section>
    );
  }

  if (!loading && paginatedData.length === 0) {
    return (
      <section className={`vt-table-section payment-table-view payment-table-view-${viewMode}`}>
        {showHeader && (
          <div className="vt-section-header">
            <h3 className="vt-section-title">{title}</h3>
          </div>
        )}
        <DataEmptyState
          title="No Payments Found"
          message="There are no payments matching your filters."
        />
      </section>
    );
  }

  return (
    <section className={`vt-table-section payment-table-view payment-table-view-${viewMode}`}>
      {showHeader && (
        <div className="vt-section-header">
          <h3 className="vt-section-title">{title}</h3>
        </div>
      )}
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table">
          {!loading && paginatedData.length > 0 && (
          <thead>
            <tr>
              <th>Payment Date</th>
              <th>Resident</th>
              <th>Block / Lot</th>
              <th>Bill Type</th>
              <th>Amount</th>
              <th>Payment Method</th>
              <th>Status</th>
              <th>Actions</th>
            </tr>
          </thead>
          )}
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={8} className="vt-loading-cell">
                  <DataEmptyState loading loadingLabel="Loading payments..." />
                </td>
              </tr>
            ) : paginatedData.length === 0 ? (
              <tr>
                <td colSpan={8} className="vt-empty-row">
                  <DataEmptyState
                    title="No Payments Found"
                    message="There are no payments matching your filters."
                  />
                </td>
              </tr>
            ) : (
              paginatedData.map((payment) => (
                <tr key={payment.id || payment.paymentId}>
                  <td>{dateFn(payment.paymentDate || payment.created_at)}</td>
                  <td>{payment.residentName || '-'}</td>
                  <td>
                    {payment.block && payment.lotNumber
                      ? `Blk ${payment.block}, Lot ${payment.lotNumber}`
                      : payment.block
                      ? `Blk ${payment.block}`
                      : payment.lotNumber
                      ? `Lot ${payment.lotNumber}`
                      : '-'}
                  </td>
                  <td>
                    <span className="vt-type-badge" style={{ backgroundColor: getBillTypeColor(payment.billType || payment.bill_type || payment.description).bg, color: getBillTypeColor(payment.billType || payment.bill_type || payment.description).text }}>{payment.billType || payment.bill_type || payment.description || '-'}</span>
                  </td>
                  <td className="vt-amount">
                    {variant !== 'homeowner' && (payment.feeAmount > 0 || payment.paymongoFeeAmount > 0) ? (
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' }}>
                        <span style={{ fontWeight: '700', color: '#0f172a' }}>
                          {money(payment.amount || payment.netAmount)}
                        </span>
                        <span style={{ fontSize: '11px', color: '#64748b' }}>
                          Total: <span style={{ textDecoration: 'line-through' }}>{money(payment.totalAmount || payment.grossAmount)}</span>
                        </span>
                        <span style={{ fontSize: '10.5px', color: '#dc2626', fontWeight: '500' }}>
                          - {money(payment.feeAmount || payment.paymongoFeeAmount)} fee <span style={{ fontSize: '9.5px', color: '#94a3b8' }}>(12% VAT incl.)</span>
                        </span>
                      </div>
                    ) : (
                      money(payment.grossAmount || payment.totalAmount || payment.amount)
                    )}
                  </td>
                  <td>
                    <span className={`vt-method-badge ${paymentMethodClass(payment.paymentMethod)}`}>
                      {paymentMethodLabel(payment.paymentMethod)}
                    </span>
                  </td>
                  <td>
                    <span className={`vt-status-badge ${getStatusBadgeClass(payment.status)}`}>
                      {cap(payment.status || 'Paid')}
                    </span>
                  </td>
                  <td>
                    <Button
                      onView={onView}
                      onEdit={onEdit}
                      item={payment}
                      showView={!!onView}
                      showEdit={!!onEdit}
                      showDelete={false}
                      variant="payment"
                    />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stackable Cards View */}
      <div className="vt-mobile-cards vt-payment-cards">
        {loading ? (
          <div className="vt-mobile-card">
            <DataEmptyState loading loadingLabel="Loading payments..." />
          </div>
        ) : paginatedData.length === 0 ? (
          <div className="vt-mobile-card">
            <DataEmptyState
              title="No Payments Found"
              message="There are no payments matching your filters."
            />
          </div>
        ) : (
          paginatedData.map((payment) => (
            <div key={payment.id || payment.paymentId} className="vt-mobile-card">
              <div className="vt-card-header">
                <span className="vt-card-date">{dateFn(payment.paymentDate || payment.created_at)}</span>
                <span className={`vt-status-badge ${getStatusBadgeClass(payment.status)}`}>
                  {cap(payment.status || 'Paid')}
                </span>
              </div>

              <div className="vt-card-title-wrap">
                <strong className="vt-card-title">{payment.residentName || '-'}</strong>
                <span style={{ fontSize: '12px', color: '#64748b' }}>
                  {payment.block && payment.lotNumber
                    ? `Block ${payment.block}, Lot ${payment.lotNumber}`
                    : payment.block
                    ? `Block ${payment.block}`
                    : payment.lotNumber
                    ? `Lot ${payment.lotNumber}`
                    : '-'}
                </span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Bill Type</span>
                  <span className="vt-card-val">
                    <span className="vt-type-badge" style={{ backgroundColor: getBillTypeColor(payment.billType || payment.bill_type || payment.description).bg, color: getBillTypeColor(payment.billType || payment.bill_type || payment.description).text }}>
                      {payment.billType || payment.bill_type || payment.description || '-'}
                    </span>
                  </span>
                </div>
                <div className="vt-card-item">
                  <span className="vt-card-label">Amount</span>
                  <span className="vt-card-val vt-amount">{money(variant === 'homeowner' ? (payment.grossAmount || payment.totalAmount || payment.amount) : (payment.amount || payment.netAmount))}</span>
                </div>
                <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                  <span className="vt-card-label">Payment Method</span>
                  <span className="vt-card-val">
                    <span className={`vt-method-badge ${paymentMethodClass(payment.paymentMethod)}`}>
                      {paymentMethodLabel(payment.paymentMethod)}
                    </span>
                  </span>
                </div>
              </div>

              <div className="vt-card-actions">
                <Button
                  onView={onView}
                  onEdit={onEdit}
                  item={payment}
                  showView={!!onView}
                  showEdit={!!onEdit}
                  showDelete={false}
                  variant="payment"
                />
              </div>
            </div>
          ))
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

export default PaymentTable;
