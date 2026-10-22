import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import Dashboard from './pages/Dashboard';
import Violations from './pages/Violations';
import Bills from './pages/Bills';
import PaymentHistory from './pages/PaymentHistory';
import PaymentVerification from './pages/PaymentVerification';
import HouseDetails from './pages/HouseDetails';
import Emergency from './pages/Emergency';
import Profile from './pages/Profile';
import PageTransition from '../layouts/PageTransition';
import useSidebar from '../hooks/useSidebar';

function User({ user, onLogout }) {
  const { sidebarOpen, sidebarRef, toggleSidebar } = useSidebar(false);
  const location = useLocation();

  const renderPage = (pageName, children) => (
    <>
      <Header pageName={pageName} onLogout={onLogout} user={user} onToggleSidebar={toggleSidebar} />
      <PageTransition>{children}</PageTransition>
    </>
  );

  return (
    <div className="user-container">
        <div ref={sidebarRef} className={sidebarOpen ? 'sidebar-wrapper open' : 'sidebar-wrapper'}>
          <Sidebar role="homeowner" />
        </div>
      <div className="main-content">
          <Routes>
            <Route index element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/dashboard" element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/house" element={renderPage("Profile", <Profile user={user} />)} />
            <Route path="/history" element={renderPage("Payment History", <PaymentHistory user={user} />)} />
            <Route path="/payment-history" element={renderPage("Payment History", <PaymentHistory user={user} />)} />
            <Route path="/paymenthistory" element={renderPage("Payment History", <PaymentHistory user={user} />)} />
            <Route path="/bills" element={renderPage("Bills", <Bills user={user} />)} />
            <Route path="/bills/verify/:paymentId" element={<PageTransition><PaymentVerification user={user} /></PageTransition>} />
            <Route path="/payment" element={renderPage("Bills", <Bills user={user} />)} />
            <Route path="/payment/verify/:paymentId" element={<PageTransition><PaymentVerification user={user} /></PageTransition>} />
            <Route path="/violations" element={renderPage("Violations", <Violations user={user} />)} />
            <Route path="/emergency" element={renderPage("Emergency", <Emergency user={user} />)} />
            <Route path="/profile" element={renderPage("Profile", <Profile user={user} />)} />
          </Routes>
      </div>
    </div>
  );
}

export default User;
