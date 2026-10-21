import fs from 'fs';

const filePath = 'src/components/dashboard/DashboardCharts.jsx';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Update ViolationBreakdownPie signature and state
const targetFunctionStart = `const ViolationBreakdownPie = ({ topViolationsPeriod = {}, violationsByType = [] }) => {
  const [periodTab, setPeriodTab] = useState('monthly'); // 'daily' | 'weekly' | 'monthly'

  const activePeriodData = useMemo(() => {
    if (periodTab === 'daily') return topViolationsPeriod?.daily || [];
    if (periodTab === 'weekly') return topViolationsPeriod?.weekly || [];
    if (periodTab === 'monthly') return topViolationsPeriod?.monthly || [];
    return topViolationsPeriod?.allTime || violationsByType || [];
  }, [periodTab, topViolationsPeriod, violationsByType]);`;

const replacementFunctionStart = `const ViolationBreakdownPie = ({ topViolationsPeriod = {}, violationsByType = [], violationsByBlock = [] }) => {
  const [viewTab, setViewTab] = useState('infractions'); // 'infractions' | 'hotspots' | 'statusMix'
  const [periodTab, setPeriodTab] = useState('monthly'); // 'daily' | 'weekly' | 'monthly'
  const [governanceData, setGovernanceData] = useState(null);

  useEffect(() => {
    const fetchGov = async () => {
      try {
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const res = await fetch('/api/violations/analytics', {
          headers: token ? { 'Authorization': \`Bearer \${token}\` } : {}
        });
        if (res.ok) {
          const json = await res.json();
          setGovernanceData(json);
        }
      } catch (e) {
        console.warn('Failed to load violation analytics:', e.message);
      }
    };
    fetchGov();
  }, []);

  const activePeriodData = useMemo(() => {
    if (viewTab === 'hotspots') {
      if (governanceData?.hotspotBlocks && governanceData.hotspotBlocks.length > 0) {
        return governanceData.hotspotBlocks.map(b => ({
          name: b.block_name,
          value: b.count
        }));
      }
      return violationsByBlock || [];
    }
    if (viewTab === 'statusMix') {
      return (governanceData?.statusDistribution || []).map(item => ({
        name: item.status_group,
        value: item.count,
        amount: item.amount
      }));
    }
    if (periodTab === 'daily') return topViolationsPeriod?.daily || [];
    if (periodTab === 'weekly') return topViolationsPeriod?.weekly || [];
    if (periodTab === 'monthly') return topViolationsPeriod?.monthly || [];
    return topViolationsPeriod?.allTime || violationsByType || [];
  }, [viewTab, periodTab, topViolationsPeriod, violationsByType, violationsByBlock, governanceData]);`;

// 2. Update Header: Title on left, [Infractions | Hotspots | Status Mix] tabs on TOP RIGHT
const targetHeader = `  const periodLabels = {
    daily: 'Today (Last 24 Hours)',
    weekly: 'This Week (Last 7 Days)',
    monthly: 'This Month'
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
      </div>`;

const replacementHeader = `  const periodLabels = {
    daily: 'Today (Last 24 Hours)',
    weekly: 'This Week (Last 7 Days)',
    monthly: 'This Month'
  };

  const getSubLabel = () => {
    if (viewTab === 'hotspots') return 'Subdivision Infractions Grouped by Block';
    if (viewTab === 'statusMix') return 'Collection & Status Distribution Breakdown';
    return \`\${periodLabels[periodTab]}: \${totalPeriodIncidents} Recorded\`;
  };

  return (
    <div className="adm-chart-card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
        <div>
          <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>
            {viewTab === 'hotspots' ? 'Subdivision Hotspot Blocks' : viewTab === 'statusMix' ? 'Collection & Status Mix' : 'Top Community Violations'}
          </h3>
          <p style={{ margin: '2px 0 0 0', fontSize: '12px', color: '#64748b' }}>
            {viewTab === 'infractions' ? (
              <>{periodLabels[periodTab]}: <strong style={{ color: '#e11d48' }}>{totalPeriodIncidents} Recorded</strong></>
            ) : (
              getSubLabel()
            )}
          </p>
        </div>

        {/* TOP TABS: Mode switch */}
        <div className="adm-chart-tabs-pill">
          <button
            type="button"
            className={\`adm-chart-tab-btn \${viewTab === 'infractions' ? 'active' : ''}\`}
            onClick={() => setViewTab('infractions')}
          >
            Infractions
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${viewTab === 'hotspots' ? 'active' : ''}\`}
            onClick={() => setViewTab('hotspots')}
          >
            Hotspots
          </button>
          <button
            type="button"
            className={\`adm-chart-tab-btn \${viewTab === 'statusMix' ? 'active' : ''}\`}
            onClick={() => setViewTab('statusMix')}
          >
            Status Mix
          </button>
        </div>
      </div>`;

// 3. Update bottom tabs: ONLY render Daily/Weekly/Monthly when viewTab === 'infractions'
const targetBottomTabs = `            {/* Bottom Tabs Selection */}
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

const replacementBottomTabs = `            {/* Bottom Tabs Selection for Infractions Timeframes */}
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
            )}`;

// 4. Also remove the redundant standalone ViolationGovernanceCards at bottom since user wanted it unified cleanly with top tabs
const targetMount = `      <div className="adm-charts-section" style={{ marginTop: 0 }}>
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

const replacementMount = `      <div className="adm-charts-section" style={{ marginTop: 0 }}>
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

let normalized = content.replace(/\r\n/g, '\n');

normalized = normalized.replace(targetFunctionStart.replace(/\r\n/g, '\n'), replacementFunctionStart.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetHeader.replace(/\r\n/g, '\n'), replacementHeader.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetBottomTabs.replace(/\r\n/g, '\n'), replacementBottomTabs.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetMount.replace(/\r\n/g, '\n'), replacementMount.replace(/\r\n/g, '\n'));

const isCRLF = content.includes('\r\n');
fs.writeFileSync(filePath, isCRLF ? normalized.replace(/\n/g, '\r\n') : normalized, 'utf8');
console.log('Successfully applied top tabs for Hotspots and Status Mix!');

