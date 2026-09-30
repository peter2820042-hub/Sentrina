import React from 'react';
import './Table.css';
import Button from '../buttons/Button';

const getViolationTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('parking')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('waste')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('pet')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('noise')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('damage')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('construction')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


function ViolationTable({
  violations = [],
  loading = false,
  error = null,
  formatDate,
  onView,
  onEdit,
  onDelete,
  showDelete = false,
  title = 'Violations',
  emptyTitle = 'No violations found',
  emptyMessage = '',
  showHeader = true
}) {
  const dateFn =
    formatDate ||
    ((d) => {
      if (!d) return '-';
      return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    });

  const statusClass = (status) => {
    const s = (status || '').toLowerCase();
    if (s === 'paid' || s === 'resolved') return 'vt-status-paid';
    if (s === 'unpaid' || s === 'overdue') return 'vt-status-unpaid';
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
          {!loading && violations.length > 0 && (
            <thead>
              <tr>
                <th>Ref No.</th>
                <th>Resident Name</th>
                <th>Block</th>
                <th>Lot</th>
                <th>Violation Type</th>
                <th>Date Issued</th>
                <th>Due Date</th>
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
                    <span>Loading violations...</span>
                  </div>
                </td>
              </tr>
            ) : violations.length === 0 ? (
              <tr>
                <td colSpan={9} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">{emptyTitle}</p>
                      {emptyMessage && <p className="vt-empty-message">{emptyMessage}</p>}
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              violations.map((violation) => (
                <tr key={violation.id}>
                  <td className="vt-ref-cell">
                    <span className="vt-ref-number">{violation.referenceNumber || `VIO-${violation.id}`}</span>
                  </td>
                  <td>{violation.residentName || '-'}</td>
                  <td>{violation.block || '-'}</td>
                  <td>{violation.lotNumber || '-'}</td>
                  <td>
                    <span className="vt-type-badge" style={{ backgroundColor: getViolationTypeColor(violation.violationType).bg, color: getViolationTypeColor(violation.violationType).text }}>{violation.violationType || '-'}</span>
                  </td>
                  <td>{dateFn(violation.dateIssued)}</td>
                  <td>{dateFn(violation.dueDate)}</td>
                  <td>
                    <span className={`vt-status-badge ${statusClass(violation.status)}`}>
                      {(violation.status || 'pending').toLowerCase()}
                    </span>
                  </td>
                  <td>
                    <Button
                      onView={onView}
                      onEdit={onEdit}
                      onDelete={onDelete}
                      item={violation}
                      showView={!!onView}
                      showEdit={!!onEdit}
                      showDelete={showDelete && !!onDelete}
                      variant="violation"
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

export default ViolationTable;
