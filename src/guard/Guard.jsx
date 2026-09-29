import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import Dashboard from './pages/Dashboard';
import EmergencyAlerts from './pages/EmergencyAlerts';
import IncidentLogging from './pages/IncidentLogging';
import VisitorLog from './pages/VisitorLog';
import Profile from '../components/shared/Profile';
import PageTransition from '../layouts/PageTransition';
import ErrorBoundary from '../contexts/ErrorBoundary';
import useSidebar from '../hooks/useSidebar';

function Guard({ user, onLogout }) {
  const { sidebarOpen, sidebarRef, toggleSidebar } = useSidebar(false);

  const renderPage = (pageName, children) => (
    <>
      <Header pageName={pageName} onLogout={onLogout} user={user} onToggleSidebar={toggleSidebar} />
      <PageTransition>{children}</PageTransition>
    </>
  );

  return (
    <div className="staff-container">
      <div ref={sidebarRef} className={sidebarOpen ? 'sidebar-wrapper open' : 'sidebar-wrapper'}>
          <Sidebar role="guard" />
        </div>
      <div className="staff-content">
        <ErrorBoundary fullPage={false}>
          <Routes>
            <Route index element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/dashboard" element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/visitors" element={renderPage("Visitor Management", <VisitorLog user={user} />)} />
            <Route path="/emergency" element={renderPage("Emergency Alerts", <EmergencyAlerts user={user} />)} />
            <Route path="/incident-logging" element={renderPage("Incident Logging", <IncidentLogging user={user} />)} />
            <Route path="/profile" element={renderPage("Profile", <Profile user={user} />)} />
          </Routes>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default Guard;
