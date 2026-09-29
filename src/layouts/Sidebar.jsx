import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import './Sidebar.css';
import logo from '../assets/logo.png';
import { DashboardIcon, BillingIcon, PaymentsIcon, ViolationsIcon, ReportsIcon, AuditLogsIcon, ProfileIcon, UsersIcon, ResidentIcon, HomeIcon, NotificationIcon, ClipboardListIcon } from '../assets/Icons';

const roleConfig = {
  admin: {
    tagline: 'Admin Panel',
    menuItems: [
      { label: "DASHBOARD", path: "/dashboard", icon: <DashboardIcon /> },
      { label: "ACCOUNTS", path: "/accounts", icon: <UsersIcon /> },
      { label: "PAYMENTS", path: "/payments", icon: <PaymentsIcon /> },
      { label: "BILLING", path: "/billing", icon: <BillingIcon /> },
      { label: "VIOLATIONS", path: "/violations", icon: <ViolationsIcon /> },
      { label: "REPORTS", path: "/reports", icon: <ReportsIcon /> },
      { label: "AUDIT LOGS", path: "/audit-logs", icon: <AuditLogsIcon /> },
      { label: "PROFILE", path: "/profile", icon: <ProfileIcon /> },
    ]
  },
  staff: {
    tagline: 'Staff Panel',
    menuItems: [
      { label: "DASHBOARD", path: "/dashboard", icon: <DashboardIcon /> },
      { label: "ACCOUNTS", path: "/accounts", icon: <ResidentIcon /> },
      { label: "PAYMENTS", path: "/payments", icon: <PaymentsIcon /> },
      { label: "BILLING", path: "/billing", icon: <BillingIcon /> },
      { label: "VIOLATIONS", path: "/violations", icon: <ViolationsIcon /> },
      { label: "REPORTS", path: "/reports", icon: <ReportsIcon /> },
      { label: "PROFILE", path: "/profile", icon: <ProfileIcon /> },
    ]
  },
  guard: {
    tagline: 'Guard Panel',
    menuItems: [
      { label: "DASHBOARD", path: "/dashboard", icon: <DashboardIcon /> },
      { label: "VISITOR MANAGEMENT", path: "/visitors", icon: <DashboardIcon /> },
      { label: "EMERGENCY", path: "/emergency", icon: <ViolationsIcon /> },
      { label: "INCIDENT LOGGING", path: "/incident-logging", icon: <AuditLogsIcon /> },
      { label: "PROFILE", path: "/profile", icon: <ProfileIcon /> },
    ]
  },
  homeowner: {
    tagline: 'Homeowners Panel',
    menuItems: [
      { label: 'DASHBOARD', path: '/dashboard', icon: <DashboardIcon /> },
      { label: 'HOUSE INFO', path: '/house', icon: <HomeIcon /> },
      { label: 'PAY BILLS', path: '/payment', icon: <BillingIcon /> },
      { label: 'VIOLATIONS', path: '/violations', icon: <ViolationsIcon /> },
      { label: 'EXPECTED VISITORS', path: '/visitors', icon: <DashboardIcon /> },
      { label: 'EMERGENCY', path: '/emergency', icon: <NotificationIcon /> },
      { label: 'PROFILE', path: '/profile', icon: <ProfileIcon /> },
    ]
  }
};

const Sidebar = ({ role = 'admin', isDropdown = false }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);

  const config = roleConfig[role] || roleConfig.admin;
  const menuItems = config.menuItems;
  const tagline = config.tagline;

  const handleItemClick = (path) => {
    navigate(path);
    if (isDropdown) {
      setIsOpen(false);
    }
  };

  const toggleDropdown = () => {
    setIsOpen(!isOpen);
  };

  if (isDropdown) {
    return (
      <div className="sidebar-dropdown">
        <button
          className="dropdown-toggle"
          onClick={toggleDropdown}
          aria-label="Toggle menu"
        >
          <span className="menu-icon">☰</span>
        </button>
        <div className={`dropdown-content ${isOpen ? 'open' : ''}`}>
          {menuItems.map((item) => {
            const isActive = location.pathname === item.path;
            return (
              <button
                key={item.path}
                onClick={() => handleItemClick(item.path)}
                className={`dropdown-item ${isActive ? 'active' : ''}`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>
    );
  }

  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <div className="brand-container">
          <img src={logo} alt="Sentrina" className="logo" />
          <div className="brand-text">
            <h1>SENTRINA</h1>
            <p className="brand-tagline">{tagline}</p>
          </div>
        </div>
      </div>

      <nav className="sidebar-nav">
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path;
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`nav-item ${isActive ? 'active' : ''}`}
            >
              <span className="nav-icon">{item.icon}</span>
              <span className="nav-text">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>
    </aside>
  );
};

export default Sidebar;
