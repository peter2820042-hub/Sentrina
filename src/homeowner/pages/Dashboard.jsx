import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Dashboard.css';
import KpiCards from '../../components/dashboard/KpiCards';

function Dashboard({ user }) {
  const [kpis, setKpis] = useState({
    unpaidBills: 0,
    totalUnpaid: 0,
    pendingPayments: 0,
    activeViolations: 0,
    unreadAlerts: 0,
    expectedVisitors: 0,
  });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [recentBills, setRecentBills] = useState([]);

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
        const [billsRes, paymentsRes, violationsRes, outstandingRes, visitorsRes, notificationsRes] = await Promise.all([
          fetch(`/api/bills/user/${encodeURIComponent(lotNumber)}/unpaid`),
          fetch(`/api/payments/user/${encodeURIComponent(lotNumber)}`),
          fetch(`/api/violations/user/${encodeURIComponent(lotNumber)}`),
          fetch(`/api/payments/outstanding/${encodeURIComponent(lotNumber)}`),
          fetch(`/api/visitors/user/${encodeURIComponent(lotNumber)}`),
          fetch('/api/notifications/unread-count')
        ]);

        const billsData = await billsRes.json();
        const paymentsData = await paymentsRes.json();
        const violationsData = await violationsRes.json();
        const outstandingData = outstandingRes.ok ? await outstandingRes.json() : null;
        const visitorsData = visitorsRes.ok ? await visitorsRes.json() : [];
        const notifData = notificationsRes.ok ? await notificationsRes.json() : { count: 0 };

        const unpaidBills = Array.isArray(billsData) ? billsData : [];
        const pendingPayments = Array.isArray(paymentsData) ? paymentsData.filter(p => p.status?.toLowerCase() === 'pending') : [];
        const violations = Array.isArray(violationsData) ? violationsData.filter(v => v.status?.toLowerCase() === 'pending' || v.status?.toLowerCase() === 'unpaid') : [];
        const activeVisitors = Array.isArray(visitorsData) ? visitorsData.filter(v => v.status === 'expected' || v.status === 'arrived') : [];

        const totalUnpaid = outstandingData ? outstandingData.totalOutstanding : unpaidBills.reduce((sum, b) => sum + (parseFloat(b.amount) || 0), 0);

        setRecentBills(unpaidBills.slice(0, 3));
        setKpis({
          unpaidBills: unpaidBills.length,
          totalUnpaid: totalUnpaid,
          pendingPayments: pendingPayments.length,
          activeViolations: violations.length,
          expectedVisitors: activeVisitors.length,
          unreadAlerts: notifData.count || 0
        });
      } catch (err) {
        console.error('Error fetching data:', err);
      }
    };

    fetchData();
  }, [lotNumber]);

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount || 0);
  };

  const formatDate = (date) => {
    return date.toLocaleDateString('en-PH', {
      weekday: 'long',
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-PH', {
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="use-dashboard-container">
      {/* Dashboard Header */}
      <div className="use-dashboard-header">
        <div className="use-header-text">
          <h1 className="use-dashboard-title">Welcome back, {user?.fullName?.split(' ')[0] || user?.username || 'Resident'}!</h1>
          <p className="use-dashboard-subtitle">
            Calamba Sentrina Homeowner Portal • Block {user?.block || '-'}, Lot {user?.lotNumber || '-'}
          </p>
        </div>
        <div className="adm-datetime-section">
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

      {/* KPI Cards */}
      <KpiCards kpis={{ ...kpis, formatCurrency }} type="homeowner" />

      {/* Homeowner Quick Navigation Cards */}
      <div className="hd-quick-actions-grid">
        <Link to="/payment" className="hd-action-card">
          <div className="hd-card-info">
            <h4>Pay Bills &amp; Dues</h4>
            <p>{kpis.unpaidBills > 0 ? `${kpis.unpaidBills} pending bill item(s)` : 'All bills settled'}</p>
          </div>
        </Link>

        <Link to="/visitors" className="hd-action-card">
          <div className="hd-card-info">
            <h4>Expected Visitors</h4>
            <p>{kpis.expectedVisitors > 0 ? `${kpis.expectedVisitors} active pass record(s)` : 'Pre-register your guests'}</p>
          </div>
        </Link>

        <Link to="/violations" className="hd-action-card">
          <div className="hd-card-info">
            <h4>Violations &amp; Notices</h4>
            <p>{kpis.activeViolations > 0 ? `${kpis.activeViolations} active notice(s)` : 'Clean property record'}</p>
          </div>
        </Link>

        <Link to="/emergency" className="hd-action-card">
          <div className="hd-card-info">
            <h4>Security &amp; Emergency</h4>
            <p>Direct alert to guardhouse</p>
          </div>
        </Link>
      </div>

      {/* Overview Grid */}
      <div className="hd-bottom-grid">
        {/* Pending Bills Preview */}
        <div className="hd-widget-card">
          <div className="widget-header">
            <h3>Pending Payment Summary</h3>
            <Link to="/payment" className="widget-link">Manage bills</Link>
          </div>
          <div className="widget-body">
            {recentBills.length === 0 ? (
              <div className="clean-payment-state">
                <span className="clean-badge-icon">✓</span>
                <p>You have no pending dues! Account is completely up-to-date.</p>
              </div>
            ) : (
              <div className="mini-bills-list">
                {recentBills.map(b => (
                  <div key={b.id} className="mini-bill-item">
                    <div>
                      <strong>{b.billNumber}</strong>
                      <span className="mini-bill-sub">{b.billType} {b.billingPeriod ? `• ${b.billingPeriod}` : ''}</span>
                    </div>
                    <div className="mini-bill-amt">{formatCurrency(b.amount)}</div>
                  </div>
                ))}
                <Link to="/payment" className="btn-pay-now-widget">
                  Proceed to Payment ({formatCurrency(kpis.totalUnpaid)})
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;
