const fs = require('fs');

let s = fs.readFileSync('src/components/cards/OperationsCards.jsx', 'utf8');

const targetStart = s.indexOf('violations.map((v) => {');
const targetEnd = s.indexOf('          })}');

if (targetStart === -1 || targetEnd === -1) {
  console.error('Target not found in OperationsCards.jsx');
  process.exit(1);
}

const replacement = `violations.map((v) => {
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
              ? \`Blk \${v.block}, Lot \${v.lotNumber}\`
              : v.block
              ? \`Blk \${v.block}\`
              : '-';

            const titleText = isReport
              ? (v.referenceNumber || \`VR-\${String(v.id).padStart(2, '0')}\`)
              : (v.residentName || v.fullName || 'Resident');

            const subText = isReport
              ? \`Reported Unit: \${lotInfo}\`
              : (v.referenceNumber ? \`Ref: \${v.referenceNumber} • \${lotInfo}\` : lotInfo);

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
                    <span className={\`bv-status-badge \${statusClass}\`}>
                      {(isPaid || isApproved) && '✓ '}
                      {statusLabel}
                    </span>
                  </div>

                  <div className="bv-amount-box">
                    <span className="bv-amount-label">
                      {isReport ? 'Reported Infraction' : 'Fine / Penalty'}
                    </span>
                    <span className="bv-amount-value" style={isReport ? { fontSize: '15px' } : {}}>
                      {isReport ? (v.violationType || v.type || 'General Policy') : \`₱\${displayAmount.toLocaleString()}\`}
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
          })}`;

s = s.substring(0, targetStart) + replacement + s.substring(targetEnd + '          })}'.length);

fs.writeFileSync('src/components/cards/OperationsCards.jsx', s, 'utf8');
console.log('SUCCESS: OperationsCards.jsx updated with unified reported violation card design!');

