import React from 'react';
import AuthWrapper from '../auth/pages/AuthWrapper';
import '../auth/pages/Login.css';

const PublicPolicyLayout = ({ title, subtitle, children, boxHeader = false, noRadius = false, noBorder = false }) => {
  return (
    <AuthWrapper className="policy-page">
      <div
        className="auth-card"
        style={{
          maxWidth: '560px',
          width: '100%',
          padding: '28px 24px',
          margin: '16px auto',
          textAlign: 'left',
          borderRadius: noRadius ? '0px' : '20px',
          border: noBorder ? 'none' : '1px solid #e2e8f0',
          boxShadow: noBorder ? 'none' : undefined,
          background: '#ffffff'
        }}
      >
        {boxHeader ? (
          <div
            style={{
              background: '#ffffff',
              border: noBorder ? 'none' : '1px solid #e2e8f0',
              padding: '14px 18px',
              borderRadius: noRadius ? '0px' : '12px 12px 0px 0px',
              textAlign: 'center',
              marginBottom: '14px'
            }}
          >
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.02em', margin: '0 0 4px 0' }}>
              {title}
            </h2>
            <p className="auth-subtitle" style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
              {subtitle}
            </p>
          </div>
        ) : (
          <div className="auth-header" style={{ textAlign: 'center', marginBottom: '18px' }}>
            <h2 style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', letterSpacing: '-0.02em', margin: '0 0 4px 0' }}>
              {title}
            </h2>
            <p className="auth-subtitle" style={{ fontSize: '12px', color: '#64748b', margin: 0 }}>
              {subtitle}
            </p>
          </div>
        )}

        <div
          style={{
            color: '#334155',
            lineHeight: '1.6',
            fontSize: '13px'
          }}
        >
          {children}
        </div>
      </div>
    </AuthWrapper>
  );
};

export const PrivacyPolicy = () => (
  <PublicPolicyLayout title="Privacy Policy" subtitle="Last Updated: October 2026" boxHeader={true} noRadius={false} noBorder={true}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px 0' }}>
          1. Information We Collect
        </h4>
        <p style={{ margin: 0, fontSize: '12.5px', color: '#475569', lineHeight: '1.5' }}>
          Calamba Sentrina Homeowners Association collects resident details including full names, block and lot numbers, contact numbers, email addresses, and vehicle information strictly for community administration and security enforcement.
        </p>
      </div>

      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px 0' }}>
          2. Use of Information
        </h4>
        <p style={{ margin: 0, fontSize: '12.5px', color: '#475569', lineHeight: '1.5' }}>
          Data gathered is used solely to maintain community records, process association dues, enforce subdivision guidelines, verify resident accounts, and dispatch emergency security responders.
        </p>
      </div>

      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px 0' }}>
          3. Data Protection
        </h4>
        <p style={{ margin: 0, fontSize: '12.5px', color: '#475569', lineHeight: '1.5' }}>
          We implement secure authentication protocols (JWT), encrypted credential storage, and role-based access restrictions to protect all homeowner records against unauthorized access.
        </p>
      </div>
    </div>
  </PublicPolicyLayout>
);

export const TermsOfService = () => (
  <PublicPolicyLayout title="Terms of Service" subtitle="Last Updated: October 2026" boxHeader={true} noRadius={false} noBorder={true}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px 0' }}>
          1. Community Agreement
        </h4>
        <p style={{ margin: 0, fontSize: '12.5px', color: '#475569', lineHeight: '1.5' }}>
          By registering an account with the Calamba Sentrina Homeowners Portal, you agree to comply with the subdivision bylaws, deed of restrictions, and prompt payment of assessed community dues.
        </p>
      </div>

      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px 0' }}>
          2. Account Responsibility
        </h4>
        <p style={{ margin: 0, fontSize: '12.5px', color: '#475569', lineHeight: '1.5' }}>
          Homeowners and registered residents are responsible for maintaining the confidentiality of their credentials and all activities occurring under their accounts.
        </p>
      </div>

      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 4px 0' }}>
          3. Violations & Penalties
        </h4>
        <p style={{ margin: 0, fontSize: '12.5px', color: '#475569', lineHeight: '1.5' }}>
          Community policy infractions recorded in the portal are subject to the progressive penalty schedule approved by the Board of Directors.
        </p>
      </div>
    </div>
  </PublicPolicyLayout>
);

export const ContactSupport = () => (
  <PublicPolicyLayout title="Contact & Support" subtitle="Subdivision Administration Office" boxHeader={true} noRadius={false} noBorder={true}>
    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 6px 0' }}>
          Office Location & Hours
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '12.5px', color: '#475569' }}>
          <div><strong>Location:</strong> Sentrina Subdivision Clubhouse & Admin Office, Calamba, Laguna</div>
          <div><strong>Operating Hours:</strong> Monday - Saturday | 8:00 AM - 5:00 PM</div>
        </div>
      </div>

      <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '12px', border: 'none' }}>
        <h4 style={{ fontSize: '13.5px', fontWeight: '700', color: '#0f172a', margin: '0 0 6px 0' }}>
          Emergency & Inquiries
        </h4>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '3px', fontSize: '12.5px', color: '#475569' }}>
          <div><strong>Admin Email:</strong> admin@calambasentrina.ph</div>
          <div><strong>Security Dispatch / Guardhouse:</strong> +63 (049) 555-0192</div>
        </div>
      </div>
    </div>
  </PublicPolicyLayout>
);
