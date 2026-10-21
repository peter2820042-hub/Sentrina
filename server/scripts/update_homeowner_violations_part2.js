import fs from 'fs';

const filePath = 'src/homeowner/pages/Violations.jsx';
let content = fs.readFileSync(filePath, 'utf8');

// Also import ViewReportedViolationModal so the homeowner can view full details of their filed report
const oldImports = `import { ViewViolationsModal } from '../../components/modals/UnifiedViewModal';
import { ViewPaymentModal } from '../../components/modals/UnifiedViewModal';`;

const newImports = `import { ViewViolationsModal, ViewReportedViolationModal } from '../../components/modals/UnifiedViewModal';
import { ViewPaymentModal } from '../../components/modals/UnifiedViewModal';`;

// Add Navigation Tabs between "My Citations" and "My Filed Reports"
const targetHeader = `      <PageHeader
        icon={<ViolationsIcon />}
        title="Violations"
        subtitle="Review community notices, penalties, and submit incident concerns"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setShowReportModal(true)}>Report a Violation</Button>
        }
      />`;

const replacementHeader = `      <PageHeader
        icon={<ViolationsIcon />}
        title="Violations & Community Reports"
        subtitle="Review citations issued to your property and track community incident reports you submitted"
        actions={
          <Button variant="primary" icon="plus" onClick={() => setShowReportModal(true)}>Report a Violation</Button>
        }
      />

      {/* Main Homeowner Tabs */}
      <div style={{ display: 'flex', gap: '12px', marginBottom: '18px', borderBottom: '1px solid #e2e8f0', paddingBottom: '12px' }}>
        <button
          type="button"
          onClick={() => setActiveTab('citations')}
          style={{
            padding: '8px 18px',
            borderRadius: '10px',
            border: 'none',
            background: activeTab === 'citations' ? '#0B2239' : '#f1f5f9',
            color: activeTab === 'citations' ? '#ffffff' : '#475569',
            fontWeight: 700,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          My Unit Citations
          <span style={{
            fontSize: '11px',
            background: activeTab === 'citations' ? 'rgba(255,255,255,0.2)' : '#e2e8f0',
            color: activeTab === 'citations' ? '#ffffff' : '#334155',
            padding: '2px 7px',
            borderRadius: '10px'
          }}>
            {violations.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('myReports')}
          style={{
            padding: '8px 18px',
            borderRadius: '10px',
            border: 'none',
            background: activeTab === 'myReports' ? '#0B2239' : '#f1f5f9',
            color: activeTab === 'myReports' ? '#ffffff' : '#475569',
            fontWeight: 700,
            fontSize: '13px',
            cursor: 'pointer',
            transition: 'all 0.15s ease',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          My Submitted Reports
          <span style={{
            fontSize: '11px',
            background: activeTab === 'myReports' ? 'rgba(255,255,255,0.2)' : '#e2e8f0',
            color: activeTab === 'myReports' ? '#ffffff' : '#334155',
            padding: '2px 7px',
            borderRadius: '10px'
          }}>
            {myReports.length}
          </span>
        </button>
      </div>`;

// Add the My Filed Reports Section before the closing modals
const targetClosing = `      {/* Details Modal */}
      <ViewViolationsModal`;

const replacementClosing = `      {/* My Submitted Reports Tracking View */}
      {activeTab === 'myReports' && (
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
                const status = (report.status || 'pending').toLowerCase();
                const isApproved = status === 'approved';
                const isRejected = status === 'rejected';
                const isPending = status === 'pending';

                return (
                  <div key={report.id} className="bv-card" style={{ borderTop: \`3px solid \${isApproved ? '#10b981' : isRejected ? '#ef4444' : '#f59e0b'}\` }}>
                    <div className="bv-card-body">
                      <div className="bv-card-top-row">
                        <span className="bv-bill-number" style={{ color: '#0B2239', fontWeight: 800 }}>
                          {report.reference_number || \`VR - \${String(report.id).padStart(2, '0')}\`}
                        </span>
                        <span
                          className="bv-status-pill"
                          style={{
                            background: isApproved ? '#ecfdf5' : isRejected ? '#fef2f2' : '#fffbeb',
                            color: isApproved ? '#059669' : isRejected ? '#dc2626' : '#d97706',
                            border: \`1px solid \${isApproved ? '#a7f3d0' : isRejected ? '#fecaca' : '#fde68a'}\`,
                            fontWeight: 700,
                            fontSize: '11px',
                            padding: '3px 8px',
                            borderRadius: '20px'
                          }}
                        >
                          {isPending ? 'Under Verification' : isApproved ? 'Verified & Actioned' : 'Dismissed / Rejected'}
                        </span>
                      </div>

                      <div className="bv-amount-box" style={{ background: '#f8fafc', padding: '10px 12px', borderRadius: '8px', margin: '10px 0' }}>
                        <span className="bv-amount-lbl" style={{ fontSize: '11px', color: '#64748b' }}>Reported Infraction:</span>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#0B2239', marginTop: '2px' }}>
                          {report.violation_type}
                        </div>
                      </div>

                      <div className="bv-details-list" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Target Unit:</span>
                          <span className="bv-detail-val" style={{ fontWeight: 600 }}>
                            Block {report.block || '-'}, Lot {report.lot_number || '-'}
                          </span>
                        </div>
                        <div className="bv-detail-row">
                          <span className="bv-detail-lbl">Incident Date:</span>
                          <span className="bv-detail-val">{formatDate(report.incident_date)}</span>
                        </div>
                        {report.review_notes && (
                          <div className="bv-detail-row" style={{ alignItems: 'flex-start' }}>
                            <span className="bv-detail-lbl">HOA Review Note:</span>
                            <span className="bv-detail-val" style={{ color: '#b45309', fontWeight: 600, fontSize: '11.5px' }}>
                              {report.review_notes}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="bv-card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedReportView(report)}
                        style={{
                          width: '100%',
                          padding: '7px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '6px',
                          fontSize: '12px',
                          fontWeight: 600,
                          color: '#0B2239',
                          cursor: 'pointer'
                        }}
                      >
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

      {/* Details Modal */}
      <ViewViolationsModal`;

// Add ViewReportedViolationModal component at the bottom of the modals
const targetModalMount = `      {/* Appeal Modal */}
      {appealViolation && (
        <AppealModal
          isOpen={!!appealViolation}
          violation={appealViolation}
          onClose={() => setAppealViolation(null)}
          onAppealSuccess={() => {
            showToast('Appeal filed successfully. Ticket is now Under Appeal review.', 'success');
            fetchViolations();
          }}
        />
      )}
    </div>`;

const replacementModalMount = `      {/* Appeal Modal */}
      {appealViolation && (
        <AppealModal
          isOpen={!!appealViolation}
          violation={appealViolation}
          onClose={() => setAppealViolation(null)}
          onAppealSuccess={() => {
            showToast('Appeal filed successfully. Ticket is now Under Appeal review.', 'success');
            fetchViolations();
          }}
        />
      )}

      {/* Reported Violation View Modal */}
      {selectedReportView && (
        <ViewReportedViolationModal
          show={!!selectedReportView}
          report={selectedReportView}
          formatDate={formatDate}
          onClose={() => setSelectedReportView(null)}
        />
      )}
    </div>`;

// Wrap the citations view so it only shows when activeTab === 'citations'
const targetCitationsStart = `      {/* Main Content Area */}
      {!lotNumber ? (`;

const replacementCitationsStart = `      {/* Main Content Area for Citations */}
      {activeTab === 'citations' && (
        <>
        {!lotNumber ? (`;

const targetCitationsEnd = `          )}
        </section>
      )}`;

const replacementCitationsEnd = `          )}
        </section>
      )}
        </>
      )}`;

let normalized = content.replace(/\r\n/g, '\n');
normalized = normalized.replace(oldImports.replace(/\r\n/g, '\n'), newImports.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetHeader.replace(/\r\n/g, '\n'), replacementHeader.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetCitationsStart.replace(/\r\n/g, '\n'), replacementCitationsStart.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetCitationsEnd.replace(/\r\n/g, '\n'), replacementCitationsEnd.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetClosing.replace(/\r\n/g, '\n'), replacementClosing.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetModalMount.replace(/\r\n/g, '\n'), replacementModalMount.replace(/\r\n/g, '\n'));

const isCRLF = content.includes('\r\n');
fs.writeFileSync(filePath, isCRLF ? normalized.replace(/\n/g, '\r\n') : normalized, 'utf8');
console.log('Successfully updated homeowner Violations.jsx with My Reports Tracking UI!');

