import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import './Dashboard.css';
import '../../components/modals/SendNoticeModal.css';
import KpiCards from '../../components/dashboard/KpiCards';
import DataEmptyState from '../../components/shared/DataEmptyState';
import ChangeHouseModal from '../../components/modals/ChangeHouseModal';
import { useToast } from '../../contexts/ToastContext';

function Dashboard({ user }) {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [selectedNoticeModal, setSelectedNoticeModal] = useState(null);
  const [kpis, setKpis] = useState({
    unpaidBills: 0,
    totalUnpaid: 0,
    pendingPayments: 0,
    activeViolations: 0,
    unreadAlerts: 0,
  });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [recentBills, setRecentBills] = useState([]);
  const [allUserBills, setAllUserBills] = useState([]);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [notices, setNotices] = useState([]);

  // House information state for required initial modal popup
  const [houseInfo, setHouseInfo] = useState(null);
  const [showHouseModal, setShowHouseModal] = useState(false);
  const [houseSaving, setHouseSaving] = useState(false);

  const lotNumber = user?.lotNumber;
  const userId = user?.id;

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  useEffect(() => {
    if (!lotNumber) return;

    const fetchData = async () => {
      try {
        const [billsRes, allBillsRes, paymentsRes, violationsRes, outstandingRes] = await Promise.all([
          fetch(`/api/bills/user/${encodeURIComponent(lotNumber)}/unpaid`),
          fetch(`/api/bills/user/${encodeURIComponent(lotNumber)}`),
          fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}`),
          fetch(`/api/violations/user/${encodeURIComponent(lotNumber)}`),
          fetch(`/api/payments/outstanding/${encodeURIComponent(lotNumber)}`)
        ]);

        const billsData = await billsRes.json();
        const allBillsData = allBillsRes.ok ? await allBillsRes.json() : [];
        const paymentsData = await paymentsRes.json();
        const violationsData = await violationsRes.json();
        const outstandingData = outstandingRes.ok ? await outstandingRes.json() : null;
        const unpaidBills = Array.isArray(billsData) ? billsData : [];
        const allBills = Array.isArray(allBillsData) ? allBillsData : [];
        const payments = Array.isArray(paymentsData) ? paymentsData : [];
        const pendingPayments = payments.filter(p => p.status?.toLowerCase() === 'pending');
        const violations = Array.isArray(violationsData) ? violationsData.filter(v => v.status?.toLowerCase() === 'pending' || v.status?.toLowerCase() === 'unpaid') : [];

        const totalUnpaid = outstandingData ? outstandingData.totalOutstanding : unpaidBills.reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0);

        // Find nearest due date for active unpaid bills
        const validUnpaidWithDue = unpaidBills
          .filter(b => b.dueDate)
          .map(b => ({ ...b, dueTime: new Date(b.dueDate).getTime() }))
          .sort((a, b) => a.dueTime - b.dueTime);

        let nextDueDateFormatted = 'No Dues';
        let dueReminderText = 'All caught up!';

        if (validUnpaidWithDue.length > 0) {
          const nearestBill = validUnpaidWithDue[0];
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const dueDay = new Date(nearestBill.dueDate);
          dueDay.setHours(0, 0, 0, 0);
          const diffDays = Math.ceil((dueDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

          nextDueDateFormatted = new Date(nearestBill.dueDate).toLocaleDateString('en-PH', {
            month: 'long',
            day: 'numeric'
          });

          if (diffDays < 0) {
            dueReminderText = `${Math.abs(diffDays)}d overdue`;
          } else if (diffDays === 0) {
            dueReminderText = 'Due today!';
          } else if (diffDays === 1) {
            dueReminderText = 'Due tomorrow';
          } else {
            dueReminderText = `${diffDays} days remaining`;
          }
        }

        setRecentBills(unpaidBills.slice(0, 3));
        setAllUserBills(allBills);
        setPaymentHistory(payments);
        setKpis(prev => ({
          ...prev,
          unpaidBills: unpaidBills.length,
          totalUnpaid: totalUnpaid,
          pendingPayments: pendingPayments.length,
          activeViolations: violations.length,
          nextDueDateFormatted,
          dueReminderText
        }));
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, [lotNumber]);

  useEffect(() => {
    if (!userId) return;

    const refreshNotifications = async () => {
      try {
        const [notificationsRes, unreadCountRes] = await Promise.all([
          fetch('/api/notifications/my-notifications?page=1&limit=5'),
          fetch('/api/notifications/unread-count')
        ]);
        if (!notificationsRes.ok || !unreadCountRes.ok) {
          throw new Error('Failed to refresh dashboard notifications');
        }

        const notificationsData = await notificationsRes.json();
        const unreadCountData = await unreadCountRes.json();
        setNotices(Array.isArray(notificationsData?.data) ? notificationsData.data : []);
        setKpis(prev => ({ ...prev, unreadAlerts: unreadCountData.count || 0 }));
      } catch (err) {
        console.error('Error refreshing dashboard notifications:', err);
      }
    };

    refreshNotifications();
    window.addEventListener('notifications_updated', refreshNotifications);
    return () => window.removeEventListener('notifications_updated', refreshNotifications);
  }, [userId]);

  useEffect(() => {
    if (!userId) return;

    const checkHouseInfo = async () => {
      try {
        const res = await fetch(`/api/profile/house/${userId}?t=${Date.now()}`, {
          headers: { 'Cache-Control': 'no-cache' }
        });
        if (res.ok) {
          const data = await res.json();
          const info = data.houseInfo || {};
          setHouseInfo(info);

          // Check if newly created or incomplete house details
          const isMissingInfo =
            !info.property_ownership_type ||
            !info.emergency_contact ||
            !info.emergency_phone ||
            !info.emergency_relationship;

          if (isMissingInfo) {
            setShowHouseModal(true);
          }
        }
      } catch (err) {
        console.error('Error checking house info:', err);
      }
    };

    checkHouseInfo();
  }, [userId]);

  const handleSaveHouseInfo = async (formData) => {
    setHouseSaving(true);
    try {
      const payload = {
        ...formData,
        propertyOwnershipType: formData.property_ownership_type,
        emergencyContact: formData.emergency_contact,
        emergencyRelationship: formData.emergency_relationship,
        emergencyPhone: formData.emergency_phone,
        emergency_address: formData.emergency_address
      };

      const response = await fetch(`/api/profile/house/${userId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        const result = await response.json();
        if (result.houseInfo) {
          setHouseInfo(result.houseInfo);
        }
        setShowHouseModal(false);
        showToast('success', 'House information saved successfully!');
      } else {
        const errorData = await response.json().catch(() => ({}));
        showToast('error', errorData.error || 'Failed to save house information');
      }
    } catch (error) {
      console.error('Error saving house info:', error);
      showToast('error', 'Error saving house information. Please try again.');
    } finally {
      setHouseSaving(false);
    }
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount || 0);
  };

  // Generate 6-Month Payment Line Graph Data (Paid: Green, Unpaid: Yellow, Overdue: Red)
  const chartData = useMemo(() => {
    const months = [];
    const now = new Date();
    
    // Past 6 months
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('en-PH', { month: 'short', year: '2-digit' });
      months.push({ key, label, paidAmount: 0, unpaidAmount: 0, overdueAmount: 0 });
    }

    // 1. Paid Payments
    const paidTransactions = paymentHistory.filter(
      p => (p.status?.toLowerCase() === 'paid' || p.status?.toLowerCase() === 'approved') && (p.date || p.paymentDate)
    );

    paidTransactions.forEach(p => {
      const pDate = new Date(p.date || p.paymentDate);
      if (!isNaN(pDate.getTime())) {
        const key = `${pDate.getFullYear()}-${String(pDate.getMonth() + 1).padStart(2, '0')}`;
        const match = months.find(m => m.key === key);
        if (match) {
          match.paidAmount += parseFloat(p.amount || 0);
        }
      }
    });

    // 2. Unpaid & Overdue Bills (Combine allUserBills and recentBills to ensure no unpaid bills are missed)
    const combinedBills = [...allUserBills];
    recentBills.forEach(rb => {
      if (!combinedBills.some(cb => cb.id === rb.id)) {
        combinedBills.push(rb);
      }
    });

    combinedBills.forEach(b => {
      const st = (b.status || '').toLowerCase();
      // If bill is paid, skip here since it's already recorded in paidTransactions
      if (st === 'paid' || st === 'approved') return;

      // Extract date: try dueDate, then dateIssued, then created_at, or fallback to current month
      let bDate = b.dueDate ? new Date(b.dueDate) : (b.dateIssued ? new Date(b.dateIssued) : (b.created_at ? new Date(b.created_at) : null));
      
      let key = null;
      if (bDate && !isNaN(bDate.getTime())) {
        key = `${bDate.getFullYear()}-${String(bDate.getMonth() + 1).padStart(2, '0')}`;
      } else {
        // Fallback to latest/current month in view
        key = months[months.length - 1]?.key;
      }

      let match = months.find(m => m.key === key);
      // If the bill's month is older than the 6-month window or in the future, accumulate it in the appropriate visible month
      if (!match) {
        if (bDate && bDate < new Date(months[0].key + '-01')) {
          match = months[0]; // Oldest month in 6-month window
        } else {
          match = months[months.length - 1]; // Current month
        }
      }

      if (match) {
        const isOverdue = st === 'overdue' || (b.dueDate && new Date(b.dueDate) < now);
        const billAmt = parseFloat(b.amount || 0);

        if (isOverdue) {
          match.overdueAmount += billAmt;
        } else {
          match.unpaidAmount += billAmt;
        }
      }
    });

    return months;
  }, [paymentHistory, allUserBills, recentBills]);

  return (
    <div className="use-dashboard-container">
      {/* Dashboard Header */}
      <div className="use-dashboard-header">
        <div className="use-header-text">
          <span className="use-dashboard-eyebrow">Homeowner dashboard</span>
          <h1 className="use-dashboard-title">Welcome back, {user?.fullName?.split(' ')[0] || user?.username || 'Resident'}!</h1>
          <p className="use-dashboard-subtitle">
            Calamba Sentrina Homeowner Portal Blk {user?.block || '-'}, Lot {user?.lotNumber || '-'}
          </p>
        </div>
        <div className="hd-datetime-section">
          <span className="hd-date-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8">
              <rect x="3" y="5" width="18" height="16" rx="2" />
              <path d="M16 3v4M8 3v4M3 10h18" />
            </svg>
          </span>
          <div className="hd-date-section">
            <span className="hd-current-date">
              {currentDate.toLocaleDateString('en-PH', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
            </span>
            <span className="hd-current-time">
              {currentDate.toLocaleTimeString('en-PH', { hour: 'numeric', minute: '2-digit' })}
            </span>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <KpiCards kpis={{ ...kpis, formatCurrency }} type="homeowner" />

      {/* Overview Grid */}
      <div className="hd-bottom-grid">
        {/* Payment Activity Trend (Matches Admin Charts) */}
        <div className="hd-dashboard-panel">
          <div className="hd-panel-header hd-panel-header-chart">
            <div>
              <h3>Payment Activity Trend</h3>
              <span>Monthly payments breakdown</span>
            </div>
            <div className="hd-chart-legend">
              <div className="hd-chart-legend-item">
                <span className="hd-chart-legend-dot paid"></span>
                <span>Paid</span>
              </div>
              <div className="hd-chart-legend-item">
                <span className="hd-chart-legend-dot unpaid"></span>
                <span>Unpaid</span>
              </div>
              <div className="hd-chart-legend-item">
                <span className="hd-chart-legend-dot overdue"></span>
                <span>Overdue</span>
              </div>
            </div>
          </div>

          <div className="hd-payment-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -10, bottom: 0 }}>
                <defs>
                  {/* Paid Wave (Emerald) */}
                  <linearGradient id="wavePaid" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.45} />
                    <stop offset="90%" stopColor="#10b981" stopOpacity={0.02} />
                  </linearGradient>
                  {/* Unpaid Wave (Amber / Yellow) */}
                  <linearGradient id="waveUnpaid" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#f59e0b" stopOpacity={0.4} />
                    <stop offset="90%" stopColor="#f59e0b" stopOpacity={0.02} />
                  </linearGradient>
                  {/* Overdue Wave (Red) */}
                  <linearGradient id="waveOverdue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ef4444" stopOpacity={0.4} />
                    <stop offset="90%" stopColor="#ef4444" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} horizontal={true} />
                <XAxis 
                  dataKey="label" 
                  tick={{ fontSize: 11, fill: '#333333' }} 
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                />
                <YAxis 
                  tick={{ fontSize: 11, fill: '#333333' }} 
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(val) => `₱${val >= 1000 ? `${(val/1000).toFixed(0)}k` : val}`}
                />
                <Tooltip 
                  formatter={(value, name) => [formatCurrency(value), name]}
                  labelFormatter={(label) => `Month: ${label}`}
                  contentStyle={{
                    backgroundColor: '#ffffff',
                    color: '#333333',
                    border: '1px solid #e2e8f0',
                    borderRadius: '8px',
                    boxShadow: '0 8px 24px rgba(11,34,57,0.12)',
                    fontSize: '12px',
                  }}
                  itemStyle={{ color: '#333333' }}
                  labelStyle={{ color: '#475569', fontWeight: 600, marginBottom: 4 }}
                />
                {/* Amber / Yellow Wave: Unpaid */}
                <Area 
                  type="monotone" 
                  dataKey="unpaidAmount" 
                  name="Unpaid"
                  stroke="#f59e0b" 
                  strokeWidth={2.5} 
                  fillOpacity={1}
                  fill="url(#waveUnpaid)"
                  dot={{ r: 3.5, fill: '#f59e0b', strokeWidth: 1.5, stroke: '#ffffff' }}
                  activeDot={{ r: 6, fill: '#d97706', stroke: '#ffffff', strokeWidth: 2 }}
                />
                {/* Red Wave: Overdue */}
                <Area 
                  type="monotone" 
                  dataKey="overdueAmount" 
                  name="Overdue"
                  stroke="#ef4444" 
                  strokeWidth={2.5} 
                  fillOpacity={1}
                  fill="url(#waveOverdue)"
                  dot={{ r: 3.5, fill: '#ef4444', strokeWidth: 1.5, stroke: '#ffffff' }}
                  activeDot={{ r: 6, fill: '#dc2626', stroke: '#ffffff', strokeWidth: 2 }}
                />
                {/* Emerald Green Wave: Paid (Rendered last so the 0-baseline is green when empty) */}
                <Area 
                  type="monotone" 
                  dataKey="paidAmount" 
                  name="Paid"
                  stroke="#10b981" 
                  strokeWidth={2.8} 
                  fillOpacity={1}
                  fill="url(#wavePaid)"
                  dot={{ r: 3.5, fill: '#10b981', strokeWidth: 1.5, stroke: '#ffffff' }}
                  activeDot={{ r: 6, fill: '#059669', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Community & Account Notices Section */}
        <div className="hd-dashboard-panel">
          <div className="hd-panel-header">
            <div>
              <h3>Community &amp; Account Notices</h3>
              <span>Official reminders, billing alerts, and HOA notices</span>
            </div>
            {kpis.unreadAlerts > 0 && (
              <span className="hd-notice-count">
                {kpis.unreadAlerts} New
              </span>
            )}
          </div>

          <div className="alerts-list hd-notices-list">
            {notices.length === 0 ? (
              <DataEmptyState
                title="No recent notices"
                message="There are no recent notices or announcements."
              />
            ) : (
              notices.map((notice) => {
                const isUnread = (notice.status || '').toLowerCase() === 'unread';
                const rawDate = notice.created_at || notice.createdAt;
                const dateObj = rawDate ? new Date(rawDate) : null;
                const dateStr = dateObj
                  ? dateObj.toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) + ' • ' + dateObj.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' })
                  : '';

                const handleNoticeClick = async () => {
                  if (isUnread) {
                    try {
                      const response = await fetch(`/api/notifications/${notice.id}/read`, { method: 'PUT' });
                      if (!response.ok) {
                        throw new Error(`Failed to mark notice as read (${response.status})`);
                      }
                      setNotices(prev => prev.map(n => n.id === notice.id ? { ...n, status: 'read' } : n));
                      setKpis(prev => ({ ...prev, unreadAlerts: Math.max((prev.unreadAlerts || 1) - 1, 0) }));
                      window.dispatchEvent(new Event('notifications_updated'));
                    } catch (e) {
                      console.error('Error marking dashboard notice as read:', e);
                    }
                  }
                  // Open detail modal / navigate
                  setSelectedNoticeModal(notice);
                };

                return (
                  <div
                    key={notice.id}
                    className={`alert-item hd-clickable-notice ${isUnread ? 'unread' : ''}`}
                    onClick={handleNoticeClick}
                    style={{
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                    title="Click to view notice details"
                  >
                    {/* bullet removed */}
                    <div className="alert-content">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
                        <span className="alert-title" style={{ fontWeight: 700, color: '#0f172a' }}>{notice.title || 'HOA Notice'}</span>
                        {dateStr && <span className="alert-time" style={{ fontSize: '11px', color: '#64748b' }}>{dateStr}</span>}
                      </div>
                      <p className="alert-msg" style={{ margin: '4px 0 0 0', color: '#475569', fontSize: '12.5px', lineHeight: 1.4 }}>{notice.message}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Notice Detail Modal */}
      {selectedNoticeModal && (() => {
        const typeStr = (selectedNoticeModal.type || 'Notice').replace(/_/g, ' ').toUpperCase();
        const isBillingReminder = typeStr.includes('BILL') || selectedNoticeModal.title?.toLowerCase().includes('fee') || selectedNoticeModal.title?.toLowerCase().includes('dues');

        return (
          <div className="sn-modal-overlay" onClick={() => setSelectedNoticeModal(null)}>
            <div className="sn-modal-card" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '540px' }}>
              <div className="sn-modal-header" style={{ padding: '20px 24px 16px', borderBottom: 'none', background: '#FFFFFF' }}>
                <h2 className="sn-modal-title" style={{ fontSize: '1.25rem', fontWeight: 800, color: '#0F172A', marginTop: '6px' }}>
                  {selectedNoticeModal.title || 'Community Notice'}
                </h2>
                <p className="sn-modal-subtitle" style={{ fontSize: '0.82rem', color: '#64748B' }}>
                  {(() => {
                    const raw = selectedNoticeModal.created_at || selectedNoticeModal.createdAt;
                    if (!raw) return 'Recent Notice';
                    const d = new Date(raw);
                    return d.toLocaleDateString('en-PH', {
                      weekday: 'long',
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    }) + ' at ' + d.toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' });
                  })()}
                </p>
                <button
                  type="button"
                  className="sn-close-btn"
                  onClick={() => setSelectedNoticeModal(null)}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              <div className="sn-modal-form" style={{ padding: '20px 24px' }}>
                <div style={{
                  background: '#FFFFFF',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '18px 20px',
                  fontSize: '14px',
                  color: '#1E293B',
                  lineHeight: '1.65',
                  whiteSpace: 'pre-wrap',
                  boxShadow: 'none'
                }}>
                  {selectedNoticeModal.message}
                </div>
              </div>

              {/* Show footer action only if it has an actionable route (e.g. Bill payment or Violation); Announcements have no footer button */}
              {(selectedNoticeModal.title?.toLowerCase().includes('bill') ||
                selectedNoticeModal.title?.toLowerCase().includes('fee') ||
                selectedNoticeModal.title?.toLowerCase().includes('dues') ||
                selectedNoticeModal.title?.toLowerCase().includes('payment') ||
                isBillingReminder ||
                selectedNoticeModal.title?.toLowerCase().includes('violation')) && (
                <div className="sn-modal-footer" style={{ padding: '16px 24px', display: 'flex', justifyContent: 'flex-end', gap: '10px', alignItems: 'center', background: '#FFFFFF', borderTop: 'none' }}>
                  {(selectedNoticeModal.title?.toLowerCase().includes('bill') ||
                    selectedNoticeModal.title?.toLowerCase().includes('fee') ||
                    selectedNoticeModal.title?.toLowerCase().includes('dues') ||
                    selectedNoticeModal.title?.toLowerCase().includes('payment') ||
                    isBillingReminder) ? (
                    <button
                      type="button"
                      className="sn-btn-submit"
                      onClick={() => {
                        setSelectedNoticeModal(null);
                        navigate('/bills');
                      }}
                    >
                      Go to Bills &amp; Pay
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="sn-btn-submit"
                      onClick={() => {
                        setSelectedNoticeModal(null);
                        navigate('/violations');
                      }}
                    >
                      View Violations
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      <ChangeHouseModal
        show={showHouseModal}
        houseInfo={houseInfo}
        onSave={handleSaveHouseInfo}
        saving={houseSaving}
        user={user}
        isRequired={true}
      />
    </div>
  );
}

export default Dashboard;
