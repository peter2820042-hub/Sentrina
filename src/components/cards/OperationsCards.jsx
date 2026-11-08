import { formatFullTimestamp } from '../../utils/dateUtils';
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
            const rawStatus = (bill.status || 'unpaid').toLowerCase();
            const status = rawStatus === 'pending' ? 'unpaid' : rawStatus;
            const isPaid = status === 'paid' || status === 'approved';
            const displayName = bill.residentName || bill.recipientName || 'Resident';
            const baseAmount = Number(bill.amount || 0);
            const penaltyAmount = Number(bill.penaltyAmount || bill.penalty_amount || 0);
            const grandTotal = bill.grandTotal !== undefined ? Number(bill.grandTotal) : (baseAmount + penaltyAmount);
            const creditBalance = Number(bill.creditBalance || bill.credit_balance || 0);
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
                      <h4 className="bv-card-primary-title" title={displayName}>
                        {displayName}
                      </h4>
                      <p className="bv-card-sub">
                        {lotInfo}
                        {bill.billReference ? ` • ${bill.billReference}` : ''}
                      </p>
                    </div>
                    <span className={`bv-status-badge ${status}`}>
                      {status}
                    </span>
                  </div>

                  <div className="bv-amount-box">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span className="bv-amount-label">{isPaid ? 'Amount Paid' : 'Total Due'}</span>
                      {penaltyAmount > 0 && !isPaid && (
                        <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#dc2626' }}>
                          Incl. +{formatCurrency ? formatCurrency(penaltyAmount) : `₱${penaltyAmount.toLocaleString()}`} penalty
                        </span>
                      )}
                      {creditBalance >= grandTotal && !isPaid && (
                        <span style={{ fontSize: '10.5px', fontWeight: 700, color: '#059669' }}>
                          Advance Credit Available
                        </span>
                      )}
                    </div>
                    <span className="bv-amount-value">
                      {formatCurrency ? formatCurrency(grandTotal) : `₱${grandTotal.toLocaleString()}`}
                    </span>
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
                      <span className="bv-detail-lbl">Issued Timestamp:</span>
                      <span className="bv-detail-val" style={{ fontSize: '11px', color: '#475569' }}>
                        {formatFullTimestamp(bill.createdAt || bill.dateIssued)}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Due Date:</span>
                      <span className="bv-detail-val" style={{ color: status === 'overdue' ? '#dc2626' : undefined, fontWeight: status === 'overdue' ? 700 : undefined }}>
                        {formatDate ? formatDate(bill.dueDate) : bill.dueDate}
                      </span>
                    </div>
                    {isPaid && bill.paymentMethod && (
                      <div className="bv-detail-row">
                        <span className="bv-detail-lbl">Paid Via:</span>
                        <span className="bv-detail-val" style={{ fontWeight: 600 }}>{bill.paymentMethod}</span>
                      </div>
                    )}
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
                        showView={!showRestore && !!onView}
                        showDelete={!isPaid && !!onDelete}
                        showRestore={showRestore && !!onRestore}
                        viewLabel={isPaid ? "View Receipt" : "View"}
                        deleteLabel={showRestore ? "Delete" : "Remove"}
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
  headerRight = null,
  title = null,
  emptyTitle = null,
  emptyMessage = null
}) {
  const displayTitle = title || (showRestore ? 'Archived Violations' : 'Violations & Reports');
  const displayEmptyTitle = emptyTitle || (showRestore ? 'No Archived Violations' : 'No Violations Found');
  const displayEmptyMessage = emptyMessage || (showRestore ? 'There are no archived violations.' : 'There are no violation tickets recorded in this view.');

  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">{displayTitle}</h3>
        {headerRight && <div className="vt-section-right">{headerRight}</div>}
      </div>

      {violations.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">{displayEmptyTitle}</h4>
          <p className="acc-empty-desc">{displayEmptyMessage}</p>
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
                    {!isReport && (
    <div className="bv-detail-row">
      <span className="bv-detail-lbl">Offense Tier:</span>
      <span className="bv-detail-val" style={{
        fontWeight: 700,
        color: Number(v.offenseCount) === 1 ? '#059669' : Number(v.offenseCount) === 2 ? '#d97706' : '#dc2626'
      }}>
        {Number(v.offenseCount) === 1 ? '1st Offense (Warning)' : Number(v.offenseCount) === 2 ? '2nd Offense' : Number(v.offenseCount) >= 3 ? `${v.offenseCount}rd+ Offense` : '1st Offense'}
      </span>
    </div>
  )}
  <div className="bv-detail-row">
    <span className="bv-detail-lbl">{isReport ? 'Target Unit:' : 'Offense:'}</span>
                      <span className="bv-detail-val" style={{ color: '#0B2239', fontWeight: 600 }}>
                        {isReport ? lotInfo : (v.violationType || v.type || 'General')}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Record Timestamp:</span>
                      <span className="bv-detail-val" style={{ fontSize: '11px', color: '#475569' }}>
                        {formatFullTimestamp(v.createdAt || v.dateIssued || v.incidentDate || v.dateOfIncident)}
                      </span>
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
                    showView={!showRestore && !!onView}
                    showDelete={!!onDelete}
                    showRestore={showRestore && !!onRestore}
                    viewLabel={isReport && (v.status || '').toLowerCase() === 'pending' ? "Review" : "View"}
                    deleteLabel={showRestore ? "Delete" : "Remove"}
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
  onView,
  title = 'Payment Transactions',
  showGatewayFees = false
}) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">{title}</h3>
      </div>

      {payments.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">No Payments Recorded</h4>
          <p className="acc-empty-desc">There are no payment transactions matching your filters.</p>
        </div>
      ) : (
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
                      {status}
                    </span>
                  </div>

                  <div className="bv-amount-box">
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                      <span className="bv-amount-label">
                        {showGatewayFees && (p.feeAmount > 0 || p.paymongoFeeAmount > 0) ? 'Net Amount Received' : 'Amount Paid'}
                      </span>
                      {showGatewayFees && (p.feeAmount > 0 || p.paymongoFeeAmount > 0) && (
                        <span style={{ fontSize: '10.5px', color: '#dc2626', fontWeight: 600 }}>
                          -{formatCurrency ? formatCurrency(p.feeAmount || p.paymongoFeeAmount) : `₱${Number(p.feeAmount || p.paymongoFeeAmount || 0).toLocaleString()}`} fee
                        </span>
                      )}
                    </div>
                    <span className="bv-amount-value" style={{ color: '#059669' }}>
                      {formatCurrency 
                        ? formatCurrency(showGatewayFees && (p.feeAmount > 0 || p.paymongoFeeAmount > 0) ? (p.netAmount ?? p.amount) : (p.grossAmount || p.totalAmount || p.amount)) 
                        : `₱${Number(showGatewayFees && (p.feeAmount > 0 || p.paymongoFeeAmount > 0) ? (p.netAmount ?? p.amount) : (p.grossAmount || p.totalAmount || p.amount) || 0).toLocaleString()}`}
                    </span>
                  </div>

                  <div className="bv-details-list">
                    {p.billType && (
                      <div className="bv-detail-row">
                        <span className="bv-detail-lbl">Particulars:</span>
                        <span className="bv-detail-val" style={{ fontWeight: 700, color: '#0f172a' }}>
                          {p.billType}
                        </span>
                      </div>
                    )}
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Method:</span>
                      <span className="bv-detail-val" style={{ textTransform: 'uppercase', color: '#2563eb' }}>
                        {p.paymentMethod || 'Cash'}
                      </span>
                    </div>
                    <div className="bv-detail-row">
                      <span className="bv-detail-lbl">Reference:</span>
                      <span className="bv-detail-val" style={{ fontSize: '11px' }}>
                        {p.referenceNumber || p.billReference || p.itemReference || '-'}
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
                    viewLabel="View"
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

