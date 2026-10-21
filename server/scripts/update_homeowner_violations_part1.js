import fs from 'fs';

const filePath = 'src/homeowner/pages/Violations.jsx';
let content = fs.readFileSync(filePath, 'utf8');

// 1. Add myReports state and fetchMyReports
const targetStates = `  const [receiptViolation, setReceiptViolation] = useState(null);
  const [appealViolation, setAppealViolation] = useState(null);`;

const replacementStates = `  const [receiptViolation, setReceiptViolation] = useState(null);
  const [appealViolation, setAppealViolation] = useState(null);
  const [activeTab, setActiveTab] = useState('citations'); // 'citations' | 'myReports'
  const [myReports, setMyReports] = useState([]);
  const [loadingReports, setLoadingReports] = useState(false);
  const [selectedReportView, setSelectedReportView] = useState(null);`;

// 2. Add fetchMyReports function
const targetFetchViolations = `  const fetchViolations = async () => {`;

const replacementFetchViolations = `  const fetchMyReports = async () => {
    try {
      setLoadingReports(true);
      const token = sessionStorage.getItem('token') || localStorage.getItem('token');
      const res = await fetch('/api/violations/my-reports', {
        headers: token ? { 'Authorization': \`Bearer \${token}\` } : {}
      });
      const data = await res.json();
      if (res.ok) {
        setMyReports(data.reports || []);
      }
    } catch (e) {
      console.warn('Failed to fetch my reported violations:', e.message);
    } finally {
      setLoadingReports(false);
    }
  };

  const fetchViolations = async () => {`;

// 3. Trigger fetchMyReports on load and update
const targetUseEffect = `  useEffect(() => {
    fetchViolations();
    window.addEventListener('dashboard_update', fetchViolations);
    return () => window.removeEventListener('dashboard_update', fetchViolations);
  }, [lotNumber]);`;

const replacementUseEffect = `  useEffect(() => {
    fetchViolations();
    fetchMyReports();
    const handleUpdate = () => {
      fetchViolations();
      fetchMyReports();
    };
    window.addEventListener('dashboard_update', handleUpdate);
    return () => window.removeEventListener('dashboard_update', handleUpdate);
  }, [lotNumber]);`;

let normalized = content.replace(/\r\n/g, '\n');
normalized = normalized.replace(targetStates.replace(/\r\n/g, '\n'), replacementStates.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetFetchViolations.replace(/\r\n/g, '\n'), replacementFetchViolations.replace(/\r\n/g, '\n'));
normalized = normalized.replace(targetUseEffect.replace(/\r\n/g, '\n'), replacementUseEffect.replace(/\r\n/g, '\n'));

const isCRLF = content.includes('\r\n');
fs.writeFileSync(filePath, isCRLF ? normalized.replace(/\n/g, '\r\n') : normalized, 'utf8');
console.log('1. Updated homeowner Violations.jsx with myReports fetching logic');

