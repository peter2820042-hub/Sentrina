import React from 'react';
import './Table.css';
import Button from '../buttons/Button';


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


function BillingTable({
  bills = [],
  loading = false,
  error = null,
  formatCurrency,
  formatDate,
  onView,
  onEdit,
  onDelete,
  title = 'Bills',
  showHeader = true
}) {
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

  const statusClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'paid') return 'vt-status-paid';
    if (s === 'pending' || s === 'unpaid') return 'vt-status-pending';
    if (s === 'overdue') return 'vt-status-overdue';
    if (s === 'rejected') return 'vt-status-rejected';
    return 'vt-status-pending';
  };

  if (error) {
    return (
      <section className="vt-table-section">
        {showHeader && (
          <div className="vt-section-header">
            <h3 className="vt-section-title">{title}</h3>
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

  return (
    <section className="vt-table-section">
      {showHeader && (
        <div className="vt-section-header">
          <h3 className="vt-section-title">{title}</h3>
        </div>
      )}
      <div className="vt-table-container">
        <table className="vt-table">
          {!loading && bills.length > 0 && (
          <thead>
            <tr>
              <th>Ref No.</th>
              <th>Resident Name</th>
              <th>Block</th>
              <th>Lot</th>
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
                <td colSpan={9} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading bills...</span>
                  </div>
                </td>
              </tr>
            ) : bills.length === 0 ? (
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
              bills.map((bill) => (
                <tr key={bill.id}>
                  <td className="vt-ref-cell">
                    <span className="vt-ref-number">{bill.billReference || `BILL-${bill.id}`}</span>
                  </td>
                  <td>{bill.residentName || '-'}</td>
                  <td>{bill.block || '-'}</td>
                  <td>{bill.lotNumber || '-'}</td>
                  <td>
                    <span className="vt-type-badge" style={{ backgroundColor: getBillTypeColor(bill.billType).bg, color: getBillTypeColor(bill.billType).text }}>{bill.billType || '-'}</span>
                  </td>
                  <td>{dateFn(bill.dueDate)}</td>
                  <td className="vt-amount">{money(bill.amount)}</td>
                  <td>
                    <span className={`vt-status-badge ${statusClass(bill.status)}`}>
                      {cap(bill.status || 'pending')}
                    </span>
                  </td>
                  <td>
                    <Button
                      onView={onView}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      item={bill}
                      showView={!!onView}
                      showEdit={!!onEdit}
                      showDelete={!!onDelete}
                      variant="billing"
                    />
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

export default BillingTable;
