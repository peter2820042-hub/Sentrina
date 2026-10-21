const fs = require('fs');

let s = fs.readFileSync('src/staff/pages/Emergency.jsx', 'utf8');

// Import EmergencyCardGrid from OperationsCards
if (!s.includes('EmergencyCardGrid')) {
  s = s.replace(
    "import PageHeader from '../../layouts/PageHeader';",
    "import PageHeader from '../../layouts/PageHeader';\nimport { EmergencyCardGrid } from '../../components/cards/OperationsCards';\nimport '../../components/cards/OperationsCards.css';"
  );
}

// Add viewMode toggle ('grid' | 'table')
if (!s.includes('const [viewMode, setViewMode] = useState')) {
  s = s.replace(
    "const [isArchiveMode, setIsArchiveMode] = useState(false);",
    "const [isArchiveMode, setIsArchiveMode] = useState(false);\n  const [viewMode, setViewMode] = useState('grid');"
  );
}

const targetStart = s.indexOf('<div className="vw-table-section"');
const targetEnd = s.indexOf('{/* View Emergency Details Modal */}');

if (targetStart === -1 || targetEnd === -1) {
  console.error('Target table section not found in Staff Emergency.jsx');
  process.exit(1);
}

const replacement = `{/* View Toggle: Visual Cards vs Table */}
      <div className="acc-view-toggle-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', margin: '16px 0 12px 0' }}>
        <div className="acc-view-stats" style={{ fontSize: '13.5px', fontWeight: 600, color: '#64748b' }}>
          Showing <strong>{Math.min(itemsPerPage, totalCount)}</strong> of <strong>{totalCount}</strong> {isArchiveMode ? 'archived emergencies' : 'emergency incidents'}
        </div>
        <div className="acc-view-mode-btns" style={{ display: 'inline-flex', background: '#f1f5f9', padding: '3px', borderRadius: '8px', border: '1px solid #e2e8f0', gap: '4px' }}>
          <button
            type="button"
            className={\`acc-view-btn \${viewMode === 'grid' ? 'active' : ''}\`}
            onClick={() => setViewMode('grid')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              border: 'none',
              background: viewMode === 'grid' ? '#ffffff' : 'transparent',
              color: viewMode === 'grid' ? '#0B2239' : '#64748b',
              fontSize: '12.5px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              boxShadow: viewMode === 'grid' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="3" width="7" height="7" rx="1" />
              <rect x="14" y="14" width="7" height="7" rx="1" />
              <rect x="3" y="14" width="7" height="7" rx="1" />
            </svg>
            Cards
          </button>
          <button
            type="button"
            className={\`acc-view-btn \${viewMode === 'table' ? 'active' : ''}\`}
            onClick={() => setViewMode('table')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              border: 'none',
              background: viewMode === 'table' ? '#ffffff' : 'transparent',
              color: viewMode === 'table' ? '#0B2239' : '#64748b',
              fontSize: '12.5px',
              fontWeight: 600,
              borderRadius: '6px',
              cursor: 'pointer',
              boxShadow: viewMode === 'table' ? '0 1px 3px rgba(0,0,0,0.06)' : 'none'
            }}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="8" y1="6" x2="21" y2="6" />
              <line x1="8" y1="12" x2="21" y2="12" />
              <line x1="8" y1="18" x2="21" y2="18" />
              <line x1="3" y1="6" x2="3.01" y2="6" />
              <line x1="3" y1="12" x2="3.01" y2="12" />
              <line x1="3" y1="18" x2="3.01" y2="18" />
            </svg>
            Table
          </button>
        </div>
      </div>

      {viewMode === 'grid' ? (
        <EmergencyCardGrid
          alerts={paginatedAlerts}
          loading={loading}
          formatDateTime={formatDateTime}
          onReview={(alert) => setSelectedAlertForReview(alert)}
          onView={(alert) => setSelectedAlertForView(alert)}
          onDelete={handleDeleteAlert}
          onRestore={handleRestoreAlert}
          showRestore={isArchiveMode}
          headerRight={
            <button
              type="button"
              onClick={() => {
                setIsArchiveMode(prev => !prev);
                setCurrentPage(1);
              }}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px',
                padding: '6px 14px',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: '600',
                cursor: 'pointer',
                border: '1px solid #cbd5e1',
                background: '#ffffff',
                color: '#334155',
                transition: 'all 0.15s ease'
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = '#94a3b8';
                e.currentTarget.style.backgroundColor = '#f8fafc';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#cbd5e1';
                e.currentTarget.style.backgroundColor = '#ffffff';
              }}
            >
              {isArchiveMode ? "View Active Records" : "View Archived Records"}
            </button>
          }
        />
      ) : (
        <div className="vw-table-section" style={{ marginTop: '16px' }}>
          <EmergencyAlertTable
            loading={loading}
            alerts={paginatedAlerts}
            formatDateTime={formatDateTime}
            onReview={(alert) => setSelectedAlertForReview(alert)}
            onView={(alert) => setSelectedAlertForView(alert)}
            onDelete={handleDeleteAlert}
            onRestore={handleRestoreAlert}
            isArchiveMode={isArchiveMode}
            statusMap={STATUS_MAP}
            title={isArchiveMode ? "Archived Emergency Incidents" : "Emergency Incidents"}
            recordCount={totalCount}
            actionHeader={
              <button
                type="button"
                onClick={() => {
                  setIsArchiveMode(prev => !prev);
                  setCurrentPage(1);
                }}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  padding: '6px 14px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: '600',
                  cursor: 'pointer',
                  border: '1px solid #cbd5e1',
                  background: '#ffffff',
                  color: '#334155',
                  transition: 'all 0.15s ease'
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.borderColor = '#94a3b8';
                  e.currentTarget.style.backgroundColor = '#f8fafc';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.borderColor = '#cbd5e1';
                  e.currentTarget.style.backgroundColor = '#ffffff';
                }}
                title={isArchiveMode ? "Back to active emergency incidents" : "View resolved & archived incidents"}
              >
                <span>{isArchiveMode ? "Back" : "Archive"}</span>
              </button>
            }
          />
        </div>
      )}

      `;

s = s.substring(0, targetStart) + replacement + s.substring(targetEnd);
fs.writeFileSync('src/staff/pages/Emergency.jsx', s, 'utf8');
console.log('SUCCESS: Staff Emergency updated with Cards / Table toggle!');
