const fs = require('fs');

let s = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

const targetStart = s.indexOf('{/* Footer Actions */}');
const targetEnd = s.indexOf('{/* Integrated Pagination Controls */}');

if (targetStart === -1 || targetEnd === -1) {
  console.error('Target footer section not found');
  process.exit(1);
}

const newFooter = `{/* Footer Actions */}
                    <div className="bv-card-footer" style={{ display: 'flex', gap: '8px', alignItems: 'center', borderTop: '1px solid #f1f5f9', paddingTop: '10px', marginTop: '10px' }}>
                      <button
                        type="button"
                        onClick={() => setSelectedViolation(v)}
                        style={{
                          flex: 1,
                          padding: '8px 12px',
                          background: '#ffffff',
                          border: '1px solid #cbd5e1',
                          borderRadius: '8px',
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#0B2239',
                          cursor: 'pointer',
                          transition: 'all 0.15s ease',
                          textAlign: 'center',
                          height: '36px',
                          display: 'inline-flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          boxSizing: 'border-box'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#0B2239'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                      >
                        Review
                      </button>

                      {!isPaid && v.status !== 'under_appeal' && (
                        <button
                          type="button"
                          onClick={() => setAppealViolation(v)}
                          style={{
                            flex: 1,
                            padding: '8px 12px',
                            background: '#ffffff',
                            border: '1px solid #cbd5e1',
                            borderRadius: '8px',
                            fontSize: '13px',
                            fontWeight: 600,
                            color: '#0B2239',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            textAlign: 'center',
                            height: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxSizing: 'border-box'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#f8fafc'; e.currentTarget.style.borderColor = '#0B2239'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = '#ffffff'; e.currentTarget.style.borderColor = '#cbd5e1'; }}
                        >
                          File an Appeal
                        </button>
                      )}

                      {v.status === 'under_appeal' && (
                        <span style={{
                          flex: 1,
                          fontSize: '12px',
                          fontWeight: 600,
                          color: '#b45309',
                          background: '#fef3c7',
                          border: '1px solid #fde68a',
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
                            fontWeight: 600,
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

s = s.substring(0, targetStart) + newFooter + s.substring(targetEnd);
fs.writeFileSync('src/homeowner/pages/Violations.jsx', s, 'utf8');
console.log('SUCCESS: Review and File an Appeal buttons are now side-by-side, white background, and perfectly aligned!');
