import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import './Dashboard.css';
import KpiCards from '../../components/dashboard/KpiCards';

function Dashboard({ user }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [activeAlertsCount, setActiveAlertsCount] = useState(0);
  const [expectedVisitorsCount, setExpectedVisitorsCount] = useState(0);
  const [insideVisitorsCount, setInsideVisitorsCount] = useState(0);
  const [totalLoggedIncidents, setTotalLoggedIncidents] = useState(0);
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [recentVisitors, setRecentVisitors] = useState([]);

  useEffect(() => {
    const timer = setInterval(() => setCurrentDate(new Date()), 60000);
    return () => clearInterval(timer);
  }, []);

  const fetchDashboardData = async () => {
    try {
      const [emergRes, visRes] = await Promise.all([
        fetch('/api/emergencies'),
        fetch('/api/visitors/all'),
      ]);

      if (emergRes.ok) {
        const emergData = await emergRes.json();
        if (Array.isArray(emergData)) {
          const active = emergData.filter(a => a.status === 'active' || a.status === 'pending');
          setActiveAlertsCount(active.length);
          setTotalLoggedIncidents(emergData.length);
          setRecentAlerts(emergData.slice(0, 4));
        }
      }

      if (visRes.ok) {
        const visData = await visRes.json();
        if (Array.isArray(visData)) {
          const expected = visData.filter(v => v.status === 'expected');
          const inside = visData.filter(v => v.status === 'arrived');
          setExpectedVisitorsCount(expected.length);
          setInsideVisitorsCount(inside.length);
          setRecentVisitors(visData.slice(0, 5));
        }
      }
    } catch (err) {
      console.error('Error fetching security dashboard data:', err);
    }
  };

  useEffect(() => {
    fetchDashboardData();
    const interval = setInterval(fetchDashboardData, 15000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    let mounted = true;
    const socketRef = { current: null };

    import('socket.io-client').then(({ io }) => {
      const socket = io('/');
      socketRef.current = socket;

      socket.on('newEmergencyAlert', (newAlert) => {
        if (!mounted) return;
        fetchDashboardData();

        try {
          const ctx = new (window.AudioContext || window.webkitAudioContext)();
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.type = 'square';
          osc.frequency.setValueAtTime(880, ctx.currentTime);
          gain.gain.setValueAtTime(0.1, ctx.currentTime);
          osc.start();
          setTimeout(() => osc.stop(), 800);
        } catch (e) {
          console.warn('AudioContext not supported', e);
        }
      });
    });

    return () => {
      mounted = false;
      if (socketRef.current) {
        socketRef.current.disconnect();
      }
    };
  }, []);

  const kpis = {
    activeAlerts: activeAlertsCount,
    expectedVisitors: expectedVisitorsCount,
    insideVisitors: insideVisitorsCount,
    activeIncidents: totalLoggedIncidents,
  };

  return (
    <div className="guard-dashboard-container">
      <div className="guard-dashboard-header">
        <div className="guard-header-text">
          <h1 className="guard-dashboard-title">
            Gate &amp; Physical Security Operations
          </h1>
          <p className="guard-dashboard-subtitle">
            Welcome back, Officer {user?.username || 'Security'} • Active Gate Station Monitor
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

      {/* Security Operational Status Summary (KPI Cards) */}
      <KpiCards kpis={kpis} type="guard" />

      {/* Security Quick Actions */}
      <div className="gd-quick-grid">
        <Link to="/visitors" className="gd-action-box">
          <div>
            <h4>Gate Visitor Log &amp; Verification</h4>
            <p>Verify passes, grant time-in, or register walk-ins</p>
          </div>
        </Link>

        <Link to="/emergency" className="gd-action-box alert-box">
          <div>
            <h4>Emergency Response Station</h4>
            <p>Immediate action and distress signal management</p>
          </div>
        </Link>

        <Link to="/incident-logging" className="gd-action-box">
          <div>
            <h4>Log Community Incident</h4>
            <p>Record observed infractions, disputes, or security reports</p>
          </div>
        </Link>
      </div>

      {/* Live Operational Monitoring Split */}
      <div className="gd-live-grid">
        {/* Gate Activity List */}
        <div className="gd-card">
          <div className="gd-card-head">
            <h3>Recent Gate Visitor Activities</h3>
            <Link to="/visitors" className="gd-head-link">View all</Link>
          </div>
          <div className="gd-card-body">
            {recentVisitors.length === 0 ? (
              <p className="gd-empty-text">No visitor entries recorded yet today.</p>
            ) : (
              <div className="gd-vis-list">
                {recentVisitors.map(v => (
                  <div key={v.id} className="gd-vis-row">
                    <div>
                      <strong>{v.visitor_name}</strong>
                      <span className="gd-vis-meta">To: Lot {v.lot_number} ({v.resident_name || 'Resident'})</span>
                    </div>
                    <div className="gd-vis-right">
                      {v.plate_number && <span className="gd-plate-pill">{v.plate_number}</span>}
                      <span className={`status-pill ${v.status}`}>{v.status}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Real-time Emergency Feed */}
        <div className="gd-card">
          <div className="gd-card-head">
            <h3>Emergency Alerts Feed</h3>
            <Link to="/emergency" className="gd-head-link">Station view</Link>
          </div>
          <div className="gd-card-body">
            {recentAlerts.length === 0 ? (
              <div className="gd-all-safe">
                <h4>Guarded &amp; Peaceful</h4>
                <p>No active distress calls reported across Calamba Sentrina.</p>
              </div>
            ) : (
              <div className="gd-alerts-list">
                {recentAlerts.map(a => (
                  <div key={a.id} className={`gd-alert-feed-item ${a.status === 'active' ? 'active-critical' : ''}`}>
                    <div>
                      <strong>{a.type || 'EMERGENCY ALERT'} • Lot {a.lot_number || a.lotNumber}</strong>
                      <p>{a.description || a.message || 'Distress signal triggered'}</p>
                      <small>{a.created_at ? new Date(a.created_at).toLocaleTimeString('en-PH', { hour: '2-digit', minute: '2-digit' }) : ''}</small>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;