import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../../assets/logo.png';
import '../../landing/Landing.css';
import './Login.css';

export default function AuthWrapper({ children, className }) {
  return (
    <div className={`auth-container${className ? ` ${className}` : ''}`}>
      {/* Reusing Landing Page Navbar */}
      <nav className="navbar">
        <div className="navbar-inner">
          <Link to="/" style={{ textDecoration: 'none' }}>
            <div className="landing-brand-container">
              <img src={logo} alt="Sentrina" className="landing-logo" />
              <div className="landing-brand-text">
                <h1>SENTRINA</h1>
              </div>
            </div>
          </Link>
          <div className="nav-links">
            <Link to="/" className="nav-link">HOME</Link>
            <div style={{ display: 'flex', gap: '20px', alignItems: 'center' }}>
              <Link to="/signup" className="nav-link">SIGNUP</Link>
              <Link to="/login" className="nav-link">LOGIN</Link>
            </div>
          </div>
        </div>
      </nav>

      <div className="auth-main">
        {children}
      </div>

      {/* Reusing Landing Page Footer */}
      <footer className="footer">
        <div className="footer-content">
          <p>&copy; 2026 Calamba Sentrina. All rights reserved.</p>
          <div className="footer-links">
            <Link to="/privacy">Privacy</Link>
            <Link to="/terms">Terms</Link>
            <Link to="/contact">Support</Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
