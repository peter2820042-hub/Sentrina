import React from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import Sidebar from '../layouts/Sidebar';
import Header from '../layouts/Header';
import Dashboard from './pages/Dashboard';
import History from './pages/History';
import Violations from './pages/Violations';
import Payment from './pages/Payment';
import PaymentVerification from './pages/PaymentVerification';
import HouseDetails from './pages/HouseDetails';
import Emergency from './pages/Emergency';
import Visitors from './pages/Visitors';
import Profile from './pages/Profile';
import PageTransition from '../layouts/PageTransition';
import ErrorBoundary from '../contexts/ErrorBoundary';
import useSidebar from '../hooks/useSidebar';

function User({ user, onLogout }) {
  const { sidebarOpen, sidebarRef, toggleSidebar } = useSidebar(true);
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
        <ErrorBoundary fullPage={false}>
          <Routes>
            <Route index element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/dashboard" element={renderPage("Dashboard", <Dashboard user={user} />)} />
            <Route path="/house" element={renderPage("House Information", <HouseDetails user={user} />)} />
            <Route path="/history" element={renderPage("History", <History user={user} defaultTab="payments" />)} />
            <Route path="/payment" element={renderPage("Pay Bills", <Payment user={user} />)} />
            <Route path="/payment/verify/:paymentId" element={renderPage("Payment Verification", <PaymentVerification user={user} />)} />
            <Route path="/violations" element={renderPage("Violations", <Violations user={user} />)} />
            <Route path="/visitors" element={renderPage("Expected Visitors", <Visitors user={user} />)} />
            <Route path="/emergency" element={renderPage("Emergency", <Emergency user={user} />)} />
            <Route path="/profile" element={renderPage("Profile", <Profile user={user} />)} />
          </Routes>
        </ErrorBoundary>
      </div>
    </div>
  );
}

export default User;
