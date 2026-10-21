const fs = require('fs');

let s = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

const targetStart = s.lastIndexOf('{activeTab === \'myReports\' && (');
const targetEnd = s.lastIndexOf('{/* Details Modal */}');

if (targetStart === -1 || targetEnd === -1) {
  console.error('Target not found in Violations.jsx');
  process.exit(1);
}

const replacement = `{activeTab === 'myReports' && (
        <section className="vt-table-section">
          <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
            <h3 className="vt-section-title">Reports Submitted by You</h3>
            <span style={{ fontSize: '13px', color: '#64748b' }}>Privacy Shielded: Your identity remains anonymous to other residents</span>
          </div>

          {loadingReports ? (
            <div className="vt-loading-state" style={{ padding: '40px' }}>
              <div className="vt-spinner"></div>
              <span>Fetching your filed reports...</span>
            </div>
          ) : myReports.length === 0 ? (
            <div className="acc-empty-card-container">
              <div className="acc-empty-check">✓</div>
              <h4 className="acc-empty-title">No Filed Reports</h4>
              <p className="acc-empty-desc">You have not submitted any community violation reports yet.</p>
            </div>
          ) : (
            <div className="bv-cards-grid">
              {myReports.map((report) => {
                const rawStatus = (report.status || 'pending').toLowerCase();
                const isApproved = rawStatus.includes('verified') || rawStatus.includes('actioned') || rawStatus === 'approved';
                const isRejected = rawStatus.includes('dismissed') || rawStatus.includes('rejected');
                const isPending = !isApproved && !isRejected;

                const statusClass = isApproved ? 'paid' : isRejected ? 'unpaid' : 'pending';
                const statusLabel = isApproved ? 'Verified & Actioned' : isRejected ? 'Dismissed / Rejected' : 'Under Verification';
                const targetLotInfo = \`Target: Blk \${report.block || '-'}, Lot \${report.lot_number || '-'}\`;

                return (
                  <div key={report.id} className="bv-card">
                    <div>
                      {/* Top Header: Reference & Target Unit */}
                      <div className="bv-card-header">
                        <div className="bv-card-title-group">
                          <h4 className="bv-card-primary-title" title={report.reference_number || \`VR-\${report.id}\`}>
                            {report.reference_number || \`VR-\${report.id}\`}
                          </h4>
                          <p className="bv-card-sub">{targetLotInfo}</p>
                        </div>
                        <span className={\`bv-status-badge \${statusClass}\`}>
                          {isApproved && '✓ '}
                          {statusLabel}
                        </span>
                      </div>

                      {/* Highlight Box: Reported Infraction (Identical to Fine/Penalty Box) */}
                      <div className="bv-amount-box">
                        <span className="bv-amount-label">Reported Infraction</span>
                        <span className="bv-amount-value" style={{ fontSize: '15px', color: '#0B2239' }}>
                          {report.violation_type}
                        </span>
                      </div>

                      {/* Details List */}
                      <div className="bv-details-list">
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Incident Date:</span>
                          <span className="bv-detail-val">
                            {formatDate(report.incident_date || report.created_at)}
                          </span>
                        </div>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Target Unit:</span>
                          <span className="bv-detail-val" style={{ fontWeight: 600 }}>
                            Block {report.block || '-'}, Lot {report.lot_number || '-'}
                          </span>
                        </div>
                        {report.review_notes && (
                          <div className="bv-detail-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '3px', background: '#fffbeb', padding: '8px 10px', borderRadius: '8px', border: '1px solid #fde68a', marginTop: '6px' }}>
                            <span className="bv-detail-lbl" style={{ color: '#b45309', fontWeight: 700, fontSize: '11px', textTransform: 'uppercase' }}>HOA Review Note:</span>
                            <span className="bv-detail-val" style={{ color: '#92400e', fontSize: '12px', fontWeight: 500 }}>
                              {report.review_notes}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Action Button */}
                    <div className="bv-card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedReportView(report)}
                        style={{
                          width: '100%',
                          padding: '8px 14px',
                          background: '#0B2239',
                          border: '1px solid #0B2239',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: '6px'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#1e3a5f'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#0B2239'; }}
                      >
                        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
                          <circle cx="12" cy="12" r="3"></circle>
                        </svg>
                        View Report Details
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      `;

s = s.substring(0, targetStart) + replacement + s.substring(targetEnd);
fs.writeFileSync('src/homeowner/pages/Violations.jsx', s, 'utf8');
console.log('SUCCESS: Reported Violation cards updated with identical enterprise card styling!');

