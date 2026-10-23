import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';
import './Landing.css';
import '../auth/pages/Login.css';

const Landing = () => {
  return (
    <div className="auth-container">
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

      <main className="hero-section">
        <div className="hero-content">
          <h1 className="title">Community living, simplified.</h1>
          <p className="description">
            Pay your HOA dues online, receive community notices, and send emergency alerts — all in one place for residents of Calamba Sentrina.
          </p>
          <div className="cta-group">
            <Link to="/login" className="btn-primary">Log In</Link>
            <Link to="/signup" className="btn-secondary">New resident? Apply for an account</Link>
          </div>
        </div>
      </main>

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
};

export default Landing;
