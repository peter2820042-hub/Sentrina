import React, { useState, useEffect } from 'react';
import './Dashboard.css';
import KpiCards from '../dashboard/KpiCards';
import DashboardCharts from '../dashboard/DashboardCharts';

const Dashboard = ({ user }) => {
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

  useEffect(() => {
    const fetchData = async () => {
      try {
        setDashboardError('');
        const token = localStorage.getItem('token') || sessionStorage.getItem('token');
        const headers = {};
        if (token) {
          headers['Authorization'] = `Bearer ${token}`;
        }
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

    fetchData();

    window.addEventListener('dashboard_update', fetchData);
    return () => {
      window.removeEventListener('dashboard_update', fetchData);
    };
  }, []);

  const role = user?.role || 'admin';
  const displayName = user?.fullName?.split(' ')[0] || user?.username || (role.charAt(0).toUpperCase() + role.slice(1));

  return (
    <div className="adm-dashboard-container">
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

      <div className="adm-kpi-section">
        <KpiCards kpis={{ ...kpis, formatCurrency }} type="dashboard" />
      </div>

      {dashboardError && (
        <div className="adm-chart-card">
          <div className="adm-no-data">{dashboardError}</div>
        </div>
      )}
      {!dashboardError && <DashboardCharts data={chartData} />}
    </div>
  );
};

export default Dashboard;
