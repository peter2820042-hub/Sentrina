import fs from 'fs';

const filePath = 'src/components/dashboard/DashboardCharts.jsx';
let content = fs.readFileSync(filePath, 'utf8');

const target = `  return (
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

const replacement = `  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Top Community Violations</h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            {periodLabels[periodTab]}: <strong style={{ color: '#e11d48' }}>{totalPeriodIncidents} Recorded</strong>
          </p>
        </div>
      </div>`;

const legendTarget = `            {/* Color Legend Bar beneath the chart */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
              {activePeriodData.slice(0, 5).map((item, index) => {
                const itemColor = getViolationColor(item.name, index);
                const pct = totalPeriodIncidents > 0 ? ((item.value / totalPeriodIncidents) * 100).toFixed(0) : 0;
                return (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#475569' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: itemColor, display: 'inline-block' }} />
                    <span style={{ fontWeight: 500 }}>{item.name}:</span>
                    <strong style={{ color: '#0f172a' }}>{item.value}</strong>
                    <span style={{ color: '#94a3b8' }}>({pct}%)</span>
                  </div>
                );
              })}
            </div>`;

const legendReplacement = `            {/* Color Legend Bar beneath the chart */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'center', marginTop: '10px', paddingTop: '8px', borderTop: '1px solid #f1f5f9' }}>
              {activePeriodData.slice(0, 5).map((item, index) => {
                const itemColor = getViolationColor(item.name, index);
                const pct = totalPeriodIncidents > 0 ? ((item.value / totalPeriodIncidents) * 100).toFixed(0) : 0;
                return (
                  <div key={index} style={{ display: 'flex', alignItems: 'center', gap: '5px', fontSize: '11px', color: '#475569' }}>
                    <span style={{ width: '9px', height: '9px', borderRadius: '50%', backgroundColor: itemColor, display: 'inline-block' }} />
                    <span style={{ fontWeight: 500 }}>{item.name}:</span>
                    <strong style={{ color: '#0f172a' }}>{item.value}</strong>
                    <span style={{ color: '#94a3b8' }}>({pct}%)</span>
                  </div>
                );
              })}
            </div>

            {/* Bottom Tabs Selection */}
            <div style={{ display: 'flex', justifyContent: 'center', marginTop: '14px', paddingTop: '8px' }}>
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
const normalizedLegendTarget = legendTarget.replace(/\r\n/g, '\n');

if (normalizedContent.includes(normalizedTarget) && normalizedContent.includes(normalizedLegendTarget)) {
  let updated = normalizedContent.replace(normalizedTarget, replacement.replace(/\r\n/g, '\n'));
  updated = updated.replace(normalizedLegendTarget, legendReplacement.replace(/\r\n/g, '\n'));
  const isCRLF = content.includes('\r\n');
  fs.writeFileSync(filePath, isCRLF ? updated.replace(/\n/g, '\r\n') : updated, 'utf8');
  console.log('Successfully moved tabs to bottom');
} else {
  console.error('Target blocks not found in DashboardCharts.jsx');
}

