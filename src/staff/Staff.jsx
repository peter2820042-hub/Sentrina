import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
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

const pageMetaMap = {
  '/': { title: 'Dashboard', subtitle: 'Overview of community activities, analytics, and announcements' },
  '/dashboard': { title: 'Dashboard', subtitle: 'Overview of community activities, analytics, and announcements' },
  '/accounts': { title: 'Accounts', subtitle: 'Subdivision homeowners and resident directory' },
  '/billing': { title: 'Billing', subtitle: 'Manage resident bills, invoices, and payment receipts' },
  '/payments': { title: 'Payments', subtitle: 'View and process resident transactions' },
  '/violations': { title: 'Violations', subtitle: 'Monitor community infractions and security policies' },
  '/violation-reports': { title: 'Violation Reports', subtitle: 'Review and manage reported violations' },
  '/reports': { title: 'Reports', subtitle: 'Community registries and financial reports' },
  '/emergency': { title: 'Emergency', subtitle: 'Incident alerts and security dispatch records' },
  '/profile': { title: 'Profile', subtitle: 'Staff account credentials and personal details' },
};

function Staff({ user, onLogout }) {
  const { sidebarOpen, sidebarRef, toggleSidebar } = useSidebar(false);
  const location = useLocation();

  const getPageMeta = () => {
    const path = location.pathname.toLowerCase().replace(/\/$/, '') || '/';
    return pageMetaMap[path] || { title: 'Staff Portal', subtitle: 'Sentrina Subdivision Management System' };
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
        <Sidebar role="staff" onClose={toggleSidebar} />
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
              <Route path="/violations" element={<Violations />} />
              <Route path="/violation-reports" element={<ViolationReports role="staff" />} />
              <Route path="/reports" element={<Reports role="staff" user={user} />} />
              <Route path="/profile" element={<Profile user={user} />} />
              <Route path="/payments" element={<Payments />} />
              <Route path="/billing" element={<Billing user={user} />} />
              <Route path="/emergency" element={<Emergency user={user} />} />
            </Routes>
          </PageTransition>
        </main>
      </div>
    </div>
  );
}

export default Staff;
