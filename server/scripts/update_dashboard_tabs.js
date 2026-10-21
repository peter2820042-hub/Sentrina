import fs from 'fs';

const filePath = 'src/components/dashboard/DashboardCharts.jsx';
let content = fs.readFileSync(filePath, 'utf8');

const target = `  const periodLabels = {
    daily: 'Today (Last 24 Hours)',
    weekly: 'This Week (Last 7 Days)',
    monthly: 'This Month',
    byBlock: 'By Block Location'
  };

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Top Community Violations</h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            {periodLabels[periodTab]}: <strong style={{ color: '#e11d48' }}>{totalPeriodIncidents} Recorded</strong>
          </p>
        </div>

        <div className="adm-chart-tabs-pill">
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'daily' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('daily')}
          >
            Daily
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'weekly' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('weekly')}
          >
            Weekly
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'monthly' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('monthly')}
          >
            Monthly
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'byBlock' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('byBlock')}
          >
            By Block
          </button>
        </div>
      </div>`;

const replacement = `  const periodLabels = {
    daily: 'Today (Last 24 Hours)',
    weekly: 'This Week (Last 7 Days)',
    monthly: 'This Month',
    byBlock: 'Hotspot Blocks',
    statusMix: 'Collection & Status Mix'
  };

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Top Community Violations</h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            {periodLabels[periodTab]}: <strong style={{ color: '#e11d48' }}>{totalPeriodIncidents} Recorded</strong>
          </p>
        </div>

        <div className="adm-chart-tabs-pill">
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'daily' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('daily')}
          >
            Daily
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'weekly' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('weekly')}
          >
            Weekly
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'monthly' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('monthly')}
          >
            Monthly
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'byBlock' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('byBlock')}
          >
            Hotspots
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${periodTab === 'statusMix' ? 'active' : ''}\`}
            onClick={() => setPeriodTab('statusMix')}
          >
            Status Mix
          </button>
        </div>
      </div>`;

const normalizedContent = content.replace(/\r\n/g, '\n');
const normalizedTarget = target.replace(/\r\n/g, '\n');

if (normalizedContent.includes(normalizedTarget)) {
  const isCRLF = content.includes('\r\n');
  const updated = normalizedContent.replace(normalizedTarget, replacement.replace(/\r\n/g, '\n'));
  fs.writeFileSync(filePath, isCRLF ? updated.replace(/\n/g, '\r\n') : updated, 'utf8');
  console.log('Successfully updated tabs in Top Community Violations');
} else {
  console.error('Target tabs not found in DashboardCharts.jsx');
}

