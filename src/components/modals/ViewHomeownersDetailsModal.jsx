import React, { useState, useEffect, useCallback } from 'react';
import './ViewHomeownersDetailsModal.css';
import Button from '../buttons/Button';
import ViewBillsModal from './ViewBillsModal';
import ViewPaymentModal from './ViewPaymentModal';
import PayBillModal from './PayBillModal';
import { useBilling } from '../../hooks/useBilling';

function ViewHomeownersDetailsModal({
  show,
  resident,
  houseInfo,
  bills = [],
  violations = [],
  onClose,
  onRefresh,
  totalResidentsCount = 0,
  currentResidentIndex = 0
}) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'bills', 'violations'
  const [selectedBill, setSelectedBill] = useState(null);
  const [showViewBillModal, setShowViewBillModal] = useState(false);
  const [showPayBillModal, setShowPayBillModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  const { payCash, sendNotice } = useBilling(); // useBilling provides payCash and sendNotice
  

  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape') {
      if (showReceiptModal) setShowReceiptModal(false);
      else if (showPayBillModal) setShowPayBillModal(false);
      else if (showViewBillModal) setShowViewBillModal(false);
      else onClose();
    }
  }, [showReceiptModal, showPayBillModal, showViewBillModal, onClose]);

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show || !resident) return null;

  const hi = houseInfo || {};
  const members = hi.householdMembers || [];
  const totalOccupants = hi.totalMembers !== undefined 
    ? hi.totalMembers 
    : (members.length > 0 ? members.length : 1);
  const seniorCount = hi.seniorCount !== undefined 
    ? hi.seniorCount 
    : members.filter(m => parseInt(m.age, 10) >= 60 || m.relation === 'Senior').length;
  const pwdCount = hi.pwdCount !== undefined 
    ? hi.pwdCount 
    : members.filter(m => m.is_pwd === true || m.is_pwd === 'yes' || m.is_pwd === 1 || m.is_pwd === 'true').length;

  const formatCurrency = (amt) => {
    const num = Number(amt) || 0;
    return new Intl.NumberFormat('en-PH', { style: 'currency', currency: 'PHP' }).format(num);
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-PH', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  };

  // Active / Unpaid Bills
  const activeBills = bills.filter(b => b.status?.toLowerCase() !== 'paid');
  const totalActiveBillsAmt = activeBills.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);
  const activeViolations = violations.filter(v => v.status?.toLowerCase() !== 'resolved');

  // Ownership string & status
  const ownershipType = resident.property_ownership_type || resident.ownership || hi.property_ownership_type || 'Homeowner';
  const statusStr = (resident.status || 'Active').toUpperCase();
  const lotNum = resident.lotNumber || resident.lot_number || resident.lot || '-';
  const blockNum = resident.block || '-';

  const getBillTypeColor = (type) => {
    switch ((type || '').toLowerCase()) {
      case 'monthly dues':
        return { bg: '#e0f2fe', text: '#0369a1' };
      case 'special assessment':
        return { bg: '#fef3c7', text: '#b45309' };
      case 'water bill':
        return { bg: '#dcfce7', text: '#15803d' };
      default:
        return { bg: '#f1f5f9', text: '#475569' };
    }
  };

  return (
    <div className="vhm-overlay" onClick={onClose}>
      <div className="vhm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Modal Top Header */}
        <div className="vhm-header">
          <div className="vhm-header-left">
            <div className="vhm-avatar">
              {resident.profileImage || resident.profile_image ? (
                <img src={resident.profileImage || resident.profile_image} alt="Profile" />
              ) : (
                <span>{(resident.fullName || resident.name || 'H').charAt(0).toUpperCase()}</span>
              )}
            </div>
            <div className="vhm-user-info">
              <h2 className="vhm-title">{resident.fullName || resident.name || 'Resident Details'}</h2>
              <div className="vhm-badges-row">
                <span className="vhm-tag role">Homeowner</span>
                <span className="vhm-tag location">Blk {blockNum}, Lot {lotNum}</span>
              </div>
            </div>
          </div>
          <button type="button" className="vhm-close-btn" onClick={onClose} aria-label="Close modal">
            <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="vhm-body">

          {/* KPI Navigation Cards */}
          <div className="kpi-grid">
            <div
              className={`kpi-card clickable-kpi ${activeTab === 'overview' ? 'kpi-active' : ''}`}
              onClick={() => setActiveTab('overview')}
              title="Click to view Overview"
            >
              <div className="kpi-icon residents">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                  <circle cx="9" cy="7" r="4" />
                  <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                  <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                </svg>
              </div>
              <div className="kpi-content">
                <span className="kpi-value">{totalOccupants}</span>
                <span className="kpi-label">Overview &amp; Occupants</span>
              </div>
            </div>

            <div
              className={`kpi-card clickable-kpi ${activeTab === 'bills' ? 'kpi-active' : ''}`}
              onClick={() => setActiveTab('bills')}
              title="Click to view Billing Statements"
            >
              <div className="kpi-icon dues">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 21V4h6a5 5 0 0 1 0 10H7" />
                  <line x1="5" y1="8" x2="16" y2="8" />
                  <line x1="5" y1="12" x2="16" y2="12" />
                </svg>
              </div>
              <div className="kpi-content">
                <span className="kpi-value">{formatCurrency(totalActiveBillsAmt)}</span>
                <span className="kpi-label">Outstanding Bills ({activeBills.length})</span>
              </div>
            </div>

            <div
              className={`kpi-card clickable-kpi ${activeTab === 'violations' ? 'kpi-active' : ''}`}
              onClick={() => setActiveTab('violations')}
              title="Click to view Violations & Penalties"
            >
              <div className="kpi-icon violations">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                  <line x1="12" y1="9" x2="12" y2="13" />
                  <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
              </div>
              <div className="kpi-content">
                <span className="kpi-value">{activeViolations.length}</span>
                <span className="kpi-label">Active Violations</span>
              </div>
            </div>
          </div>

          {/* TAB: OVERVIEW (Layout: 1 full-width at top, 1v1 side-by-side below) */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
              {/* TOP (1): Household Occupants Census Card (Full Width) */}
              <div className="vhm-info-card" style={{ width: '100%' }}>
                <h4 className="vhm-card-title">Household Occupants Census</h4>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '14px', marginTop: '12px' }}>
                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#eff6ff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#2563eb', flexShrink: 0 }}>
                      <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                      </svg>
                    </div>
                    <div>
                      <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b' }}>Total Occupants</span>
                      <div style={{ fontSize: '22px', fontWeight: '800', color: '#0B2239', lineHeight: 1.1, marginTop: '2px' }}>{totalOccupants}</div>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>Living in property</span>
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#fef3c7', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#d97706', flexShrink: 0 }}>
                      <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b' }}>Senior Citizens</span>
                      <div style={{ fontSize: '22px', fontWeight: '800', color: '#b45309', lineHeight: 1.1, marginTop: '2px' }}>{seniorCount}</div>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>Aged 60+ (Priority)</span>
                    </div>
                  </div>

                  <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '10px', padding: '14px', display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#ede9fe', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#7c3aed', flexShrink: 0 }}>
                      <svg width="20" height="20" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
                      </svg>
                    </div>
                    <div>
                      <span style={{ fontSize: '11px', fontWeight: '700', textTransform: 'uppercase', letterSpacing: '0.04em', color: '#64748b' }}>PWD Residents</span>
                      <div style={{ fontSize: '22px', fontWeight: '800', color: '#6d28d9', lineHeight: 1.1, marginTop: '2px' }}>{pwdCount}</div>
                      <span style={{ fontSize: '11px', color: '#94a3b8' }}>Assistance Priority</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* STRICT 1v1 CONTAINER (2 Equal Columns) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '18px' }}>
                {/* BOTTOM LEFT (1 of 1v1): Property Information Card */}
                <div className="vhm-info-card">
                  <h4 className="vhm-card-title">Property Information</h4>
                  <div className="vhm-card-rows">
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Block</span>
                      <span className="vhm-row-value">{blockNum}</span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Lot</span>
                      <span className="vhm-row-value">{lotNum}</span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Ownership Type</span>
                      <span className="vhm-row-value">{ownershipType}</span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Account Status</span>
                      <span className="vhm-row-value">
                        <span className="vt-status-badge active">{statusStr}</span>
                      </span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Financial Standing</span>
                      <span className="vhm-row-value">
                        <span className={`vt-status-badge ${activeBills.length > 0 ? 'warning' : 'active'}`}>
                          {activeBills.length > 0 ? 'With Dues' : 'Good Standing'}
                        </span>
                      </span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Date Registered</span>
                      <span className="vhm-row-value">{formatDate(resident.dateRegistered || resident.created_at)}</span>
                    </div>
                  </div>
                </div>

                {/* BOTTOM RIGHT (1 of 1v1): Emergency & Contact Details Card */}
                <div className="vhm-info-card">
                  <h4 className="vhm-card-title">Emergency &amp; Contact Details</h4>
                  <div className="vhm-card-rows">
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Emergency Contact</span>
                      <span className="vhm-row-value">{hi.emergency_contact || '-'}</span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Relationship</span>
                      <span className="vhm-row-value">{hi.emergency_relationship || '-'}</span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Emergency Phone</span>
                      <span className="vhm-row-value">{hi.emergency_phone || '-'}</span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Email Address</span>
                      <span className="vhm-row-value">{resident.email || '-'}</span>
                    </div>
                    <div className="vhm-card-row">
                      <span className="vhm-row-label">Contact Number</span>
                      <span className="vhm-row-value">{resident.contactNumber || '-'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: BILLS & STATEMENTS (CARDS VIEW) */}
          {activeTab === 'bills' && (
            <div className="vhm-tab-pane">
              <div className="vhm-section-top">
                <h3 className="vhm-pane-title">Billing Ledger &amp; Statements ({bills.length})</h3>
              </div>

              {bills.length === 0 ? (
                <div className="vhm-empty-card">
                  <div className="vhm-empty-icon">✓</div>
                  <p className="vhm-empty-title">All clear! No billing records found</p>
                  <p className="vhm-empty-sub">There are no outstanding or past dues recorded for this account.</p>
                </div>
              ) : (
                <div className="vhm-items-grid">
                  {bills.map((b) => {
                    const bStatus = (b.status || 'pending').toLowerCase();
                    const fullBill = {
                      ...b,
                      lotNumber: b.lotNumber || resident?.lotNumber || resident?.lot,
                      block: b.block || resident?.block,
                      residentName: b.residentName || resident?.fullName || resident?.name,
                      billReference: b.billReference || b.billNumber || `B - ${String(b.id).padStart(2, '0')}`
                    };

                    const handleBillClick = () => {
                      const isBillPaid = (b.status || '').toLowerCase() === 'paid';
                      if (isBillPaid) {
                        const receiptData = b.payment || {
                          id: b.id,
                          amount: b.amountPaid || b.amount,
                          paymentMethod: b.paymentMethod || 'Cash',
                          paymentDate: b.paidDate || b.datePaid || b.updatedAt || b.dueDate,
                          status: 'paid',
                          approvedDate: b.paidDate || b.datePaid || b.updatedAt || b.dueDate,
                          residentName: fullBill.residentName,
                          block: fullBill.block,
                          lotNumber: fullBill.lotNumber,
                          billType: fullBill.billType,
                          billReference: fullBill.billReference
                        };
                        setSelectedReceipt(receiptData);
                        setShowReceiptModal(true);
                      } else {
                        setSelectedBill(fullBill);
                        setShowViewBillModal(true);
                      }
                    };

                    return (
                      <div key={b.id} className="vhm-data-card">
                        <div className="vhm-data-card-header">
                          <div>
                            <span className="vhm-ref-tag">{b.billNumber || b.billReference || `BILL-${b.id}`}</span>
                            <h4 className="vhm-bill-amount">{formatCurrency(b.amount)}</h4>
                          </div>
                          <span className={`vt-status-badge ${bStatus} vt-status-${bStatus}`}>
                            {b.status || 'Pending'}
                          </span>
                        </div>

                        <div className="vhm-card-details">
                          <div className="vhm-detail-row">
                            <span className="vhm-detail-label">Bill Type</span>
                            <span
                              className="vt-type-badge"
                              style={{
                                backgroundColor: getBillTypeColor(b.billType).bg,
                                color: getBillTypeColor(b.billType).text
                              }}
                            >
                              {b.billType || '-'}
                            </span>
                          </div>
                          <div className="vhm-detail-row">
                            <span className="vhm-detail-label">Period</span>
                            <span className="vhm-detail-val">{b.billingPeriod || '-'}</span>
                          </div>
                          <div className="vhm-detail-row">
                            <span className="vhm-detail-label">Due Date</span>
                            <span className="vhm-detail-val">{formatDate(b.dueDate)}</span>
                          </div>
                        </div>

                        <div className="vhm-card-action-bar">
                          <Button
                            item={b}
                            showView={true}
                            viewLabel={bStatus === 'paid' ? 'View Receipt' : 'View / Pay'}
                            onView={handleBillClick}
                            variant="billing"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: VIOLATIONS & PENALTIES (CARDS VIEW) */}
          {activeTab === 'violations' && (
            <div className="vhm-tab-pane">
              <div className="vhm-section-top">
                <h3 className="vhm-pane-title">Violation Notices &amp; History ({violations.length})</h3>
              </div>

              {violations.length === 0 ? (
                <div className="vhm-empty-card">
                  <div className="vhm-empty-icon">✓</div>
                  <p className="vhm-empty-title">Clean record! No violations found</p>
                  <p className="vhm-empty-sub">This resident has no violation records on file.</p>
                </div>
              ) : (
                <div className="vhm-items-grid">
                  {violations.map((v) => {
                    const vStatus = (v.status || 'pending').toLowerCase();
                    return (
                      <div key={v.id} className="vhm-data-card">
                        <div className="vhm-data-card-header">
                          <div>
                            <span className="vhm-ref-tag">{v.referenceNumber || `VIO-${v.id}`}</span>
                            <h4 className="vhm-card-name" style={{ marginTop: '4px' }}>{v.violationType || 'General Violation'}</h4>
                          </div>
                          <span className={`vt-status-badge ${vStatus === 'resolved' || vStatus === 'paid' ? 'paid' : 'pending'}`}>
                            {v.status || 'Pending'}
                          </span>
                        </div>

                        <div className="vhm-card-details">
                          {v.description && (
                            <div className="vhm-detail-row" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '4px' }}>
                              <span className="vhm-detail-label">Description</span>
                              <span style={{ fontSize: '12.5px', color: '#475569', lineHeight: 1.4 }}>{v.description}</span>
                            </div>
                          )}
                          <div className="vhm-detail-row">
                            <span className="vhm-detail-label">Date Issued</span>
                            <span className="vhm-detail-val">{formatDate(v.dateIssued)}</span>
                          </div>
                          <div className="vhm-detail-row">
                            <span className="vhm-detail-label">Penalty</span>
                            <span className="vhm-detail-val" style={{ fontWeight: 800, color: Number(v.penalty) > 0 ? '#dc2626' : '#16a34a' }}>
                              {Number(v.penalty) > 0 ? formatCurrency(v.penalty) : 'Warning Only'}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

        </div>
      </div>

      <ViewBillsModal
        show={showViewBillModal}
        bill={selectedBill}
        variant="admin"
        formatDate={formatDate}
        onClose={() => {
          setShowViewBillModal(false);
          setSelectedBill(null);
        }}
        onMarkAsPaid={(bill) => {
          setSelectedBill(bill);
          setShowViewBillModal(false);
          setShowPayBillModal(true);
        }}
        onSendNotice={async (bill) => {
          await sendNotice(bill);
        }}
      />

      <PayBillModal
        show={showPayBillModal}
        bill={selectedBill}
        onClose={() => {
          setShowPayBillModal(false);
          setSelectedBill(null);
        }}
        onSubmit={async (bill, cashTendered, change) => {
          const result = await payCash(bill.id, cashTendered, change);
          if (result.success) {
            setShowPayBillModal(false);
            if (onRefresh) onRefresh();
            window.dispatchEvent(new CustomEvent('dashboard_update'));
          }
        }}
      />

      <ViewPaymentModal
        show={showReceiptModal}
        payment={selectedReceipt}
        formatCurrency={formatCurrency}
        formatDate={formatDate}
        onClose={() => {
          setShowReceiptModal(false);
          setSelectedReceipt(null);
        }}
      />
    </div>
  );
}

export default ViewHomeownersDetailsModal;
