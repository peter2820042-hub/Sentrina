import React, {  } from 'react';
import './ViewSignedAccountModal.css';

const formatPeso = (val) => {
  const num = parseFloat(val);
  return new Intl.NumberFormat('en-PH', {
    style: 'currency',
    currency: 'PHP'
  }).format(num || 0);
};

const formatDateDefault = (dateStr) => {
  if (!dateStr) return '-';
  try {
    return new Date(dateStr).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  } catch {
    return dateStr;
  }
};

const getMethodDisplayName = (method) => {
  if (!method) return '-';
  const m = String(method).toLowerCase();
  if (m.includes('gcash')) return 'GCash';
  if (m.includes('qrph') || m.includes('qr')) return 'QR Ph';
  if (m.includes('card')) return 'Credit / Debit Card';
  if (m.includes('cash')) return 'Cash Payment';
  return method;
};


function SignedAccountViewContent({ data: account, formatDateFn , onClose}) {
  const status = (account.status || 'active').toLowerCase();

  return (
    <>
      <div className="vbm-header">
        <div className="vbm-header-info">
          <span className="vbm-badge-type">ACCOUNT CREDENTIALS</span>
          <h3 className="vvm-title">{account.fullName || 'Signed Account'}</h3>
          <div className="vbm-ref-wrapper">
            <span>@{account.username || 'user'}</span>
          </div>
        </div>
      
        {onClose && (
          <button className="vbm-close" onClick={onClose} type="button" aria-label="Close" title="Close modal">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="16" height="16">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        )}</div>

      <div className="vbm-body">
        <div className="vbm-hero-box">
          <div>
            <span className="vbm-hero-label">Assigned Role</span>
            <div className="vbm-hero-amount" style={{ textTransform: 'capitalize', fontSize: '1.25rem' }}>
              {account.role || 'Resident'}
            </div>
          </div>
          <div className={`vbm-status-pill vbm-status-${status}`}>
            <span className="vbm-status-dot"></span>
            {status}
          </div>
        </div>

        <div className="vbm-sections-grid">
          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Contact Information</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Email Address</span>
                <span className="vbm-value">{account.email || '-'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Contact Number</span>
                <span className="vbm-value">{account.phone || '-'}</span>
              </div>
            </div>
          </div>

          <div className="vbm-card">
            <div className="vbm-card-header">
              <span>Property Assignment</span>
            </div>
            <div className="vbm-card-body">
              <div className="vbm-data-row">
                <span className="vbm-label">Block &amp; Lot</span>
                <span className="vbm-value">Block {account.block || '-'}, Lot {account.lotNumber || '-'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Ownership Type</span>
                <span className="vbm-value">{account.propertyOwnershipType || 'Homeowner'}</span>
              </div>
              <div className="vbm-data-row">
                <span className="vbm-label">Registered On</span>
                <span className="vbm-value">{formatDateFn(account.createdAt)}</span>
              </div>
            </div>
          </div>
        </div>

        {account.rejectionReason && status === 'rejected' && (
          <div className="vbm-card" style={{ marginTop: '14px', borderColor: '#fecaca', background: '#fef2f2' }}>
            <div className="vbm-card-header" style={{ color: '#b91c1c' }}>
              <span>Rejection Reason</span>
            </div>
            <div className="vbm-card-body">
              <p style={{ margin: 0, fontSize: '0.875rem', color: '#991b1b', lineHeight: 1.5 }}>
                {account.rejectionReason}
              </p>
            </div>
          </div>
        )}

        {account.proofDocument && (
          <div className="vbm-card" style={{ marginTop: '14px' }}>
            <div className="vbm-card-header">
              <span>Proof of Residency Document</span>
            </div>
            <div className="vbm-card-body" style={{ display: 'flex', flexDirection: 'column', gap: '10px', alignItems: 'flex-start' }}>
              {String(account.proofDocument).startsWith('data:image/') ? (
                <img
                  src={account.proofDocument}
                  alt="Proof of Residency"
                  style={{
                    maxWidth: '100%',
                    maxHeight: '260px',
                    objectFit: 'contain',
                    borderRadius: '8px',
                    border: '1px solid #e2e8f0'
                  }}
                />
              ) : (
                <a
                  href={account.proofDocument}
                  download={`Proof_Blk${account.block}_Lot${account.lotNumber}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 14px',
                    borderRadius: '8px',
                    background: '#0B2239',
                    color: '#ffffff',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    textDecoration: 'none'
                  }}
                >
                  Download Attached Proof Document
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}

// =============================================================
// MAIN UNIFIED VIEW MODAL EXPORT
// =============================================================

export default function ViewSignedAccountModal(props) {
  const { show, onClose, account, data, variant, formatDate, onMarkAsPaid, onSendNotice, onReject } = props;
  if (!show) return null;

  const targetData = account || data;
  const peso = (amt) => `₱${(Number(amt) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  const formatDateFn = formatDate || ((d) => d ? new Date(d).toLocaleDateString() : '—');

  return (
    <div className="vbm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vbm-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '640px' }}>
        <SignedAccountViewContent
      data={targetData}
      payment={props.payment}
      formatDateFn={formatDateFn}
      peso={peso}
      onClose={onClose}
      onMarkAsPaid={onMarkAsPaid}
      variant={variant}
    />
      </div>
    </div>
  );
}

export { ViewSignedAccountModal };
