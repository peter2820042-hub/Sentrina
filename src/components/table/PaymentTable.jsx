import React from 'react';
import './ViolationTable.css';
import Button from '../buttons/Button';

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
    if (m.includes('gcash')) return 'pt-method-gcash';
    if (m.includes('qrph') || m.includes('qr')) return 'pt-method-qr';
    if (m.includes('card')) return 'pt-method-card';
    if (m.includes('cash')) return 'pt-method-cash';
    return '';
  };

  const getStatusBadgeClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'paid' || s === 'approved') return 'pt-status-paid';
    if (s === 'pending') return 'pt-status-pending';
    if (s === 'rejected' || s === 'failed') return 'pt-status-rejected';
    return 'pt-status-default';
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
            <button className="vt-retry-btn" onClick={() => window.location.reload()}>
              Retry
            </button>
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
          {!loading && payments.length > 0 && (
          <thead>
            <tr>
              <th>Payment Date</th>
              <th>Resident</th>
              <th>Block</th>
              <th>Lot</th>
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
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading payments...</span>
                  </div>
                </td>
              </tr>
            ) : payments.length === 0 ? (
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
              payments.map((payment) => (
                <tr key={payment.id || payment.paymentId}>
                  <td>{dateFn(payment.paymentDate || payment.created_at)}</td>
                  <td>{payment.residentName || '-'}</td>
                  <td>{payment.block || '-'}</td>
                  <td>{payment.lotNumber || '-'}</td>
                  <td className="vt-amount">{money(payment.amount)}</td>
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
    </section>
  );
}

export default PaymentTable;
