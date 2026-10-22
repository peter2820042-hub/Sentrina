import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import Dashboard from './pages/Dashboard';
import Violations from './pages/Violations';
import Bills from './pages/Bills';
import PaymentTransaction from './pages/PaymentTransaction';
import PaymentVerification from './pages/PaymentVerification';
import Emergency from './pages/Emergency';
import Profile from './pages/Profile';
import PageTransition from '../layouts/PageTransition';
import useSidebar from '../hooks/useSidebar';

const pageMetaMap = {
  '/': { title: 'Dashboard', subtitle: 'Overview of announcements, dues, and household summary' },
  '/dashboard': { title: 'Dashboard', subtitle: 'Overview of announcements, dues, and household summary' },
  '/house': { title: 'Profile', subtitle: 'Household information and resident profiles' },
  '/history': { title: 'Payment Transactions', subtitle: 'Digital receipts and completed transactions' },
  '/payment-history': { title: 'Payment Transactions', subtitle: 'Digital receipts and completed transactions' },
  '/payment-transaction': { title: 'Payment Transactions', subtitle: 'Digital receipts and completed transactions' },
  '/paymenthistory': { title: 'Payment Transactions', subtitle: 'Digital receipts and completed transactions' },
  '/bills': { title: 'Bills', subtitle: 'Review outstanding community dues and online payment' },
  '/payment': { title: 'Bills', subtitle: 'Review outstanding community dues and online payment' },
  '/violations': { title: 'Violations', subtitle: 'Community notices, guidelines, and penalties' },
  '/emergency': { title: 'Emergency', subtitle: 'Report urgent incidents and request security assistance' },
  '/profile': { title: 'Profile', subtitle: 'Manage your account credentials and personal information' },
};

function User({ user, onLogout }) {
  const { sidebarOpen, sidebarRef, toggleSidebar } = useSidebar(false);
  const location = useLocation();

  const getPageMeta = () => {
    const path = location.pathname.toLowerCase().replace(/\/$/, '') || '/';
    if (path.includes('/verify/')) return { title: 'Payment Verification', subtitle: 'Upload payment proof and transaction reference' };
    return pageMetaMap[path] || { title: 'Homeowner Portal', subtitle: 'Sentrina Subdivision Resident Access' };
  };

  const { title, subtitle } = getPageMeta();

  return (
    <div className="user-container">
      {sidebarOpen && (
        <div 
          className="sidebar-backdrop open" 
          onClick={() => toggleSidebar()} 
          aria-hidden="true" 
        />
      )}
      <div ref={sidebarRef} className={sidebarOpen ? 'sidebar-wrapper open' : 'sidebar-wrapper'}>
        <Sidebar role="homeowner" />
      </div>
      <div className="app-viewport-wrapper">
        <Header 
          pageName={title} 
          pageSubtitle={subtitle}
          onLogout={onLogout} 
          user={user} 
          onToggleSidebar={toggleSidebar} 
        />
        <main className="main-content app-scroll-content">
          <PageTransition>
            <Routes>
              <Route index element={<Dashboard user={user} />} />
              <Route path="/dashboard" element={<Dashboard user={user} />} />
              <Route path="/house" element={<Profile user={user} />} />
              <Route path="/history" element={<PaymentTransaction user={user} />} />
              <Route path="/payment-history" element={<PaymentTransaction user={user} />} />
              <Route path="/payment-transaction" element={<PaymentTransaction user={user} />} />
              <Route path="/paymenthistory" element={<PaymentTransaction user={user} />} />
              <Route path="/bills" element={<Bills user={user} />} />
              <Route path="/bills/verify/:paymentId" element={<PaymentVerification user={user} />} />
              <Route path="/payment" element={<Bills user={user} />} />
              <Route path="/payment/verify/:paymentId" element={<PaymentVerification user={user} />} />
              <Route path="/violations" element={<Violations user={user} />} />
              <Route path="/emergency" element={<Emergency user={user} />} />
              <Route path="/profile" element={<Profile user={user} />} />
            </Routes>
          </PageTransition>
        </main>
      </div>
    </div>
  );
}

export default User;
