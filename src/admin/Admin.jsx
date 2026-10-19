import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import Dashboard from '../components/shared/Dashboard';
import Accounts from './pages/Accounts';
import Billing from './pages/Billing';
import Payments from './pages/Payments';
import Violations from './pages/Violations';
import Reports from './pages/Reports';
import AuditLogs from './pages/AuditLogs';
import Profile from '../components/shared/Profile';
import BlankPage from './pages/BlankPage';
import ViolationReports from '../components/shared/Violation';
import Emergency from '../staff/pages/Emergency';
import PageTransition from '../layouts/PageTransition';
import useSidebar from '../hooks/useSidebar';

function Admin({ user, onLogout }) {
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
          <Sidebar role="admin" />
        </div>
      <div className="staff-content">
          <Routes>
            <Route index element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/dashboard" element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/accounts" element={renderPage("Accounts", <Accounts />)} />
            <Route path="/billing" element={renderPage("Billing", <Billing user={user} />)} />
            <Route path="/payments" element={renderPage("Payments", <Payments />)} />
            <Route path="/violations" element={renderPage("Violations", <Violations />)} />
            <Route path="/violation-reports" element={renderPage("Violation Reports", <ViolationReports role="admin" />)} />
            <Route path="/reports" element={renderPage("Reports", <Reports role="admin" />)} />
            <Route path="/audit-logs" element={renderPage("Audit Logs", <AuditLogs />)} />
            <Route path="/blank-page" element={renderPage("Blank Page", <BlankPage user={user} />)} />
            <Route path="/emergency" element={renderPage("Emergency", <Emergency user={user} />)} />
            <Route path="/profile" element={renderPage("Profile", <Profile user={user} />)} />
          </Routes>
      </div>
    </div>
  );
}

export default Admin;
