import React from 'react';
import { Link } from 'react-router-dom';
import logo from '../assets/logo.png';
import './Landing.css';

const PublicPolicyLayout = ({ title, subtitle, children }) => {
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
            <Link to="/" className="nav-link" style={{ marginRight: '24px' }}>HOME</Link>
            <div style={{ display: 'flex', gap: '24px', alignItems: 'center' }}>
              <Link to="/signup" className="nav-link">SIGNUP</Link>
              <Link to="/login" className="nav-link">LOGIN</Link>
            </div>
          </div>
        </div>
      </nav>

      <main style={{ maxWidth: '900px', margin: '40px auto', padding: '32px 24px', background: '#ffffff', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.06)' }}>
        <h1 style={{ fontSize: '28px', color: '#0b2239', marginBottom: '8px', fontWeight: '800' }}>{title}</h1>
        <p style={{ color: '#64748b', fontSize: '14px', marginBottom: '24px', borderBottom: '1px solid #e2e8f0', paddingBottom: '16px' }}>{subtitle}</p>
        <div style={{ color: '#334155', lineHeight: '1.8', fontSize: '15px' }}>
          {children}
        </div>
        <div style={{ marginTop: '36px', paddingTop: '16px', borderTop: '1px solid #e2e8f0' }}>
          <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: '8px', color: '#0284c7', textDecoration: 'none', fontWeight: '600', fontSize: '14px' }}>
            ← Back to Home
          </Link>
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

export const PrivacyPolicy = () => (
  <PublicPolicyLayout title="Privacy Policy" subtitle="Last Updated: October 2026">
    <h3>1. Information We Collect</h3>
    <p>Calamba Sentrina Homeowners Association collects resident details including full names, block and lot numbers, contact numbers, email addresses, and vehicle information strictly for community administration and security enforcement.</p>
    
    <h3>2. Use of Information</h3>
    <p>Data gathered is used solely to maintain community records, process association dues, enforce subdivision guidelines, verify resident accounts, and dispatch emergency security responders.</p>

    <h3>3. Data Protection</h3>
    <p>We implement secure authentication protocols (JWT), encrypted credential storage, and role-based access restrictions to protect all homeowner records against unauthorized access.</p>
  </PublicPolicyLayout>
);

export const TermsOfService = () => (
  <PublicPolicyLayout title="Terms of Service" subtitle="Last Updated: October 2026">
    <h3>1. Community Agreement</h3>
    <p>By registering an account with the Calamba Sentrina Homeowners Portal, you agree to comply with the subdivision bylaws, deed of restrictions, and prompt payment of assessed community dues.</p>

    <h3>2. Account Responsibility</h3>
    <p>Homeowners and registered residents are responsible for maintaining the confidentiality of their credentials and all activities occurring under their accounts.</p>

    <h3>3. Violations & Penalties</h3>
    <p>Community policy infractions recorded in the portal are subject to the progressive penalty schedule approved by the Board of Directors.</p>
  </PublicPolicyLayout>
);

export const ContactSupport = () => (
  <PublicPolicyLayout title="Contact & Support" subtitle="Subdivision Administration Office">
    <h3>Office Location & Hours</h3>
    <p><strong>Location:</strong> Sentrina Subdivision Clubhouse & Admin Office, Calamba, Laguna</p>
    <p><strong>Operating Hours:</strong> Monday - Saturday | 8:00 AM - 5:00 PM</p>

    <h3>Emergency & Inquiries</h3>
    <p><strong>Admin Contact:</strong> admin@calambasentrina.ph</p>
    <p><strong>Security Guardhouse / Dispatch:</strong> +63 (049) 555-0192</p>
    <p>For urgent security threats or medical incidents, registered residents can also submit reports directly via the <strong>Emergency Alerts</strong> module within their account portal.</p>
  </PublicPolicyLayout>
);

