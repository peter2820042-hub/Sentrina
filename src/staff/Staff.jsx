import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import Dashboard from '../components/shared/Dashboard';
import Violations from './pages/Violations';
import Reports from './pages/Reports';
import ViolationReports from '../components/shared/Violation';
import Profile from '../components/shared/Profile';
import Payments from './pages/Payments';
import Billing from './pages/Billing';
import Accounts from './pages/Accounts';
import Emergency from './pages/Emergency';
import PageTransition from '../layouts/PageTransition';
import useSidebar from '../hooks/useSidebar';

function Staff({ user, onLogout }) {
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
          <Sidebar role="staff" />
        </div>
      <div className="staff-content">
          <Routes>
            <Route index element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/dashboard" element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/accounts" element={renderPage("Accounts", <Accounts />)} />
            <Route path="/violations" element={renderPage("Violations", <Violations />)} />
            <Route path="/violation-reports" element={renderPage("Violation Reports", <ViolationReports role="staff" />)} />
            <Route path="/reports" element={renderPage("Reports", <Reports role="staff" user={user} />)} />
            <Route path="/profile" element={renderPage("Profile", <Profile user={user} />)} />
            <Route path="/payments" element={renderPage("Payments", <Payments />)} />
            <Route path="/billing" element={renderPage("Billing", <Billing user={user} />)} />
            <Route path="/emergency" element={renderPage("Emergency", <Emergency user={user} />)} />
          </Routes>
        </div>
    </div>
  );
}

export default Staff;
