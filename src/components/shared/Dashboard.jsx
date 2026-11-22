import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
import { useBilling } from '../../hooks/useBilling';
import {
  getRegisteredBlocks,
  getRegisteredResidents,
  getRegisteredResidentsForBlock,
  getResidentLot
} from '../../utils/registeredResidences';

const getEndOfMonthDate = (dateIssued) => {
  if (!dateIssued) return '';
  const date = new Date(dateIssued);
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;
};

const getDefaultBillFormData = () => {
  const now = new Date();
  const today = now.toISOString().split('T')[0];
  return {
    block: '',
    lotNumber: '',
    residentName: '',
    billType: 'Monthly Dues',
    amount: '1000',
    dateIssued: today,
    dueDate: getEndOfMonthDate(today),
    billingPeriod: `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`,
    status: 'pending'
  };
};

const Dashboard = ({ user }) => {
  const { showToast, dismissToast } = useToast();
  const { saveBill } = useBilling();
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

  const [billFormData, setBillFormData] = useState(getDefaultBillFormData);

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
    property_ownership_type: 'Homeowner'
  });
  const [emailError, setEmailError] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);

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

  const checkEmailAvailability = useCallback(async (emailToCheck) => {
    if (!emailToCheck || !emailToCheck.includes('@')) {
      setEmailError('');
      return;
    }
    setCheckingEmail(true);
    setEmailError('');
    try {
      const response = await fetch(`/api/check-email?email=${encodeURIComponent(emailToCheck)}`);
      const data = await response.json();
      if (!response.ok || data.taken) {
        setEmailError('Email is already registered');
        showToast('error', 'Email is already registered', { key: 'email-taken' });
      } else {
        dismissToast('email-taken');
      }
    } catch {
      // Ignore network errors for async check
    } finally {
      setCheckingEmail(false);
    }
  }, [showToast, dismissToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkEmailAvailability(homeownerFormData.email);
    }, 500);
    return () => clearTimeout(timer);
  }, [homeownerFormData.email, checkEmailAvailability]);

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
        setUniqueBlocks(getRegisteredBlocks(list));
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

  const openBillModal = () => {
    setBillFormData(getDefaultBillFormData());
    setDuplicateExists(false);
    setDuplicateBill(null);
    setShowBillModal(true);
  };

  const handleBillBlockChange = (event) => {
    setBillFormData((prev) => ({
      ...prev,
      block: event.target.value,
      lotNumber: '',
      residentName: ''
    }));
  };

  const handleBillInputChange = (event) => {
    const { name, value } = event.target;
    const nextFormData = { [name]: value };

    if (name === 'billType') {
      const standardRates = {
        'Monthly Dues': 1000,
        'Association Fee': 1000,
        'Security Fee': 500,
        'Maintenance Fee': 450
      };
      nextFormData.amount = String(standardRates[value] || 1000);
    } else if (name === 'dateIssued' && value) {
      const issuedDate = new Date(value);
      nextFormData.dueDate = getEndOfMonthDate(value);
      nextFormData.billingPeriod = `${issuedDate.getFullYear()}-${String(issuedDate.getMonth() + 1).padStart(2, '0')}`;
    } else if (name === 'lotNumber') {
      const selectedResident = filteredResidentsForBill.find(
        (resident) => getResidentLot(resident) === String(value)
      );
      nextFormData.residentName = selectedResident
        ? selectedResident.fullName || selectedResident.name || `${selectedResident.firstName || ''} ${selectedResident.lastName || ''}`.trim()
        : '';
    }

    setBillFormData((prev) => ({ ...prev, ...nextFormData }));
  };

  const handleBillSubmit = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (!billFormData.block || !billFormData.lotNumber) {
      showToast('warning', 'Please select block and lot for the bill.');
      return;
    }
    const numAmount = parseFloat(billFormData.amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      showToast('warning', 'Please enter a valid bill amount.');
      return;
    }

    try {
      setModalLoading(true);
      const result = await saveBill({
        lotNumber: billFormData.lotNumber,
        block: billFormData.block,
        residentName: billFormData.residentName,
        billType: billFormData.billType,
        amount: numAmount,
        dateIssued: billFormData.dateIssued,
        dueDate: billFormData.dueDate,
        status: billFormData.status,
        billingPeriod: billFormData.billingPeriod
      });
      if (!result.success) return;

      setBillFormData(getDefaultBillFormData());
      setTimeout(() => setShowBillModal(false), 1500);
      fetchDashboardData();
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
    
    if (emailError || checkingEmail) {
      showToast('error', emailError || 'Please wait for email verification.', { key: 'signin-error' });
      return;
    }

    try {
      setModalLoading(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const fullName = `${homeownerFormData.first_name.trim()} ${homeownerFormData.last_name.trim()}`.trim();
      const res = await fetch('/api/homeowners', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          first_name: homeownerFormData.first_name,
          last_name: homeownerFormData.last_name,
          full_name: fullName,
          email: homeownerFormData.email,
          phone: homeownerFormData.phone,
          block: homeownerFormData.block,
          lot_number: homeownerFormData.lot_number,
          property_ownership_type: homeownerFormData.property_ownership_type
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to register homeowner');
      showToast('Homeowner registered successfully!', 'success');
      setShowHomeownerModal(false);
      setHomeownerFormData({
        first_name: '',
        last_name: '',
        email: '',
        phone: '',
        block: '',
        lot_number: '',
        property_ownership_type: 'Homeowner'
      });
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

  const registeredResidents = getRegisteredResidents(residents);
  const filteredResidentsForBill = billFormData.block
    ? getRegisteredResidentsForBlock(registeredResidents, billFormData.block)
    : registeredResidents;
  const filteredResidentsForViolation = violationFormData.block
    ? getRegisteredResidentsForBlock(registeredResidents, violationFormData.block)
    : [];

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
                    onClick={openBillModal}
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
          onInputChange={handleBillInputChange}
          onBlockChange={handleBillBlockChange}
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
            const lotVal = String(e?.target ? e.target.value : e);
            const resident = filteredResidentsForViolation.find(r => getResidentLot(r) === lotVal);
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
          confirmText="Confirm"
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
