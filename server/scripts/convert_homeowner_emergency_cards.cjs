const fs = require('fs');

let s = fs.readFileSync('src/homeowner/pages/Emergency.jsx', 'utf8');

// Add viewModal state and imports if needed
if (!s.includes('ViewEmergencyModal')) {
  s = s.replace(
    "import PageHeader from '../../layouts/PageHeader';",
    "import PageHeader from '../../layouts/PageHeader';\nimport { ViewEmergencyModal } from '../../components/modals/UnifiedViewModal';\nimport '../../components/cards/OperationsCards.css';"
  );
}

if (!s.includes('const [selectedViewAlert, setSelectedViewAlert] = useState(null);')) {
  s = s.replace(
    "const [submitting, setSubmitting] = useState(false);",
    "const [submitting, setSubmitting] = useState(false);\n  const [selectedViewAlert, setSelectedViewAlert] = useState(null);"
  );
}

const targetTableStart = s.indexOf('{/* Reports Table Section */}');
const targetTableEnd = s.indexOf('{/* Submit Emergency Modal */}');

if (targetTableStart === -1 || targetTableEnd === -1) {
  console.error('Target table section not found in Homeowner Emergency.jsx');
  process.exit(1);
}

const homeownerEmergencyCards = `{/* Reports Card Grid Section */}
      <div className="em-table-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 800, color: '#0B2239' }}>My Emergency Alerts</h3>
            <span style={{ fontSize: '13px', color: '#64748b' }}>Live real-time incident reports sent to Sentrina security and responders</span>
          </div>
          <span style={{ fontSize: '13px', color: '#64748b', fontWeight: 600 }}>
            Showing <strong>{filteredReports.length}</strong> record{filteredReports.length === 1 ? '' : 's'}
          </span>
        </div>

        {filteredReports.length === 0 ? (
          <div className="acc-empty-card-container">
            <div className="acc-empty-check">✓</div>
            <h4 className="acc-empty-title">No Emergency Reports</h4>
            <p className="acc-empty-desc">You have not submitted any emergency alerts yet. Click 'Report Emergency' above if you need urgent assistance.</p>
          </div>
        ) : (
          <div className="bv-cards-grid">
            {filteredReports.map((report) => {
              const priority = (report.priority || 'medium').toLowerCase();
              const pStyle = priority === 'critical'
                ? { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'CRITICAL' }
                : priority === 'high'
                ? { bg: '#fff7ed', border: '#fed7aa', text: '#ea580c', label: 'HIGH' }
                : priority === 'medium'
                ? { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'MEDIUM' }
                : { bg: '#f0fdf4', border: '#bbf7d0', text: '#16a34a', label: 'LOW' };

              const status = (report.status || 'pending').toLowerCase();
              const sStyle = status === 'resolved'
                ? { bg: '#ecfdf5', border: '#a7f3d0', text: '#059669', label: '✓ RESOLVED' }
                : status === 'acknowledged'
                ? { bg: '#eff6ff', border: '#bfdbfe', text: '#2563eb', label: 'ACKNOWLEDGED' }
                : status === 'active'
                ? { bg: '#fef2f2', border: '#fecaca', text: '#dc2626', label: 'ACTIVE' }
                : { bg: '#fffbeb', border: '#fde68a', text: '#d97706', label: 'PENDING' };

              const dateStr = report.created_at || report.createdAt;
              const formattedDate = dateStr
                ? new Date(dateStr).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
                : '-';

              return (
                <div key={report.id} className="bv-card" style={{ borderTop: \`3px solid \${pStyle.text}\` }}>
                  <div>
                    {/* Header */}
                    <div className="bv-card-header">
                      <div className="bv-card-title-group">
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '2px' }}>
                          <span style={{ fontSize: '10px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', background: pStyle.bg, border: \`1px solid \${pStyle.border}\`, color: pStyle.text }}>
                            {pStyle.label}
                          </span>
                          <h4 className="bv-card-primary-title" title={report.title || 'Emergency Alert'}>
                            {report.title || 'Emergency Alert'}
                          </h4>
                        </div>
                        <p className="bv-card-sub">
                          {report.location || (user?.block && user?.lotNumber ? \`Block \${user.block}, Lot \${user.lotNumber}\` : 'Property Location')}
                        </p>
                      </div>
                      <span style={{ fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '20px', background: sStyle.bg, border: \`1px solid \${sStyle.border}\`, color: sStyle.text, whiteSpace: 'nowrap' }}>
                        {sStyle.label}
                      </span>
                    </div>

                    {/* Amount / Priority Box */}
                    <div className="bv-amount-box" style={{ background: '#f8fafc', padding: '10px 14px', borderRadius: '10px', margin: '10px 0' }}>
                      <span className="bv-amount-label" style={{ fontSize: '11px', color: '#64748b' }}>Emergency Type</span>
                      <span className="bv-amount-value" style={{ fontSize: '14.5px', color: '#0B2239' }}>
                        {report.title || 'Emergency Assistance'}
                      </span>
                    </div>

                    {/* Details List */}
                    <div className="bv-details-list">
                      <div className="bv-detail-row">
                        <span className="bv-detail-lbl">Reported At:</span>
                        <span className="bv-detail-val" style={{ fontWeight: 600 }}>{formattedDate}</span>
                      </div>
                      <div className="bv-detail-row">
                        <span className="bv-detail-lbl">Location:</span>
                        <span className="bv-detail-val">{report.location || '-'}</span>
                      </div>
                      {report.description && (
                        <div className="bv-detail-row" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '2px', background: '#f8fafc', padding: '8px 10px', borderRadius: '8px', border: '1px solid #f1f5f9', marginTop: '4px' }}>
                          <span className="bv-detail-lbl" style={{ fontSize: '11px', fontWeight: 700, color: '#64748b', textTransform: 'uppercase' }}>Description:</span>
                          <span className="bv-detail-val" style={{ fontSize: '12.5px', color: '#334155', fontWeight: 500, lineHeight: '1.4', overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>
                            {report.description}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Footer Actions: Solid Blue Button */}
                  <div className="bv-card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                    <button
                      type="button"
                      onClick={() => setSelectedViewAlert(report)}
                      style={{
                        width: '100%',
                        height: '36px',
                        background: '#2563eb',
                        border: '1px solid #1d4ed8',
                        borderRadius: '8px',
                        fontSize: '13px',
                        fontWeight: 700,
                        color: '#ffffff',
                        cursor: 'pointer',
                        transition: 'all 0.15s ease',
                        textAlign: 'center'
                      }}
                      onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                    >
                      View Incident Details
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* View Emergency Details Modal */}
      {selectedViewAlert && (
        <ViewEmergencyModal
          show={!!selectedViewAlert}
          alert={selectedViewAlert}
          formatDate={(d) => d ? new Date(d).toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
          onClose={() => setSelectedViewAlert(null)}
        />
      )}
      `;

s = s.substring(0, targetTableStart) + homeownerEmergencyCards + s.substring(targetTableEnd);

fs.writeFileSync('src/homeowner/pages/Emergency.jsx', s, 'utf8');
console.log('SUCCESS: Homeowner Emergency page converted to cards!');
