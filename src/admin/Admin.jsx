import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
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
import ViolationReports from '../components/shared/Violation';
import Emergency from '../staff/pages/Emergency';
import PageTransition from '../layouts/PageTransition';
import useSidebar from '../hooks/useSidebar';

const pageMetaMap = {
  '/': { title: 'Dashboard', subtitle: 'Overview of community activities, analytics, and announcements' },
  '/dashboard': { title: 'Dashboard', subtitle: 'Overview of community activities, analytics, and announcements' },
  '/accounts': { title: 'Accounts', subtitle: 'Manage subdivision homeowners, authorized staff personnel, and registrations' },
  '/billing': { title: 'Billing', subtitle: 'Manage resident bills, invoices, and financial records' },
  '/payments': { title: 'Payments', subtitle: 'View and manage payment transactions and verification' },
  '/violations': { title: 'Violations', subtitle: 'Manage and monitor community policy infractions and reports' },
  '/violation-reports': { title: 'Violation Reports', subtitle: 'Review and manage violations reported by homeowners' },
  '/reports': { title: 'Reports', subtitle: 'Accounting data grids, audit logs, and reconciliation registries' },
  '/audit-logs': { title: 'Audit Logs', subtitle: 'Track, filter, and audit all system activities and user access records' },
  '/emergency': { title: 'Emergency', subtitle: 'Monitor urgent community incidents and safety dispatch logs' },
  '/profile': { title: 'Profile', subtitle: 'Manage administrator account credentials and personal settings' },
};

function Admin({ user, onLogout }) {
  const { sidebarOpen, sidebarRef, toggleSidebar } = useSidebar(false);
  const location = useLocation();

  const getPageMeta = () => {
    const path = location.pathname.toLowerCase().replace(/\/$/, '') || '/';
    return pageMetaMap[path] || { title: 'Admin Portal', subtitle: 'Sentrina Subdivision Management System' };
  };

  const { title, subtitle } = getPageMeta();

  return (
    <div className="staff-container">
      {sidebarOpen && (
        <div 
          className="sidebar-backdrop open" 
          onClick={() => toggleSidebar()} 
          aria-hidden="true" 
        />
      )}
      <div ref={sidebarRef} className={sidebarOpen ? 'sidebar-wrapper open' : 'sidebar-wrapper'}>
        <Sidebar role="admin" onClose={toggleSidebar} />
      </div>
      <div className="app-viewport-wrapper">
        <Header 
          pageName={title} 
          pageSubtitle={subtitle}
          onLogout={onLogout} 
          user={user} 
          onToggleSidebar={toggleSidebar} 
        />
        <main className="staff-content app-scroll-content">
          <PageTransition>
            <Routes>
              <Route index element={<Dashboard user={user} />} />
              <Route path="/dashboard" element={<Dashboard user={user} />} />
              <Route path="/accounts" element={<Accounts />} />
              <Route path="/billing" element={<Billing user={user} />} />
              <Route path="/payments" element={<Payments />} />
              <Route path="/violations" element={<Violations />} />
              <Route path="/violation-reports" element={<ViolationReports role="admin" />} />
              <Route path="/reports" element={<Reports role="admin" user={user} />} />
              <Route path="/audit-logs" element={<AuditLogs />} />
              <Route path="/emergency" element={<Emergency user={user} />} />
              <Route path="/profile" element={<Profile user={user} />} />
            </Routes>
          </PageTransition>
        </main>
      </div>
    </div>
  );
}

export default Admin;
