const fs = require('fs');

let s = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

// 1. Replace the tabs with the unified segmented tabs from Accounts page
const oldTabsStart = s.indexOf('{/* Top Navigation Tabs: My Citations vs My Submitted Reports */}');
const oldTabsEnd = s.indexOf('{/* Search and Filters */}');

if (oldTabsStart === -1 || oldTabsEnd === -1) {
  console.error('Could not find old tabs section');
  process.exit(1);
}

const newTabs = `{/* Top Navigation Tabs: My Citations vs My Submitted Reports (Accounts Page Design) */}
      <div className="account-tabs-row">
        <div className="account-tabs-unified" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'citations'}
            className={\`account-tab-btn \${activeTab === 'citations' ? 'active' : ''}\`}
            onClick={() => { setActiveTab('citations'); setCurrentPage(1); }}
          >
            <svg className="account-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
              <line x1="12" y1="9" x2="12" y2="13" />
              <line x1="12" y1="17" x2="12.01" y2="17" />
            </svg>
            <span className="account-tab-label">My Unit Citations</span>
            <span className="account-tab-count">{violations.length}</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'myReports'}
            className={\`account-tab-btn \${activeTab === 'myReports' ? 'active' : ''}\`}
            onClick={() => { setActiveTab('myReports'); setCurrentPage(1); }}
          >
            <svg className="account-tab-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
              <polyline points="14 2 14 8 20 8" />
              <line x1="16" y1="13" x2="8" y2="13" />
              <line x1="16" y1="17" x2="8" y2="17" />
              <polyline points="10 9 9 9 8 9" />
            </svg>
            <span className="account-tab-label">My Submitted Reports</span>
            <span className="account-tab-count">{myReports.length}</span>
          </button>
        </div>
      </div>

      `;

s = s.substring(0, oldTabsStart) + newTabs + s.substring(oldTabsEnd);

// 2. Now replace My Submitted Reports card design to match My Unit Citations exactly
const oldReportCardStart = s.indexOf('{myReports.map((report) => {');
const oldReportCardEnd = s.indexOf('              })}');

if (oldReportCardStart === -1 || oldReportCardEnd === -1) {
  console.error('Could not find old report card map');
  process.exit(1);
}

const newReportCards = `{myReports.map((report) => {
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

                      {/* Highlight Box: Reported Infraction */}
                      <div className="bv-amount-box">
                        <span className="bv-amount-label">Reported Infraction</span>
                        <span className="bv-amount-value" style={{ fontSize: '15px' }}>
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
                          <div className="bv-detail-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '3px', background: '#fffbeb', padding: '8px 10px', borderRadius: '8px', border: '1px solid #fde68a', marginTop: '4px' }}>
                            <span className="bv-detail-lbl" style={{ color: '#b45309', fontWeight: 700, fontSize: '11px', textTransform: 'uppercase' }}>HOA Review Note:</span>
                            <span className="bv-detail-val" style={{ color: '#92400e', fontSize: '12px', fontWeight: 500 }}>
                              {report.review_notes}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Footer Actions */}
                    <div className="bv-card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedReportView(report)}
                        style={{
                          width: '100%',
                          padding: '8px 12px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#0B2239',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#0B2239'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                      >
                        View Report Details
                      </button>
                    </div>
                  </div>
                );
              })}`;

s = s.substring(0, oldReportCardStart) + newReportCards + s.substring(oldReportCardEnd + '              })}'.length);

fs.writeFileSync('src/homeowner/pages/Violations.jsx', s, 'utf8');
console.log('SUCCESS: Tabs and cards updated with identical Accounts page styling!');

