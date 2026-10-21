import React from 'react';
import './OperationsCards.css';
import Button from '../buttons/Button';

export const getBillTypeColor = (type) => {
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

export function BillsCardGrid({
  bills = [],
  loading = false,
  formatCurrency,
  formatDate,
  onView,
  onDelete,
  onRestore,
  showRestore = false,
  headerRight = null
}) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">{showRestore ? 'Archived Bills' : 'Bills'}</h3>
        {headerRight && <div className="vt-section-right">{headerRight}</div>}
      </div>

      {bills.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">{showRestore ? 'No Archived Bills' : 'No Bills Found'}</h4>
          <p className="acc-empty-desc">{showRestore ? 'There are no archived bills.' : 'There are no statements of accounts matching your filters.'}</p>
        </div>
      ) : (
        <div className="bv-cards-grid">
          {bills.map((bill) => {
            const status = (bill.status || 'unpaid').toLowerCase();
            const lotInfo = bill.block && bill.lotNumber
              ? `Blk ${bill.block}, Lot ${bill.lotNumber}`
              : bill.block
              ? `Blk ${bill.block}`
              : '-';

            return (
              <div key={bill.id} className="bv-card">
                <div>
                  <div className="bv-card-header">
                    <div className="bv-card-title-group">
                      <h4 className="bv-card-primary-title" title={bill.recipientName || 'Resident'}>
                        {bill.recipientName || 'Resident'}
                      </h4>
                      <p className="bv-card-sub">{lotInfo}</p>
                    </div>
                    <span className={`bv-status-badge ${status}`}>
                      {status === 'paid' && '✓ '}
                      {status}
                    </span>
                  </div>

                  <div className="bv-amount-box">
                    <span className="bv-amount-label">Amount Due</span>
                    <span className="bv-amount-value">{formatCurrency ? formatCurrency(bill.amount) : `₱${Number(bill.amount || 0).toLocaleString()}`}</span>
                  </div>

                  <div className="bv-details-list">
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Bill Type:</span>
                      <span
                        className="bv-detail-val"
                        style={{
                          backgroundColor: getBillTypeColor(bill.billType).bg,
                          color: getBillTypeColor(bill.billType).text,
                          padding: '2px 8px',
                          borderRadius: '6px',
                          fontWeight: '700',
                          fontSize: '11.5px',
                          display: 'inline-block'
                        }}
                      >
                        {bill.billType || 'Monthly Dues'}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Billing Period:</span>
                      <span className="bv-detail-val" style={{ color: '#16a34a', fontWeight: '700' }}>
                        {(() => {
                          const p = bill.billingPeriod || bill.period;
                          if (!p) return '-';
                          const parts = String(p).split('-');
                          if (parts.length === 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
                            const date = new Date(parts[0], parseInt(parts[1], 10) - 1);
                            return date.toLocaleDateString('en-US', { month: 'short' }) + ' , ' + parts[0];
                          }
                          return p;
                        })()}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Due Date:</span>
                      <span className="bv-detail-val">{formatDate ? formatDate(bill.dueDate) : bill.dueDate}</span>
                    </div>
                  </div>
                </div>

                <div className="bv-card-footer">
                  {(() => {
                    const isPaid = (bill.status || '').toLowerCase() === 'paid';
                    return (
                      <Button
                        onView={onView}
                        onDelete={onDelete}
                        onRestore={onRestore}
                        item={bill}
                        showView={!!onView}
                        showDelete={!showRestore && !isPaid && !!onDelete}
                        showRestore={showRestore && !!onRestore}
                        viewLabel={isPaid ? "View Receipt" : "Details"}
                        deleteLabel="Archive"
                        restoreLabel="Restore"
                      />
                    );
                  })()}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function ViolationsCardGrid({
  violations = [],
  loading = false,
  onView,
  onDelete,
  onRestore,
  showRestore = false,
  headerRight = null
}) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">{showRestore ? 'Archived Violations' : 'Violations & Reports'}</h3>
        {headerRight && <div className="vt-section-right">{headerRight}</div>}
      </div>

      {violations.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">{showRestore ? 'No Archived Violations' : 'No Violations Found'}</h4>
          <p className="acc-empty-desc">{showRestore ? 'There are no archived violations.' : 'There are no violation tickets recorded in this view.'}</p>
        </div>
      ) : (
        <div className="bv-cards-grid">
          {violations.map((v) => {
            const rawStatus = (v.status || 'pending').toLowerCase();
            const isReport = v.isReport || v.recordType === 'report';
            const isApproved = rawStatus.includes('verified') || rawStatus.includes('actioned') || rawStatus === 'approved';
            const isRejected = rawStatus.includes('dismissed') || rawStatus.includes('rejected');
            const isPaid = rawStatus === 'paid' || rawStatus === 'resolved';

            let statusClass = 'pending';
            let statusLabel = v.status || 'Pending';

            if (isReport) {
              statusClass = isApproved ? 'paid' : isRejected ? 'unpaid' : 'pending';
              statusLabel = isApproved ? 'Verified & Actioned' : isRejected ? 'Dismissed / Rejected' : 'Under Verification';
            } else {
              statusClass = isPaid ? 'paid' : (rawStatus === 'unpaid' || rawStatus === 'overdue') ? 'unpaid' : 'pending';
              statusLabel = isPaid ? 'Paid' : (rawStatus === 'overdue' ? 'Overdue' : (rawStatus === 'unpaid' ? 'Unpaid' : (v.status || 'Pending')));
            }

            const lotInfo = v.block && v.lotNumber
              ? `Blk ${v.block}, Lot ${v.lotNumber}`
              : v.block
              ? `Blk ${v.block}`
              : '-';

            const titleText = isReport
              ? (v.referenceNumber || `VR-${String(v.id).padStart(2, '0')}`)
              : (v.residentName || v.fullName || 'Resident');

            const subText = isReport
              ? `Reported Unit: ${lotInfo}`
              : (v.referenceNumber ? `Ref: ${v.referenceNumber} • ${lotInfo}` : lotInfo);

            const displayAmount = isReport
              ? null
              : Number(v.penaltyFee || v.penalty || v.fine || 0);

            return (
              <div key={v.id} className="bv-card">
                <div>
                  <div className="bv-card-header">
                    <div className="bv-card-title-group">
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                        {isReport && (
                          <span style={{ fontSize: '10px', fontWeight: 800, textTransform: 'uppercase', background: '#e0e7ff', color: '#4338ca', padding: '1px 6px', borderRadius: '4px' }}>
                            Report
                          </span>
                        )}
                        <h4 className="bv-card-primary-title" title={titleText}>
                          {titleText}
                        </h4>
                      </div>
                      <p className="bv-card-sub">{subText}</p>
                    </div>
                    <span className={`bv-status-badge ${statusClass}`}>
                      {(isPaid || isApproved) && '✓ '}
                      {statusLabel}
                    </span>
                  </div>

                  <div className="bv-amount-box">
                    <span className="bv-amount-label">
                      {isReport ? 'Reported Infraction' : 'Fine / Penalty'}
                    </span>
                    <span className="bv-amount-value" style={isReport ? { fontSize: '15px' } : {}}>
                      {isReport ? (v.violationType || v.type || 'General Policy') : `₱${displayAmount.toLocaleString()}`}
                    </span>
                  </div>

                  <div className="bv-details-list">
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">{isReport ? 'Target Unit:' : 'Offense:'}</span>
                      <span className="bv-detail-val" style={{ color: '#0B2239', fontWeight: 600 }}>
                        {isReport ? lotInfo : (v.violationType || v.type || 'General')}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Incident Date:</span>
                      <span className="bv-detail-val">{v.dateOfIncident || v.incidentDate || v.dateIssued || v.date || '-'}</span>
                    </div>
                    {v.rawReport?.review_notes && (
                      <div className="bv-detail-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '2px', background: '#fffbeb', padding: '6px 8px', borderRadius: '6px', border: '1px solid #fde68a', marginTop: '4px' }}>
                        <span className="bv-detail-lbl" style={{ color: '#b45309', fontWeight: 700, fontSize: '10.5px' }}>HOA Review Note:</span>
                        <span className="bv-detail-val" style={{ color: '#92400e', fontSize: '11.5px', fontWeight: 500 }}>{v.rawReport.review_notes}</span>
                      </div>
                    )}
                  </div>
                </div>

                <div className="bv-card-footer">
                  <Button
                    onView={onView}
                    onDelete={onDelete}
                    onRestore={onRestore}
                    item={v}
                    showView={!!onView}
                    showDelete={!showRestore && !!onDelete}
                    showRestore={showRestore && !!onRestore}
                    viewLabel={isReport ? "Review Report" : "Review"}
                    deleteLabel="Archive"
                    restoreLabel="Restore"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function PaymentsCardGrid({
  payments = [],
  loading = false,
  formatCurrency,
  formatDate,
  onView
}) {
  if (payments.length === 0) {
    return (
      <div className="acc-empty-card-container">
        <div className="acc-empty-check">✓</div>
        <h4 className="acc-empty-title">No Payments Recorded</h4>
        <p className="acc-empty-desc">There are no payment transactions matching your filters.</p>
      </div>
    );
  }

  return (
    <div className="bv-cards-grid">
      {payments.map((p) => {
        const status = (p.status || 'paid').toLowerCase();
        const lotInfo = p.block && p.lotNumber
          ? `Blk ${p.block}, Lot ${p.lotNumber}`
          : p.block
          ? `Blk ${p.block}`
          : '-';

        return (
          <div key={p.id} className="bv-card">
            <div>
              <div className="bv-card-header">
                <div className="bv-card-title-group">
                  <h4 className="bv-card-primary-title" title={p.residentName || p.fullName || 'Resident'}>
                    {p.residentName || p.fullName || 'Resident'}
                  </h4>
                  <p className="bv-card-sub">{lotInfo}</p>
                </div>
                <span className={`bv-status-badge ${status}`}>
                  {(status === 'paid' || status === 'approved') && '✓ '}
                  {status}
                </span>
              </div>

              <div className="bv-amount-box">
                <span className="bv-amount-label">Amount Paid</span>
                <span className="bv-amount-value" style={{ color: '#059669' }}>
                  {formatCurrency ? formatCurrency(p.grossAmount || p.amount) : `₱${Number(p.grossAmount || p.amount || 0).toLocaleString()}`}
                </span>
              </div>

              <div className="bv-details-list">
                <div className="bv-detail-row">
                  <span className="bv-detail-lbl">Method:</span>
                  <span className="bv-detail-val" style={{ textTransform: 'uppercase', color: '#2563eb' }}>
                    {p.paymentMethod || 'Cash'}
                  </span>
                </div>
                <div className="bv-detail-row">
                  <span className="bv-detail-lbl">Reference:</span>
                  <span className="bv-detail-val" style={{ fontSize: '11px' }}>
                    {p.referenceNumber || p.billReference || '-'}
                  </span>
                </div>
                <div className="bv-detail-row">
                  <span className="bv-detail-lbl">Date Paid:</span>
                  <span className="bv-detail-val">
                    {formatDate ? formatDate(p.paymentDate || p.createdAt) : (p.paymentDate || '-')}
                  </span>
                </div>
              </div>
            </div>

            <div className="bv-card-footer">
              <Button
                onView={onView}
                item={p}
                showView={!!onView}
                viewLabel="View Receipt"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}


// ============================================================
// EMERGENCY CARDS GRID (Unified Modern UI)
// ============================================================
export function EmergencyCardGrid({
  alerts = [],
  loading = false,
  formatDateTime,
  onReview,
  onView,
  onDelete,
  onRestore,
  showRestore = false,
  headerRight = null
}) {
  const getPriorityStyle = (priority) => {
    const p = (priority || 'medium').toLowerCase();
    switch (p) {
      case 'critical':
        return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'CRITICAL' };
      case 'high':
        return { bg: '#fff7ed', border: '#fed7aa', text: '#ea580c', label: 'HIGH' };
      case 'medium':
        return { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'MEDIUM' };
      case 'low':
      default:
        return { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a', label: 'LOW' };
    }
  };

  const getStatusStyle = (status) => {
    const s = (status || 'pending').toLowerCase();
    switch (s) {
      case 'resolved':
        return { bg: '#ecfdf5', border: '#a7f3d0', text: '#059669', label: '✓ RESOLVED' };
      case 'acknowledged':
        return { bg: '#eff6ff', border: '#bfdbfe', text: '#2563eb', label: 'ACKNOWLEDGED' };
      case 'active':
        return { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'ACTIVE' };
      case 'pending':
      default:
        return { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'PENDING' };
    }
  };

  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h3 className="vt-section-title" style={{ margin: 0 }}>{showRestore ? 'Archived Emergency Incidents' : 'Emergency Alerts'}</h3>
          <span style={{ fontSize: '13px', color: '#64748b', fontWeight: '500' }}>
            Showing <strong>{alerts.length}</strong> of <strong>{alerts.length}</strong> {showRestore ? 'archived emergencies' : 'emergency incidents'}
          </span>
        </div>
        {headerRight && <div className="vt-section-right">{headerRight}</div>}
      </div>

      {alerts.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">{showRestore ? 'No Archived Emergencies' : 'No Emergency Incidents'}</h4>
          <p className="acc-empty-desc">{showRestore ? 'There are no archived emergency records.' : 'No active community emergencies or incidents recorded.'}</p>
        </div>
      ) : (
        <div className="bv-cards-grid">
          {alerts.map((alert) => {
            const pStyle = getPriorityStyle(alert.priority);
            const status = (alert.status || 'pending').toLowerCase();
            const isResolved = status === 'resolved';
            const statusClass = isResolved ? 'paid' : (status === 'active' || alert.priority === 'critical') ? 'unpaid' : 'pending';
            const statusLabel = isResolved ? 'Resolved' : status === 'acknowledged' ? 'Acknowledged' : status === 'active' ? 'Active' : 'Pending';

            const lotInfo = alert.block && alert.lotNumber
              ? `Blk ${alert.block}, Lot ${alert.lotNumber}`
              : (alert.location || 'Location Unspecified');

            return (
              <div key={alert.id} className="bv-card">
                <div>
                  <div className="bv-card-header">
                    <div className="bv-card-title-group">
                      <h4 className="bv-card-primary-title" title={alert.title || 'Emergency Incident'}>
                        {alert.title || 'Emergency Incident'}
                      </h4>
                      <p className="bv-card-sub">{lotInfo}</p>
                    </div>
                    <span className={`bv-status-badge ${statusClass}`}>
                      {isResolved && '✓ '}
                      {statusLabel}
                    </span>
                  </div>

                  <div className="bv-amount-box">
                    <span className="bv-amount-label">Emergency Priority</span>
                    <span className="bv-amount-value" style={{ fontSize: '15px', color: pStyle.text, fontWeight: 800 }}>
                      {pStyle.label}
                    </span>
                  </div>

                  <div className="bv-details-list">
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Reported By:</span>
                      <span className="bv-detail-val" style={{ color: '#2563eb', fontWeight: '700' }}>
                        {alert.alertedBy || alert.residentName || alert.fullName || 'Resident'}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Date &amp; Time:</span>
                      <span className="bv-detail-val" style={{ fontWeight: 600 }}>
                        {formatDateTime ? formatDateTime(alert.alertedAt || alert.createdAt || alert.created_at) : (alert.alertedAt || alert.createdAt || '-')}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Location:</span>
                      <span className="bv-detail-val">{alert.location || lotInfo}</span>
                    </div>
                  </div>
                </div>

                <div className="bv-card-footer">
                  {onReview && (
                    <button
                      type="button"
                      className="table-action-btn table-action-review-btn"
                      onClick={() => onReview(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#2563eb',
                        border: '1px solid #1d4ed8',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                    >
                      Review Incident
                    </button>
                  )}
                  {onView && (
                    <button
                      type="button"
                      className="table-action-btn table-action-view-btn"
                      onClick={() => onView(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#0B2239',
                        border: '1px solid #0B2239',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#1e3a5f'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#0B2239'; }}
                    >
                      View Details
                    </button>
                  )}
                  {onDelete && !showRestore && (
                    <button
                      type="button"
                      className="table-action-btn table-action-delete-btn"
                      onClick={() => onDelete(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#dc2626',
                        border: '1px solid #b91c1c',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#b91c1c'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#dc2626'; }}
                    >
                      Archive
                    </button>
                  )}
                  {onRestore && showRestore && (
                    <button
                      type="button"
                      className="table-action-btn table-action-restore-btn"
                      onClick={() => onRestore(alert)}
                      style={{
                        flex: 1,
                        height: '36px',
                        background: '#10b981',
                        border: '1px solid #059669',
                        color: '#ffffff',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        textAlign: 'center',
                        display: 'inline-flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        transition: 'all 0.15s ease'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#059669'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#10b981'; }}
                    >
                      Restore
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
