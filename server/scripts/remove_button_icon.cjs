const fs = require('fs');

let s = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

const target = `<button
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
                      </button>`;

const replacement = `<button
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
                          textAlign: 'center'
                        }}
                        onMouseEnter={(e) => { e.currentTarget.style.background = '#1e3a5f'; }}
                        onMouseLeave={(e) => { e.currentTarget.style.background = '#0B2239'; }}
                      >
                        View Report Details
                      </button>`;

if (s.includes(target)) {
  s = s.replace(target, replacement);
  fs.writeFileSync('src/homeowner/pages/Violations.jsx', s, 'utf8');
  console.log('SUCCESS: Icon removed from View Report Details button!');
} else {
  console.log('Target not found, finding button in Violations.jsx:');
  const idx = s.indexOf('View Report Details');
  console.log(s.substring(idx - 300, idx + 100));
}

