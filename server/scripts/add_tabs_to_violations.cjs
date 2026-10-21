const fs = require('fs');

let code = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

const target = `      {/* Search and Filters */}
      <SearchFilter`;

const replacement = `      {/* Top Navigation Tabs: My Citations vs My Submitted Reports */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '16px', borderBottom: '2px solid #e2e8f0', paddingBottom: '2px' }}>
        <button
          type="button"
          onClick={() => { setActiveTab('citations'); setCurrentPage(1); }}
          style={{
            padding: '10px 18px',
            border: 'none',
            background: 'none',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            color: activeTab === 'citations' ? '#0B2239' : '#64748b',
            borderBottom: activeTab === 'citations' ? '3px solid #0B2239' : '3px solid transparent',
            marginBottom: '-5px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>My Unit Citations</span>
          <span style={{
            fontSize: '11px',
            padding: '2px 7px',
            borderRadius: '12px',
            background: activeTab === 'citations' ? '#0B2239' : '#e2e8f0',
            color: activeTab === 'citations' ? '#ffffff' : '#475569'
          }}>
            {violations.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => { setActiveTab('myReports'); setCurrentPage(1); }}
          style={{
            padding: '10px 18px',
            border: 'none',
            background: 'none',
            fontSize: '14px',
            fontWeight: 700,
            cursor: 'pointer',
            color: activeTab === 'myReports' ? '#0B2239' : '#64748b',
            borderBottom: activeTab === 'myReports' ? '3px solid #0B2239' : '3px solid transparent',
            marginBottom: '-5px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <span>My Submitted Reports</span>
          <span style={{
            fontSize: '11px',
            padding: '2px 7px',
            borderRadius: '12px',
            background: activeTab === 'myReports' ? '#0B2239' : '#e2e8f0',
            color: activeTab === 'myReports' ? '#ffffff' : '#475569'
          }}>
            {myReports.length}
          </span>
        </button>
      </div>

      {/* Search and Filters */}
      <SearchFilter`;

if (code.includes(target)) {
  code = code.replace(target, replacement);
  fs.writeFileSync('src/homeowner/pages/Violations.jsx', code, 'utf8');
  console.log('SUCCESS: Tabs rendered above SearchFilter in Violations.jsx!');
} else {
  console.log('Target not found');
}
