import fs from 'fs';

const filePath = 'src/components/dashboard/DashboardCharts.jsx';
let content = fs.readFileSync(filePath, 'utf8');

// Target the container body of the chart
const target = `      <div style={{ minHeight: '230px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
        {activePeriodData.length === 0 || totalPeriodIncidents === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 0', color: '#94a3b8' }}>
            <svg width="36" height="36" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ margin: '0 auto 8px', opacity: 0.5 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p style={{ margin: 0, fontSize: '13px', fontWeight: 500 }}>No violations recorded for this period</p>
            <span style={{ fontSize: '11px', color: '#cbd5e1' }}>Community is clear &amp; safe</span>
          </div>
        ) : (
          <div>
            <div style={{ width: '100%', height: '190px' }}>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart
                  data={activePeriodData.slice(0, 5)}
                  margin={{ top: 12, right: 20, left: -15, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickLine={false}
                    axisLine={{ stroke: '#e2e8f0' }}
                    interval={0}
                    tickFormatter={(val) => {
                      if (val.length > 13) return \`\${val.substring(0, 11)}...\`;
                      return val;
                    }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    domain={[0, 'auto']}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(241, 245, 249, 0.6)' }}
                    formatter={(val) => [\`\${val} incident(s)\`, 'Count']}
                    labelFormatter={(name) => \`Violation: \${name}\`}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="value"
                    radius={[6, 6, 0, 0]}
                    barSize={40}
                  >
                    {activePeriodData.slice(0, 5).map((entry, index) => (
                      <Cell 
                        key={\`bar-\${index}\`} 
                        fill={getViolationColor(entry.name, index)} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Color Legend Bar beneath the chart */}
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

            {/* Bottom Tabs Selection for Infractions Timeframes */}
            {viewTab === 'infractions' && (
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
                </div>
              </div>
            )}
          </div>
        )}
      </div>`;

const replacement = `      <div style={{ minHeight: '230px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        {activePeriodData.length === 0 || totalPeriodIncidents === 0 ? (
          <div style={{ textAlign: 'center', padding: '36px 0', color: '#94a3b8', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
            <svg width="36" height="36" fill="none" stroke="currentColor" viewBox="0 0 24 24" style={{ margin: '0 auto 8px', opacity: 0.5 }}>
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <p style={{ margin: 0, fontSize: '13px', fontWeight: 500 }}>No violations recorded for this period</p>
            <span style={{ fontSize: '11px', color: '#cbd5e1' }}>Community is clear &amp; safe</span>
          </div>
        ) : (
          <div>
            <div style={{ width: '100%', height: '190px' }}>
              <ResponsiveContainer width="100%" height={190}>
                <BarChart
                  data={activePeriodData.slice(0, 5)}
                  margin={{ top: 12, right: 20, left: -15, bottom: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    tickLine={false}
                    axisLine={{ stroke: '#e2e8f0' }}
                    interval={0}
                    tickFormatter={(val) => {
                      if (!val) return '';
                      if (val.length > 13) return \`\${val.substring(0, 11)}...\`;
                      return val;
                    }}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                    domain={[0, 'auto']}
                  />
                  <Tooltip
                    cursor={{ fill: 'rgba(241, 245, 249, 0.6)' }}
                    formatter={(val) => [\`\${val} incident(s)\`, 'Count']}
                    labelFormatter={(name) => \`Violation: \${name}\`}
                    contentStyle={{
                      backgroundColor: '#ffffff',
                      color: '#0f172a',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 8px 24px rgba(11,34,57,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="value"
                    radius={[6, 6, 0, 0]}
                    barSize={40}
                  >
                    {activePeriodData.slice(0, 5).map((entry, index) => (
                      <Cell 
                        key={\`bar-\${index}\`} 
                        fill={getViolationColor(entry.name, index)} 
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>

            {/* Color Legend Bar beneath the chart */}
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
          </div>
        )}

        {/* Bottom Tabs Selection: ALWAYS VISIBLE even if 0 records */}
        {viewTab === 'infractions' && (
          <div style={{ display: 'flex', justifyContent: 'center', marginTop: '14px', paddingTop: '8px', borderTop: '1px solid #f8fafc' }}>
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
            </div>
          </div>
        )}
      </div>`;

let normalizedContent = content.replace(/\r\n/g, '\n');
let normalizedTarget = target.replace(/\r\n/g, '\n');

if (normalizedContent.includes(normalizedTarget)) {
  const isCRLF = content.includes('\r\n');
  const updated = normalizedContent.replace(normalizedTarget, replacement.replace(/\r\n/g, '\n'));
  fs.writeFileSync(filePath, isCRLF ? updated.replace(/\n/g, '\r\n') : updated, 'utf8');
  console.log('Successfully made bottom tabs ALWAYS visible!');
} else {
  console.error('Target container block not found in DashboardCharts.jsx');
}

