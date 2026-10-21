const fs = require('fs');

let s = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

const targetStart = s.indexOf('{/* Footer Actions */}');
const targetEnd = s.indexOf('{/* Integrated Pagination Controls */}');

if (targetStart === -1 || targetEnd === -1) {
  console.error('Footer section not found');
  process.exit(1);
}

const solidColorFooter = `{/* Footer Actions */}
                    <div className="bv-card-footer" style={{ display: 'flex', gap: '8px', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      {/* Review: Solid Blue */}
                      <button
                        type="button"
                        onClick={() => setSelectedViolation(v)}
                        style={{
                          flex: 1,
                          padding: '8px 12px',
                          background: '#2563eb',
                          border: '1px solid #1d4ed8',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'center',
                          height: '36px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                      >
                        Review
                      </button>

                      {/* File an Appeal: Solid Yellow */}
                      {!isPaid && v.status !== 'under_appeal' && (
                        <button
                          type="button"
                          onClick={() => setAppealViolation(v)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            background: '#eab308',
                            border: '1px solid #ca8a04',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 700,
                            color: '#0f172a',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            textAlign: 'center',
                            height: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxSizing: 'border-box'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#ca8a04'; e.currentTarget.style.color = '#ffffff'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = '#eab308'; e.currentTarget.style.color = '#0f172a'; }}
                        >
                          File an Appeal
                        </button>
                      )}

                      {v.status === 'under_appeal' && (
                        <span style={{
                          flex: 1,
                          fontSize: '12px',
                          fontWeight: 700,
                          color: '#854d0e',
                          background: '#fef08a',
                          border: '1px solid #facc15',
                          padding: '0 10px',
                          borderRadius: '8px',
                          height: '36px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          textAlign: 'center',
                          boxSizing: 'border-box'
                        }}>
                          Appeal Under Review
                        </span>
                      )}

                      {/* Receipt: Solid Blue / Navy */}
                      {isPaid && (
                        <button
                          type="button"
                          onClick={() => setReceiptViolation(v)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            background: '#0B2239',
                            border: '1px solid #0B2239',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 700,
                            color: '#ffffff',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            textAlign: 'center',
                            height: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxSizing: 'border-box'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#1e3a5f'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = '#0B2239'; }}
                        >
                          Receipt
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          `;

s = s.substring(0, targetStart) + solidColorFooter + s.substring(targetEnd);

// Also check My Submitted Reports button: Solid Blue
const repBtnStart = s.indexOf('{/* Footer Action Button */}');
if (repBtnStart !== -1) {
  const repBtnEnd = s.indexOf('</div>\n                  </div>\n                );\n              })}\n            </div>\n          )}\n        </section>\n      )}', repBtnStart);
  if (repBtnEnd !== -1) {
    const reportBtnReplacement = `{/* Footer Action Button: Solid Blue */}
                    <div className="bv-card-footer" style={{ borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedReportView(report)}
                        style={{
                          width: '100%',
                          padding: '8px 14px',
                          background: '#2563eb',
                          border: '1px solid #1d4ed8',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 700,
                          color: '#ffffff',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'center',
                          height: '36px'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#1d4ed8'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#2563eb'; }}
                      >
                        View Report Details
                      </button>
                    </div>`;
    s = s.substring(0, repBtnStart) + reportBtnReplacement + s.substring(repBtnEnd);
  }
}

fs.writeFileSync('src/homeowner/pages/Violations.jsx', s, 'utf8');
console.log('SUCCESS: Homeowner cards updated with solid blue and solid yellow!');

