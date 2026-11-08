import { formatFullTimestamp } from '../../utils/dateUtils';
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
  onRestore,
  showDelete = false,
  showRestore = false,
  title = 'Violations',
  emptyTitle = 'No Violations Found',
  emptyMessage = 'There are no violations matching your filters.',
  showHeader = true,
  headerRight = null
}) {
  const dateFn =
    formatDate ||
    ((d) => {
      if (!d) return '-';
      return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
    });

  const statusClass = (status) => {
    return `vt-status-${(status || 'pending').toLowerCase().replace(' ', '_')}`;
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
          {!loading && violations.length > 0 && (
            <thead>
              <tr>
                <th>Ref No.</th>
                <th>Resident Name</th>
                <th>Block / Lot</th>
                <th>Violation Type</th>
                <th>Date Issued / Incident</th>
                <th>Due Date</th>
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
                    <span>Loading violations...</span>
                  </div>
                </td>
              </tr>
            ) : violations.length === 0 ? (
              <tr>
                <td colSpan={8} className="vt-empty-row">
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
              violations.map((violation) => {
                const isReport = violation.recordType === 'report' || violation.isReport;
                return (
                  <tr key={`${isReport ? 'rep' : 'vio'}-${violation.id}`}>
                    <td className="vt-ref-cell">
                      {isReport ? (
                        <span style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          fontSize: '0.72rem',
                          fontWeight: 700,
                          padding: '3px 8px',
                          borderRadius: '6px',
                          backgroundColor: '#e0f2fe',
                          color: '#0369a1',
                          border: '1px solid #bae6fd',
                          letterSpacing: '0.3px',
                          textTransform: 'uppercase'
                        }}>
                          Reported
                        </span>
                      ) : (
                        <span className="vt-ref-number">{violation.referenceNumber || `VIO-${violation.id}`}</span>
                      )}
                    </td>
                    <td>{violation.residentName || '-'}</td>
                    <td>
                      {violation.block && violation.lotNumber
                        ? `Blk ${violation.block}, Lot ${violation.lotNumber}`
                        : violation.block
                        ? `Blk ${violation.block}`
                        : violation.lotNumber
                        ? `Lot ${violation.lotNumber}`
                        : '-'}
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', alignItems: 'flex-start' }}>
    <span className="vt-type-badge" style={{ backgroundColor: getViolationTypeColor(violation.violationType).bg, color: getViolationTypeColor(violation.violationType).text }}>
      {violation.violationType || '-'}
    </span>
    {!isReport && (
      <span style={{
        fontSize: '10.5px',
        fontWeight: 700,
        color: Number(violation.offenseCount) === 1 ? '#059669' : Number(violation.offenseCount) === 2 ? '#d97706' : '#dc2626',
        backgroundColor: Number(violation.offenseCount) === 1 ? '#ecfdf5' : Number(violation.offenseCount) === 2 ? '#fffbeb' : '#fef2f2',
        border: `1px solid ${Number(violation.offenseCount) === 1 ? '#a7f3d0' : Number(violation.offenseCount) === 2 ? '#fde68a' : '#fecaca'}`,
        borderRadius: '4px',
        padding: '1px 5px',
        letterSpacing: '0.2px'
      }}>
        {Number(violation.offenseCount) === 1 ? '1st Offense (Warning)' : Number(violation.offenseCount) === 2 ? '2nd Offense' : Number(violation.offenseCount) >= 3 ? `${violation.offenseCount}rd+ Offense` : '1st Offense'}
      </span>
    )}
  </div>
                    </td>
                    <td>
                    <div style={{ fontSize: "12px", fontWeight: 600 }}>{formatFullTimestamp(violation.createdAt || violation.dateIssued || violation.incidentDate)}</div>
                  </td>
                    <td>{violation.dueDate ? dateFn(violation.dueDate) : '-'}</td>
                    <td>
                      {(() => {
                        const rawStatus = (violation.status || 'pending').toLowerCase();
                        let displayStatus = rawStatus === 'pending_warning' ? 'warning' : rawStatus;
                        
                        // Check if violation is past due date and unpaid
                        if (!isReport && displayStatus === 'unpaid' && violation.dueDate) {
                          const today = new Date().toISOString().split('T')[0];
                          const due = violation.dueDate.split('T')[0];
                          if (today > due) {
                            displayStatus = 'overdue';
                          }
                        }

                        let label = displayStatus.replace('_', ' ');
                        let badgeStatus = displayStatus;
                        if (isReport && rawStatus === 'pending') {
                          label = 'Pending';
                          badgeStatus = 'pending';
                        }
                        return (
                          <span className={`vt-status-badge ${statusClass(badgeStatus)}`}>
                            {label}
                          </span>
                        );
                      })()}
                    </td>
                    <td>
                      <Button
                        onView={onView}
                        onDelete={onDelete}
                        onRestore={onRestore}
                        item={violation}
                        showView={!showRestore && !!onView}
                        viewLabel={isReport && (violation.status || '').toLowerCase() === 'pending' ? 'Review' : 'View'}
                        showEdit={false}
                        showDelete={showDelete && !!onDelete}
                        deleteLabel={showRestore ? 'Delete' : 'Remove'}
                        showRestore={showRestore && !!onRestore}
                        variant="violation"
                      />
                    </td>
                  </tr>
                );
              })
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
        ) : violations.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">{emptyTitle}</p>
                {emptyMessage && <p className="vt-empty-message">{emptyMessage}</p>}
              </div>
            </div>
          </div>
        ) : (
          violations.map((violation) => {
            const isReport = violation.recordType === 'report' || violation.isReport;
            const rawStatus = (violation.status || 'pending').toLowerCase();
            let displayStatus = rawStatus === 'pending_warning' ? 'warning' : rawStatus;
            if (!isReport && displayStatus === 'unpaid' && violation.dueDate) {
              const today = new Date().toISOString().split('T')[0];
              const due = violation.dueDate.split('T')[0];
              if (today > due) displayStatus = 'overdue';
            }
            let label = displayStatus.replace('_', ' ');
            let badgeStatus = displayStatus;
            if (isReport && rawStatus === 'pending') {
              label = 'Pending';
              badgeStatus = 'pending';
            }
            return (
              <div key={`mob-${isReport ? 'rep' : 'vio'}-${violation.id}`} className="vt-mobile-card">
                <div className="vt-card-header">
                  {isReport ? (
                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      fontSize: '0.72rem',
                      fontWeight: 700,
                      padding: '3px 8px',
                      borderRadius: '6px',
                      backgroundColor: '#e0f2fe',
                      color: '#0369a1',
                      border: '1px solid #bae6fd',
                      letterSpacing: '0.3px',
                      textTransform: 'uppercase'
                    }}>
                      Reported
                    </span>
                  ) : (
                    <span className="vt-ref-number">{violation.referenceNumber || `VIO-${violation.id}`}</span>
                  )}
                  <span className={`vt-status-badge ${statusClass(badgeStatus)}`}>
                    {label}
                  </span>
                </div>

                <div className="vt-card-title-wrap">
                  <strong className="vt-card-title">{violation.residentName || '-'}</strong>
                  <span style={{ fontSize: '12px', color: '#64748b' }}>
                    {violation.block && violation.lotNumber
                      ? `Block ${violation.block}, Lot ${violation.lotNumber}`
                      : violation.block
                      ? `Block ${violation.block}`
                      : violation.lotNumber
                      ? `Lot ${violation.lotNumber}`
                      : '-'}
                  </span>
                </div>

                <div className="vt-card-grid">
                  <div className="vt-card-item">
                    <span className="vt-card-label">Violation Type</span>
                    <span className="vt-card-val">
                      <span className="vt-type-badge" style={{ backgroundColor: getViolationTypeColor(violation.violationType).bg, color: getViolationTypeColor(violation.violationType).text }}>
                        {violation.violationType || '-'}
                      </span>
                    </span>
                  </div>
                  <div className="vt-card-item">
                    <span className="vt-card-label">Date Issued</span>
                    <span className="vt-card-val">{dateFn(violation.dateIssued || violation.incidentDate)}</span>
                  </div>
                  {violation.dueDate && (
                    <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                      <span className="vt-card-label">Due Date</span>
                      <span className="vt-card-val">{dateFn(violation.dueDate)}</span>
                    </div>
                  )}
                </div>

                <div className="vt-card-actions">
                  <Button
                    onView={onView}
                    onDelete={onDelete}
                    onRestore={onRestore}
                    item={violation}
                    showView={!showRestore && !!onView}
                    viewLabel={isReport && (violation.status || '').toLowerCase() === 'pending' ? 'Review' : 'View'}
                    showEdit={false}
                    showDelete={showDelete && !!onDelete}
                    deleteLabel={showRestore ? 'Delete' : 'Remove'}
                    showRestore={showRestore && !!onRestore}
                    variant="violation"
                  />
                </div>
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}

export default ViolationTable;
