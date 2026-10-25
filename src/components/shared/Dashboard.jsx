import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import '../dashboard/QuickActions.css';
import KpiCards from '../dashboard/KpiCards';
import DashboardCharts from '../dashboard/DashboardCharts';
import CreateBillModal from '../modals/CreateBillModal';
import CreateViolationModal from '../modals/CreateViolationModal';
import CreateHomeownerModal from '../modals/CreateHomeownerModal';
import AdvancePaymentModal from '../modals/AdvancePaymentModal';
import SendNoticeModal from '../modals/SendNoticeModal';
import ConfirmDialog from './ConfirmDialog';
import { useToast } from '../../contexts/ToastContext';

const Dashboard = ({ user }) => {
  const { showToast } = useToast();
  const [currentDate, setCurrentDate] = useState(new Date());
  const [kpis, setKpis] = useState({
    totalResidents: 0,
    totalPayments: 0,
    pendingBill: 0,
    pendingViolation: 0,
  });
  const [chartData, setChartData] = useState({
    billAmounts: { total: 0, paid: 0 },
    billStatusDistribution: [],
    revenueTrend: [],
    residentDemographics: {},
    violationsByType: []
  });
  const [dashboardError, setDashboardError] = useState('');

  // Quick Action Modal States
  const [showBillModal, setShowBillModal] = useState(false);
  const [showViolationModal, setShowViolationModal] = useState(false);
  const [showHomeownerModal, setShowHomeownerModal] = useState(false);
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);
  const [showNoticeModal, setShowNoticeModal] = useState(false);
  const [showNotifyConfirm, setShowNotifyConfirm] = useState(false);
  const [isNotifyingUnpaid, setIsNotifyingUnpaid] = useState(false);

  // Residents List for Dropdowns
  const [residents, setResidents] = useState([]);
  const [uniqueBlocks, setUniqueBlocks] = useState([]);
  const [violationTypes, setViolationTypes] = useState([]);
  const [modalLoading, setModalLoading] = useState(false);
  const [duplicateExists, setDuplicateExists] = useState(false);
  const [duplicateBill, setDuplicateBill] = useState(null);

  // Bill Form Data
  const [billFormData, setBillFormData] = useState(() => {
    const today = new Date().toISOString().split('T')[0];
    const nextMonth = new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0];
    return {
      block: '',
      lotNumber: '',
      residentName: '',
      billType: 'Monthly Dues',
      amount: '1000',
      dateIssued: today,
      dueDate: nextMonth,
      billingPeriod: today.slice(0, 7),
      status: 'pending'
    };
  });

  // Violation Form Data
  const [violationFormData, setViolationFormData] = useState({
    block: '',
    lotNumber: '',
    residentName: '',
    violationType: 'Illegal Parking',
    description: '',
    dateIssued: new Date().toISOString().split('T')[0],
    penalty: 0,
    image: null
  });

  // Homeowner Form Data
  const [homeownerFormData, setHomeownerFormData] = useState({
    first_name: '',
    last_name: '',
    email: '',
    phone: '',
    block: '',
    lot_number: '',
    username: '',
    password: ''
  });

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount || 0);
  };

  const fetchDashboardData = async () => {
    try {
      setDashboardError('');
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const response = await fetch('/api/dashboard/data', { headers });

      if (!response.ok) {
        const text = await response.text();
        let message = `HTTP ${response.status}`;
        try {
          const parsed = JSON.parse(text);
          message = parsed.error || message;
        } catch {
          message = text || message;
        }
        throw new Error(message);
      }

      const data = await response.json();
      setKpis({
        totalResidents: data.kpis?.totalResidents || 0,
        totalHomeowners: data.kpis?.totalHomeowners || 0,
        totalPayments: data.kpis?.totalPayments || 0,
        totalPaymentsCount: data.kpis?.totalPaymentsCount || 0,
        totalBills: data.kpis?.totalBills ?? (data.kpis?.activeBills || 0),
        totalBillsAmount: data.kpis?.totalBillsAmount || data.billAmounts?.total || 0,
        totalViolations: data.kpis?.totalViolations ?? (data.kpis?.activeViolations || 0),
        totalViolationsAmount: data.kpis?.totalViolationsAmount || 0,
        pendingBill: data.kpis?.activeBills ?? (data.kpis?.pendingBills || 0),
        pendingViolation: data.kpis?.activeViolations ?? (data.kpis?.pendingViolations || 0),
      });
      setChartData(data);
    } catch (err) {
      console.error('Dashboard fetch error:', err);
      setDashboardError(err.message || 'Failed to load dashboard data');
    }
  };

  const fetchResidents = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch('/api/homeowners?limit=200', { headers });
      if (res.ok) {
        const data = await res.json();
        const list = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : []);
        setResidents(list);
        const blocks = Array.from(new Set(list.map(r => String(r.block)).filter(Boolean))).sort((a,b) => a-b);
        setUniqueBlocks(blocks);
      }
    } catch (e) {
      console.warn('Failed to load residents for quick actions', e);
    }
  };

  const fetchViolationTypes = async () => {
    try {
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const headers = token ? { Authorization: `Bearer ${token}` } : {};
      const res = await fetch('/api/violations/types', { headers });
      if (res.ok) {
        const data = await res.json();
        setViolationTypes(Array.isArray(data) ? data : []);
      }
    } catch (e) {
      console.warn('Failed to load violation types', e);
    }
  };

  useEffect(() => {
    if (!showBillModal || !billFormData.block || !billFormData.lotNumber || !billFormData.billType || !billFormData.billingPeriod) {
      setDuplicateExists(false);
      setDuplicateBill(null);
      return;
    }
    let cancelled = false;
    const checkDup = async () => {
      try {
        const dupParams = new URLSearchParams({
          block: billFormData.block,
          lotNumber: billFormData.lotNumber,
          billType: billFormData.billType,
          billingPeriod: billFormData.billingPeriod
        });
        const res = await fetch(`/api/bills/check-duplicate?${dupParams.toString()}`);
        const data = await res.json();
        if (!cancelled && res.ok) {
          const hasDuplicate = !!data.exists || (typeof data.count === 'number' && data.count > 0);
          const foundBill = data.bill || (hasDuplicate ? { id: data.billId || 'Existing', billReference: data.billReference } : null);
          setDuplicateExists(hasDuplicate);
          setDuplicateBill(foundBill);
          if (hasDuplicate && foundBill) {
            const billRefStr = foundBill.billReference || `B - ${foundBill.id}`;
            showToast('warning', `Duplicate bill detected: A ${billFormData.billType} bill for ${billFormData.billingPeriod || 'this period'} already exists for this homeowner (Ref: ${billRefStr}).`);
          }
        }
      } catch {
        if (!cancelled) {
          setDuplicateExists(false);
          setDuplicateBill(null);
        }
      }
    };
    checkDup();
    return () => { cancelled = true; };
  }, [showBillModal, billFormData.block, billFormData.lotNumber, billFormData.billType, billFormData.billingPeriod]);

  useEffect(() => {
    fetchDashboardData();
    fetchResidents();
    fetchViolationTypes();

    window.addEventListener('dashboard_update', fetchDashboardData);
    return () => {
      window.removeEventListener('dashboard_update', fetchDashboardData);
    };
  }, []);

  const role = user?.role || 'admin';
  const displayName = user?.fullName?.split(' ')[0] || user?.username || (role.charAt(0).toUpperCase() + role.slice(1));

  // Handle Bill Submission
  const handleBillSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!billFormData.block || !billFormData.lotNumber) {
      showToast('Please select block and lot for the bill.', 'warning');
      return;
    }
    const numAmount = parseFloat(billFormData.amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      showToast('Please enter a valid bill amount.', 'warning');
      return;
    }

    try {
      setModalLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const payload = {
        block: String(billFormData.block),
        lotNumber: String(billFormData.lotNumber),
        residentName: billFormData.residentName,
        billType: billFormData.billType || 'Monthly Dues',
        amount: numAmount,
        billingPeriod: billFormData.billingPeriod || new Date().toISOString().slice(0, 7),
        dateIssued: billFormData.dateIssued || new Date().toISOString().split('T')[0],
        dueDate: billFormData.dueDate || new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
        status: billFormData.status || 'pending'
      };

      const res = await fetch('/api/bills', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to create bill');
      showToast('Bill issued successfully!', 'success');
      setShowBillModal(false);
      const today = new Date().toISOString().split('T')[0];
      const nextMonth = new Date(new Date().setMonth(new Date().getMonth() + 1)).toISOString().split('T')[0];
      setBillFormData({
        block: '',
        lotNumber: '',
        residentName: '',
        billType: 'Monthly Dues',
        amount: '1000',
        dateIssued: today,
        dueDate: nextMonth,
        billingPeriod: today.slice(0, 7),
        status: 'pending'
      });
      fetchDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Violation Submission
  const handleViolationSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!violationFormData.image) {
      showToast('Please attach photo evidence / proof.', 'warning');
      return;
    }
    if (!violationFormData.description || !violationFormData.description.trim()) {
      showToast('Description is required.', 'warning');
      return;
    }
    if (!violationFormData.block || !violationFormData.lotNumber) {
      showToast('Please select block and lot.', 'warning');
      return;
    }

    try {
      setModalLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch('/api/violations', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(violationFormData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to issue violation citation');
      showToast('Violation citation issued successfully!', 'success');
      setShowViolationModal(false);
      setViolationFormData({
        block: '',
        lotNumber: '',
        residentName: '',
        violationType: 'Illegal Parking',
        description: '',
        dateIssued: new Date().toISOString().split('T')[0],
        penalty: 0,
        image: null
      });
      fetchDashboardData();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Homeowner Registration
  const handleHomeownerSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    try {
      setModalLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch('/api/homeowners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(homeownerFormData)
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register homeowner');
      showToast('Homeowner registered successfully!', 'success');
      setShowHomeownerModal(false);
      fetchDashboardData();
      fetchResidents();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setModalLoading(false);
    }
  };

  // Handle Notify Unpaid Bills
  const handleNotifyUnpaid = async () => {
    try {
      setIsNotifyingUnpaid(true);
      const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('token') || sessionStorage.getItem('token');
      const res = await fetch('/api/bills/notify-all-unpaid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || 'Server error while sending notifications.');
      showToast(data.message || `Notified ${data.notifiedCount || 0} resident(s).`, 'success');
      setShowNotifyConfirm(false);
      fetchDashboardData();
    } catch (err) {
      showToast(err.message || 'Failed to dispatch payment reminders.', 'error');
    } finally {
      setIsNotifyingUnpaid(false);
    }
  };

  const filteredResidentsForBill = residents.filter(r => !billFormData.block || String(r.block) === String(billFormData.block));
  const filteredResidentsForViolation = residents.filter(r => !violationFormData.block || String(r.block) === String(violationFormData.block));

  return (
    <div className="adm-dashboard-container">
      {/* Welcome Header */}
      <div className="adm-dashboard-header">
        <div className="adm-header-text">
          <span className="adm-dashboard-eyebrow">Community overview</span>
          <h1 className="adm-dashboard-title">Welcome back, {displayName}!</h1>
          <p className="adm-dashboard-subtitle">A clear view of your community's operations and activity.</p>
        </div>
        <div className="adm-datetime-section">
          <span className="adm-date-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18" />
            </svg>
          </span>
          <div className="adm-date-section">
            <span className="adm-current-date">
              {currentDate.toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <span className="adm-current-time">
              {currentDate.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Section */}
      <div className="adm-kpi-section">
        <KpiCards kpis={{ ...kpis, formatCurrency }} type="dashboard" />
      </div>

      {dashboardError && (
        <div className="adm-chart-card">
          <div className="adm-no-data">{dashboardError}</div>
        </div>
      )}

      {/* Main Charts Area */}
      {!dashboardError && (
        <DashboardCharts
          data={chartData}
          quickActionsSidebar={
            <div className="adm-chart-card adm-quick-panel-card" style={{ height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                  <h3 style={{ margin: 0, fontSize: '16px', fontWeight: '600', color: '#0f172a' }}>Quick Actions</h3>
                  <span style={{ fontSize: '11px', color: '#64748b', fontWeight: '500' }}>Direct Operations</span>
                </div>
                <div className="adm-quick-pills-list">
                  <button
                    type="button"
                    className="adm-quick-pill-btn"
                    onClick={() => setShowBillModal(true)}
                    title="Issue new monthly dues or assessment bill"
                  >
                    <span>Issue Bill</span>
                  </button>

                  <button
                    type="button"
                    className="adm-quick-pill-btn"
                    onClick={() => setShowAdvanceModal(true)}
                    title="Record advance payment or OTC cash"
                  >
                    <span>Advance Payment</span>
                  </button>

                  <button
                    type="button"
                    className="adm-quick-pill-btn"
                    onClick={() => setShowNoticeModal(true)}
                    title="Send notice or community announcement"
                  >
                    <span>Send Notice</span>
                  </button>

                  <button
                    type="button"
                    className="adm-quick-pill-btn"
                    onClick={() => setShowViolationModal(true)}
                    title="Issue citation or report community rule violation"
                  >
                    <span>Issue Citation</span>
                  </button>

                  <button
                    type="button"
                    className="adm-quick-pill-btn"
                    onClick={() => setShowHomeownerModal(true)}
                    title="Register new homeowner profile and lot assignment"
                  >
                    <span>New Homeowner</span>
                  </button>

                  <button
                    type="button"
                    className="adm-quick-pill-btn"
                    onClick={() => setShowNotifyConfirm(true)}
                    title="Notify all homeowners with unpaid bills"
                  >
                    <span>Notify Unpaid</span>
                  </button>
                </div>
              </div>
              <div style={{ marginTop: '16px', paddingTop: '10px', borderTop: '1px solid #f1f5f9', fontSize: '11px', color: '#94a3b8', textAlign: 'center' }}>
                Instant pop-up entry • No page reload
              </div>
            </div>
          }
        />
      )}

      {/* POP-UP MODALS FOR QUICK ACTIONS */}
      {showBillModal && (
        <CreateBillModal
          show={showBillModal}
          onClose={() => setShowBillModal(false)}
          formData={billFormData}
          onInputChange={(e) => {
            const { name, value } = e.target;
            if (name === 'lotNumber') {
              const res = filteredResidentsForBill.find(r => String(r.lotNumber || r.lot_number) === String(value));
              setBillFormData(prev => ({
                ...prev,
                lotNumber: value,
                residentName: res ? (res.residentName || res.fullName || `${res.firstName || ''} ${res.lastName || ''}`.trim()) : ''
              }));
            } else if (name === 'billType') {
              const standardRates = {
                'Monthly Dues': '1000',
                'Association Fee': '1000',
                'Security Fee': '500',
                'Maintenance Fee': '450'
              };
              setBillFormData(prev => ({
                ...prev,
                billType: value,
                amount: standardRates[value] || prev.amount
              }));
            } else {
              setBillFormData(prev => ({ ...prev, [name]: value }));
            }
          }}
          onBlockChange={(e) => {
            const val = e?.target ? e.target.value : e;
            setBillFormData(prev => ({ ...prev, block: val, lotNumber: '', residentName: '' }));
          }}
          onSubmit={handleBillSubmit}
          loading={modalLoading}
          uniqueBlocks={uniqueBlocks}
          filteredResidents={filteredResidentsForBill}
          billTypes={['Monthly Dues', 'Maintenance Fee', 'Security Fee', 'Association Fee']}
          duplicateExists={duplicateExists}
          duplicateBill={duplicateBill}
        />
      )}

      {showViolationModal && (
        <CreateViolationModal
          show={showViolationModal}
          onClose={() => setShowViolationModal(false)}
          formData={violationFormData}
          onInputChange={(e) => {
            const { name, value } = e.target;
            setViolationFormData(prev => ({ ...prev, [name]: value }));
          }}
          onBlockChange={(e) => {
            const val = e?.target ? e.target.value : e;
            setViolationFormData(prev => ({ ...prev, block: val, lotNumber: '', residentName: '' }));
          }}
          onLotChange={(e) => {
            const lotVal = e?.target ? e.target.value : e;
            const resident = filteredResidentsForViolation.find(r => String(r.lotNumber || r.lot_number) === String(lotVal));
            setViolationFormData(prev => ({
              ...prev,
              lotNumber: lotVal,
              residentName: resident ? (resident.fullName || resident.name || resident.residentName || `${resident.firstName || ''} ${resident.lastName || ''}`.trim()) : ''
            }));
          }}
          onSubmit={handleViolationSubmit}
          loading={modalLoading}
          uniqueBlocks={uniqueBlocks}
          filteredResidents={filteredResidentsForViolation}
          violationTypes={violationTypes.length > 0 ? violationTypes : [
            'Illegal Parking',
            'Waste Disposal',
            'Pet Violation',
            'Noise after hours',
            'Property Damage',
            'Unauthorized Construction',
            'Other'
          ]}
        />
      )}

      {showHomeownerModal && (
        <CreateHomeownerModal
          show={showHomeownerModal}
          onClose={() => setShowHomeownerModal(false)}
          formData={homeownerFormData}
          onInputChange={(e) => setHomeownerFormData({ ...homeownerFormData, [e.target.name]: e.target.value })}
          onSubmit={handleHomeownerSubmit}
          loading={modalLoading}
          onUsernameGenerated={(u) => setHomeownerFormData(prev => ({ ...prev, username: u }))}
          onPasswordGenerated={(p) => setHomeownerFormData(prev => ({ ...prev, password: p }))}
        />
      )}

      {showAdvanceModal && (
        <AdvancePaymentModal
          show={showAdvanceModal}
          onClose={() => setShowAdvanceModal(false)}
          residents={residents}
          onSuccess={() => {
            fetchDashboardData();
            fetchResidents();
          }}
        />
      )}

      {showNoticeModal && (
        <SendNoticeModal
          show={showNoticeModal}
          onClose={() => setShowNoticeModal(false)}
          uniqueBlocks={uniqueBlocks}
          residents={residents}
          onSuccess={() => {
            fetchDashboardData();
          }}
        />
      )}

      {showNotifyConfirm && (
        <ConfirmDialog
          show={showNotifyConfirm}
          title="Broadcast Payment Reminders"
          message="Are you sure you want to notify all homeowners with pending/unpaid dues?"
          confirmText="Send Notifications"
          cancelText="Cancel"
          confirmVariant="primary"
          loading={isNotifyingUnpaid}
          onConfirm={handleNotifyUnpaid}
          onCancel={() => {
            if (!isNotifyingUnpaid) setShowNotifyConfirm(false);
          }}
        />
      )}
    </div>
  );
};

export default Dashboard;
