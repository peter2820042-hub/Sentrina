import fs from 'fs';

const filePath = 'src/components/dashboard/DashboardCharts.jsx';
let content = fs.readFileSync(filePath, 'utf8');

const target = `const ViolationBreakdownPie = ({ topViolationsPeriod = {}, violationsByType = [], violationsByBlock = [] }) => {
  const [periodTab, setPeriodTab] = useState('monthly'); // 'daily' | 'weekly' | 'monthly' | 'byBlock'

  const activePeriodData = useMemo(() => {
    if (periodTab === 'daily') return topViolationsPeriod?.daily || [];
    if (periodTab === 'weekly') return topViolationsPeriod?.weekly || [];
    if (periodTab === 'monthly') return topViolationsPeriod?.monthly || [];
    if (periodTab === 'byBlock') return violationsByBlock || [];
    return topViolationsPeriod?.allTime || violationsByType || [];
  }, [periodTab, topViolationsPeriod, violationsByType, violationsByBlock]);`;

const replacement = `const ViolationBreakdownPie = ({ topViolationsPeriod = {}, violationsByType = [], violationsByBlock = [] }) => {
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

if (content.includes(target)) {
  content = content.replace(target, replacement);
  fs.writeFileSync(filePath, content, 'utf8');
  console.log('Successfully replaced ViolationBreakdownPie logic part 1');
} else {
  // Try CRLF normalize
  const normalizedContent = content.replace(/\r\n/g, '\n');
  const normalizedTarget = target.replace(/\r\n/g, '\n');
  if (normalizedContent.includes(normalizedTarget)) {
    const isCRLF = content.includes('\r\n');
    const updated = normalizedContent.replace(normalizedTarget, replacement.replace(/\r\n/g, '\n'));
    fs.writeFileSync(filePath, isCRLF ? updated.replace(/\n/g, '\r\n') : updated, 'utf8');
    console.log('Successfully replaced ViolationBreakdownPie logic (normalized)');
  } else {
    console.error('Target not found in DashboardCharts.jsx');
  }
}

