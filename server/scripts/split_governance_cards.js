import fs from 'fs';

const filePath = 'src/components/dashboard/DashboardCharts.jsx';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Clean ViolationBreakdownPie so it focuses strictly on Daily, Weekly, Monthly at the bottom
const oldViolationBreakdownPie = `const ViolationBreakdownPie = ({ topViolationsPeriod = {}, violationsByType = [], violationsByBlock = [] }) => {
  const [periodTab, setPeriodTab] = useState('monthly'); // 'daily' | 'weekly' | 'monthly' | 'byBlock' | 'statusMix'
  const [governanceAnalytics, setGovernanceAnalytics] = useState(null);

  useEffect(() => {
    const fetchGov = async () => {
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const res = await fetch('/api/violations/analytics', {
          headers: token ? { 'Authorization': \`Bearer \${token}\` } : {}
        });
        if (res.ok) {
          const json = await res.json();
          setGovernanceAnalytics(json);
        }
      } catch (e) {
        console.warn('Failed to load violation analytics:', e.message);
      }
    };
    fetchGov();
  }, []);

  const activePeriodData = useMemo(() => {
    if (periodTab === 'statusMix') {
      return (governanceAnalytics?.statusDistribution || []).map(item => ({
        name: item.status_group,
        value: item.count,
        amount: item.amount
      }));
    }
    if (periodTab === 'daily') return topViolationsPeriod?.daily || [];
    if (periodTab === 'weekly') return topViolationsPeriod?.weekly || [];
    if (periodTab === 'monthly') return topViolationsPeriod?.monthly || [];
    if (periodTab === 'byBlock') {
      if (governanceAnalytics?.hotspotBlocks && governanceAnalytics.hotspotBlocks.length > 0) {
        return governanceAnalytics.hotspotBlocks.map(b => ({
          name: b.block_name,
          value: b.count
        }));
      }
      return violationsByBlock || [];
    }
    return topViolationsPeriod?.allTime || violationsByType || [];
  }, [periodTab, topViolationsPeriod, violationsByType, violationsByBlock, governanceAnalytics]);`;

const newViolationBreakdownPie = `const ViolationBreakdownPie = ({ topViolationsPeriod = {}, violationsByType = [] }) => {
  const [periodTab, setPeriodTab] = useState('monthly'); // 'daily' | 'weekly' | 'monthly'

  const activePeriodData = useMemo(() => {
    if (periodTab === 'daily') return topViolationsPeriod?.daily || [];
    if (periodTab === 'weekly') return topViolationsPeriod?.weekly || [];
    if (periodTab === 'monthly') return topViolationsPeriod?.monthly || [];
    return topViolationsPeriod?.allTime || violationsByType || [];
  }, [periodTab, topViolationsPeriod, violationsByType]);`;

// 2. Clean tabs & labels in ViolationBreakdownPie
const oldTabsBlock = `  const periodLabels = {
    daily: 'Today (Last 24 Hours)',
    weekly: 'This Week (Last 7 Days)',
    monthly: 'This Month',
    byBlock: 'Hotspot Blocks',
    statusMix: 'Collection & Status Mix'
  };`;

const newTabsBlock = `  const periodLabels = {
    daily: 'Today (Last 24 Hours)',
    weekly: 'This Week (Last 7 Days)',
    monthly: 'This Month'
  };`;

const oldBottomButtons = `            {/* Bottom Tabs Selection */}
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

const newBottomButtons = `            {/* Bottom Tabs Selection */}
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
            </div>`;

// 3. New Dedicated Components for Hotspots and Status Mix
const newGovernanceCards = `
// =============================================================
// Standalone Governance Section: Hotspots & Status Mix (No KPIs)
// =============================================================
const ViolationGovernanceCards = () => {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchGov = async () => {
      try {
        setLoading(true);
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const res = await fetch('/api/violations/analytics', {
          headers: token ? { 'Authorization': \`Bearer \${token}\` } : {}
        });
        if (res.ok) {
          const json = await res.json();
          setAnalytics(json);
        }
      } catch (e) {
        console.warn('Failed to load violation analytics:', e.message);
      } finally {
        setLoading(false);
      }
    };
    fetchGov();

    window.addEventListener('dashboard_update', fetchGov);
    return () => window.removeEventListener('dashboard_update', fetchGov);
  }, []);

  const hotspotBlocks = analytics?.hotspotBlocks || [];
  const statusDistribution = analytics?.statusDistribution || [];

  const PIE_COLORS = ['#10b981', '#f59e0b', '#ef4444', '#3b82f6', '#8b5cf6', '#64748b'];

  if (loading && !analytics) {
    return null;
  }

  return (
    <div className="adm-charts-section" style={{ marginTop: 0 }}>
      {/* Card 1: Subdivision Hotspot Blocks */}
      <div className="adm-chart-card">
        <div className="adm-chart-header" style={{ marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Subdivision Hotspot Blocks</h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
              Infraction incidents aggregated by block location
            </p>
          </div>
        </div>

        <div style={{ height: '210px', width: '100%' }}>
          {hotspotBlocks.length === 0 ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '12px' }}>
              No block infractions recorded yet
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={hotspotBlocks} margin={{ top: 10, right: 10, left: -20, bottom: 20 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="block_name" tick={{ fontSize: 11, fill: '#64748b' }} angle={-25} textAnchor="end" />
                <YAxis tick={{ fontSize: 11, fill: '#64748b' }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0B2239', color: '#fff', borderRadius: '8px', border: 'none', fontSize: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Bar dataKey="count" fill="#f59e0b" radius={[4, 4, 0, 0]} barSize={22} name="Violations" />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Card 2: Collection & Status Mix */}
      <div className="adm-chart-card">
        <div className="adm-chart-header" style={{ marginBottom: '14px' }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Collection &amp; Status Mix</h3>
            <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
              Paid vs Unpaid vs Warning distribution
            </p>
          </div>
        </div>

        <div style={{ height: '210px', width: '100%' }}>
          {statusDistribution.length === 0 ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '12px' }}>
              No status records available
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={statusDistribution}
                  dataKey="count"
                  nameKey="status_group"
                  cx="50%"
                  cy="45%"
                  innerRadius={46}
                  outerRadius={70}
                  paddingAngle={3}
                >
                  {statusDistribution.map((entry, index) => (
                    <Cell key={\`gov-cell-\${index}\`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(val, name, item) => [
                    \`\${val} citation(s) (₱\${(item.payload.amount || 0).toLocaleString()})\`,
                    name
                  ]}
                  contentStyle={{ backgroundColor: '#0B2239', color: '#fff', borderRadius: '8px', border: 'none', fontSize: '12px' }}
                  itemStyle={{ color: '#fff' }}
                />
                <Legend verticalAlign="bottom" wrapperStyle={{ fontSize: '11px', paddingTop: '8px' }} />
              </PieChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>
    </div>
  );
};
`;

// 4. Update the return of DashboardCharts to mount ViolationGovernanceCards
const oldDashboardChartsReturn = `      <div className="adm-charts-section" style={{ marginTop: 0 }}>
        <ResidentPopulationCharts 
          demographics={data?.residentDemographics} 
        />
        <ViolationBreakdownPie 
          topViolationsPeriod={data?.topViolationsPeriod}
          violationsByType={data?.violationsByType} 
          violationsByBlock={data?.violationsByBlock} 
        />
      </div>
    </div>`;

const newDashboardChartsReturn = `      <div className="adm-charts-section" style={{ marginTop: 0 }}>
        <ResidentPopulationCharts 
          demographics={data?.residentDemographics} 
        />
        <ViolationBreakdownPie 
          topViolationsPeriod={data?.topViolationsPeriod}
          violationsByType={data?.violationsByType} 
        />
      </div>

      <ViolationGovernanceCards />
    </div>`;

// Apply updates with CRLF/LF normalization
let normalized = content.replace(/\r\n/g, '\n');

if (normalized.includes(oldViolationBreakdownPie.replace(/\r\n/g, '\n'))) {
  normalized = normalized.replace(oldViolationBreakdownPie.replace(/\r\n/g, '\n'), newViolationBreakdownPie.replace(/\r\n/g, '\n'));
  console.log('1. Normalized ViolationBreakdownPie replaced');
}

if (normalized.includes(oldTabsBlock.replace(/\r\n/g, '\n'))) {
  normalized = normalized.replace(oldTabsBlock.replace(/\r\n/g, '\n'), newTabsBlock.replace(/\r\n/g, '\n'));
  console.log('2. Tabs block updated to Daily/Weekly/Monthly');
}

if (normalized.includes(oldBottomButtons.replace(/\r\n/g, '\n'))) {
  normalized = normalized.replace(oldBottomButtons.replace(/\r\n/g, '\n'), newBottomButtons.replace(/\r\n/g, '\n'));
  console.log('3. Bottom buttons updated to Daily/Weekly/Monthly');
}

if (!normalized.includes('const ViolationGovernanceCards')) {
  // Insert before DashboardCharts
  normalized = normalized.replace('const DashboardCharts = ({ data }) => {', newGovernanceCards.replace(/\r\n/g, '\n') + '\nconst DashboardCharts = ({ data }) => {');
  console.log('4. Inserted ViolationGovernanceCards component');
}

if (normalized.includes(oldDashboardChartsReturn.replace(/\r\n/g, '\n'))) {
  normalized = normalized.replace(oldDashboardChartsReturn.replace(/\r\n/g, '\n'), newDashboardChartsReturn.replace(/\r\n/g, '\n'));
  console.log('5. Mounted ViolationGovernanceCards in DashboardCharts return');
}

const isCRLF = content.includes('\r\n');
fs.writeFileSync(filePath, isCRLF ? normalized.replace(/\n/g, '\r\n') : normalized, 'utf8');
console.log('Finished updating DashboardCharts.jsx');

