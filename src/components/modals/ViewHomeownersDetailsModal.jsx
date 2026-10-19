import React, { useEffect, useCallback, useState } from 'react';
import '../table/Table.css';
import './ViewHomeownersDetailsModal.css';
import Button from '../buttons/Button';
import ViewBillsModal from './ViewBillsModal';
import ViewPaymentModal from './ViewPaymentModal';
import PayBillModal from './PayBillModal';
import { useBilling } from '../../hooks/useBilling';


const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association')) return { bg: '#e0e7ff', text: '#4338ca' };
  if (t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


function ViewHomeownersDetailsModal({ show, resident, houseInfo, bills = [], violations = [], onClose, onRefresh }) {
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'household', 'vehicles', 'bills', 'violations'
  const [selectedBill, setSelectedBill] = useState(null);
  const [showViewBillModal, setShowViewBillModal] = useState(false);
  const [showPayBillModal, setShowPayBillModal] = useState(false);
  const [showReceiptModal, setShowReceiptModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);

  const { payCash, sendNotice } = useBilling();

  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
      setActiveTab('overview');
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [show]);

  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape') onClose();
  }, [onClose]);

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show || !resident) return null;

  const hi = houseInfo || {};
  const members = hi.householdMembers || [];
  const vehicles = hi.vehicles || [];

  // Helper calculations
  const seniorCount = members.filter(m => Number(m.age) >= 60).length;
  const pwdCount = members.filter(m => 
    m.is_pwd === true || m.is_pwd === 'yes' || m.is_pwd === 'true' || m.is_pwd === 1 || m.is_pwd === '1'
  ).length;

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
  const paidBills = bills.filter(b => b.status?.toLowerCase() === 'paid');
  const totalActiveBillsAmt = activeBills.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  // Active / Pending Violations
  const activeViolations = violations.filter(v => v.status?.toLowerCase() !== 'resolved' && v.status?.toLowerCase() !== 'paid');
  const resolvedViolations = violations.filter(v => v.status?.toLowerCase() === 'resolved' || v.status?.toLowerCase() === 'paid');
  const totalActivePenalties = activeViolations.reduce((acc, curr) => acc + (Number(curr.penalty) || 0), 0);

  // Get Initials for Profile Avatar
  const getInitials = (name) => {
    if (!name) return 'HO';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
    return name.slice(0, 2).toUpperCase();
  };

  const residentName = resident.fullName || resident.residentName || `${resident.firstName || ''} ${resident.lastName || ''}`.trim() || 'Homeowner';
  const blockNum = resident.block || hi.block || '-';
  const lotNum = resident.lotNumber || resident.lot || hi.lot || hi.lot_number || '-';
  const ownershipType = resident.propertyOwnershipType || hi.property_ownership_type || resident.ownershipType || 'Owner';
  const statusStr = resident.status || 'Active';

  return (
    <div className="vhm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vhm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Modal Header */}
        <div className="vhm-header">
          <div className="vhm-header-left">
            <span className="vhm-title-badge">Homeowner Account Details</span>
            <h3 className="vhm-title">{residentName}</h3>
            <span className="vhm-subtitle">
              Blk {blockNum}, Lot {lotNum}
            </span>
          </div>
          <button className="vhm-close" onClick={onClose} aria-label="Close modal" type="button">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="vhm-body">

          {/* System KPI Cards Horizontal Row - Each card opens its own table */}
          <div className="kpi-grid">
            <div
              className={`kpi-card clickable-kpi ${activeTab === 'household' ? 'kpi-active' : ''}`}
              onClick={() => setActiveTab('household')}
              title="Click to view Household Members"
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
                <span className="kpi-value">{members.length}</span>
                <span className="kpi-label">Household Members</span>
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

          {/* Top 2 Info Cards - Visible on initial open / overview, hidden when KPI tables are viewed */}
          {activeTab === 'overview' && (
            <div className="vhm-cards-grid">
              {/* Property Information Card */}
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
                </div>
              </div>

              {/* Emergency & Contact Card */}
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
          )}



          {/* TAB 1: HOUSEHOLD MEMBERS TABLE */}
          {activeTab === 'household' && (
            <div className="vhm-tab-pane">
              <section id="vhm-household-section" className="vt-table-section">
                <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 className="vt-section-title">Household Members</h3>
                  <button
                    type="button"
                    className="vhm-back-btn"
                    onClick={() => setActiveTab('overview')}
                  >
                    Back to Overview
                  </button>
                </div>
                <div className="vt-table-container vt-desktop-only">
                  <table className="vt-table">
                    <thead>
                      <tr>
                        <th className="vt-th">Name</th>
                        <th className="vt-th">Relationship</th>
                        <th className="vt-th">Age</th>
                        <th className="vt-th">Classification</th>
                      </tr>
                    </thead>
                    <tbody>
                      {members.length > 0 ? (
                        members.map((member, index) => {
                          const ageNum = parseInt(member.age, 10);
                          const isSenior = !isNaN(ageNum) && ageNum >= 60;
                          const isAdult = !isNaN(ageNum) && ageNum >= 18 && ageNum <= 59;
                          const isTeen = !isNaN(ageNum) && ageNum >= 13 && ageNum <= 17;
                          const isChild = !isNaN(ageNum) && ageNum < 13;
                          const isPwd = member.is_pwd === true || member.is_pwd === 'yes' || member.is_pwd === 'true' || member.is_pwd === 1;

                          return (
                            <tr key={member.id || index} className="vt-tr">
                              <td className="vt-td" style={{ fontWeight: '600', color: '#1e293b' }}>
                                {member.name || 'Unnamed Member'}
                              </td>
                              <td className="vt-td">{member.relation || 'Resident'}</td>
                              <td className="vt-td">{member.age ? `${member.age} yrs` : '-'}</td>
                              <td className="vt-td">
                                <div style={{ display: 'inline-flex', gap: '4px', flexWrap: 'wrap', justifyContent: 'center' }}>
                                  {isSenior && <span className="vt-status-badge warning">Senior</span>}
                                  {isAdult && <span className="vt-status-badge active">Adult</span>}
                                  {isTeen && <span className="vt-status-badge partially_paid">Teen</span>}
                                  {isChild && <span className="vt-status-badge default">Child</span>}
                                  {!isSenior && !isAdult && !isTeen && !isChild && !isPwd && (
                                    <span className="vt-status-badge default">Regular</span>
                                  )}
                                  {isPwd && <span className="vt-status-badge pending" style={{ background: '#ede9fe', color: '#6d28d9', borderColor: '#ddd6fe' }}>PWD</span>}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={4} className="vt-empty-row">
                            <div className="vt-empty-state-in-table">
                              <div className="vt-empty-check-icon">✓</div>
                              <div className="vt-empty-text">
                                <p className="vt-empty-title">No household members added</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards for Household Members */}
                <div className="vt-mobile-cards">
                  {members.length === 0 ? (
                    <div className="vt-mobile-card">
                      <div className="vt-empty-state-in-table">
                        <div className="vt-empty-check-icon">✓</div>
                        <div className="vt-empty-text">
                          <p className="vt-empty-title">No household members added</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    members.map((member, index) => {
                      const ageNum = parseInt(member.age, 10);
                      const isSenior = !isNaN(ageNum) && ageNum >= 60;
                      const isAdult = !isNaN(ageNum) && ageNum >= 18 && ageNum <= 59;
                      const isTeen = !isNaN(ageNum) && ageNum >= 13 && ageNum <= 17;
                      const isChild = !isNaN(ageNum) && ageNum < 13;
                      const isPwd = member.is_pwd === true || member.is_pwd === 'yes' || member.is_pwd === 'true' || member.is_pwd === 1;

                      return (
                        <div key={`mob-mem-${member.id || index}`} className="vt-mobile-card">
                          <div className="vt-card-header">
                            <strong className="vt-card-title">{member.name || 'Unnamed Member'}</strong>
                            <div style={{ display: 'inline-flex', gap: '4px', flexWrap: 'wrap' }}>
                              {isSenior && <span className="vt-status-badge warning">Senior</span>}
                              {isAdult && <span className="vt-status-badge active">Adult</span>}
                              {isTeen && <span className="vt-status-badge partially_paid">Teen</span>}
                              {isChild && <span className="vt-status-badge default">Child</span>}
                              {!isSenior && !isAdult && !isTeen && !isChild && !isPwd && (
                                <span className="vt-status-badge default">Regular</span>
                              )}
                              {isPwd && <span className="vt-status-badge pending" style={{ background: '#ede9fe', color: '#6d28d9', borderColor: '#ddd6fe' }}>PWD</span>}
                            </div>
                          </div>
                          <div className="vt-card-grid">
                            <div className="vt-card-item">
                              <span className="vt-card-label">Relationship</span>
                              <span className="vt-card-val">{member.relation || 'Resident'}</span>
                            </div>
                            <div className="vt-card-item">
                              <span className="vt-card-label">Age</span>
                              <span className="vt-card-val">{member.age ? `${member.age} yrs` : '-'}</span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          )}

          {/* TAB 2: BILLING LEDGER & STATEMENTS */}
          {activeTab === 'bills' && (
            <div className="vhm-tab-pane">
              <section id="vhm-billing-section" className="vt-table-section">
                <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 className="vt-section-title">Billing Ledger &amp; Statements</h3>
                  <button
                    type="button"
                    className="vhm-back-btn"
                    onClick={() => setActiveTab('overview')}
                  >
                    Back to Overview
                  </button>
                </div>
                <div className="vt-table-container vt-desktop-only">
                  <table className="vt-table">
                    <thead>
                      <tr>
                        <th>Bill Reference</th>
                        <th>Bill Type</th>
                        <th>Billing Period</th>
                        <th>Due Date</th>
                        <th>Amount</th>
                        <th>Status</th>
                        <th className="vt-actions-col">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {bills.length > 0 ? (
                        bills.map((b) => {
                          const bStatus = (b.status || 'pending').toLowerCase();
                          return (
                            <tr key={b.id}>
                              <td className="vt-ref-cell">
                                <span className="vt-ref-number">{b.billNumber || b.billReference || `BILL-${b.id}`}</span>
                              </td>
                              <td>
                                <span
                                  className="vt-type-badge"
                                  style={{
                                    backgroundColor: getBillTypeColor(b.billType).bg,
                                    color: getBillTypeColor(b.billType).text
                                  }}
                                >
                                  {b.billType}
                                </span>
                              </td>
                              <td>{b.billingPeriod || '-'}</td>
                              <td>{formatDate(b.dueDate)}</td>
                              <td className="vt-amount">
                                {formatCurrency(b.amount)}
                              </td>
                              <td>
                                <span className={`vt-status-badge ${bStatus} vt-status-${bStatus}`}>
                                  {b.status || 'Pending'}
                                </span>
                              </td>
                              <td className="vt-actions-cell">
                                <Button
                                  item={b}
                                  showView={true}
                                  viewLabel="View"
                                  onView={(billItem) => {
                                    const fullBill = {
                                      ...billItem,
                                      lotNumber: billItem.lotNumber || resident?.lotNumber || resident?.lot,
                                      block: billItem.block || resident?.block,
                                      residentName: billItem.residentName || resident?.fullName || resident?.name,
                                      billReference: billItem.billReference || billItem.billNumber || `B - ${String(billItem.id).padStart(2, '0')}`
                                    };

                                    const isBillPaid = (billItem.status || '').toLowerCase() === 'paid';
                                    if (isBillPaid) {
                                      // If paid, show receipt modal directly
                                      const receiptData = billItem.payment || {
                                        id: billItem.id,
                                        amount: billItem.amountPaid || billItem.amount,
                                        paymentMethod: billItem.paymentMethod || 'Cash',
                                        paymentDate: billItem.paidDate || billItem.datePaid || billItem.updatedAt || billItem.dueDate,
                                        status: 'paid',
                                        approvedDate: billItem.paidDate || billItem.datePaid || billItem.updatedAt || billItem.dueDate,
                                        residentName: fullBill.residentName,
                                        block: fullBill.block,
                                        lotNumber: fullBill.lotNumber,
                                        billType: fullBill.billType,
                                        billReference: fullBill.billReference
                                      };
                                      setSelectedReceipt(receiptData);
                                      setShowReceiptModal(true);
                                    } else {
                                      // If unpaid, show view modal with pay and send notice actions
                                      setSelectedBill(fullBill);
                                      setShowViewBillModal(true);
                                    }
                                  }}
                                  variant="billing"
                                />
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={7} className="vt-empty-row">
                            <div className="vt-empty-state-in-table">
                              <div className="vt-empty-check-icon">✓</div>
                              <div className="vt-empty-text">
                                <p className="vt-empty-title">All clear! No billing records found</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards for Billing Ledger */}
                <div className="vt-mobile-cards">
                  {bills.length === 0 ? (
                    <div className="vt-mobile-card">
                      <div className="vt-empty-state-in-table">
                        <div className="vt-empty-check-icon">✓</div>
                        <div className="vt-empty-text">
                          <p className="vt-empty-title">All clear! No billing records found</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    bills.map((b) => {
                      const bStatus = (b.status || 'pending').toLowerCase();
                      return (
                        <div key={`mob-vhm-b-${b.id}`} className="vt-mobile-card">
                          <div className="vt-card-header">
                            <span className="vt-ref-number">{b.billNumber || b.billReference || `BILL-${b.id}`}</span>
                            <span className={`vt-status-badge ${bStatus} vt-status-${bStatus}`}>
                              {b.status || 'Pending'}
                            </span>
                          </div>
                          <div className="vt-card-grid">
                            <div className="vt-card-item">
                              <span className="vt-card-label">Bill Type</span>
                              <span className="vt-card-val">
                                <span
                                  className="vt-type-badge"
                                  style={{
                                    backgroundColor: getBillTypeColor(b.billType).bg,
                                    color: getBillTypeColor(b.billType).text
                                  }}
                                >
                                  {b.billType || '-'}
                                </span>
                              </span>
                            </div>
                            <div className="vt-card-item">
                              <span className="vt-card-label">Amount</span>
                              <span className="vt-card-val vt-amount">{formatCurrency(b.amount)}</span>
                            </div>
                            <div className="vt-card-item">
                              <span className="vt-card-label">Billing Period</span>
                              <span className="vt-card-val">{b.billingPeriod || '-'}</span>
                            </div>
                            <div className="vt-card-item">
                              <span className="vt-card-label">Due Date</span>
                              <span className="vt-card-val">{formatDate(b.dueDate)}</span>
                            </div>
                          </div>
                          <div className="vt-card-actions">
                            <Button
                              item={b}
                              showView={true}
                              viewLabel="View"
                              onView={(billItem) => {
                                const fullBill = {
                                  ...billItem,
                                  lotNumber: billItem.lotNumber || resident?.lotNumber || resident?.lot,
                                  block: billItem.block || resident?.block,
                                  residentName: billItem.residentName || resident?.fullName || resident?.name,
                                  billReference: billItem.billReference || billItem.billNumber || `B - ${String(billItem.id).padStart(2, '0')}`
                                };

                                const isBillPaid = (billItem.status || '').toLowerCase() === 'paid';
                                if (isBillPaid) {
                                  const receiptData = billItem.payment || {
                                    id: billItem.id,
                                    amount: billItem.amountPaid || billItem.amount,
                                    paymentMethod: billItem.paymentMethod || 'Cash',
                                    paymentDate: billItem.paidDate || billItem.datePaid || billItem.updatedAt || billItem.dueDate,
                                    status: 'paid',
                                    approvedDate: billItem.paidDate || billItem.datePaid || billItem.updatedAt || billItem.dueDate,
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
                              }}
                              variant="billing"
                            />
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
            </div>
          )}

          {/* TAB 3: VIOLATIONS & PENALTIES (Uses Sentrina vt-table) */}
          {activeTab === 'violations' && (
            <div className="vhm-tab-pane">
              <section id="vhm-violations-section" className="vt-table-section">
                <div className="vt-section-header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <h3 className="vt-section-title">Violation Notices &amp; History</h3>
                  <button
                    type="button"
                    className="vhm-back-btn"
                    onClick={() => setActiveTab('overview')}
                  >
                    Back to Overview
                  </button>
                </div>
                <div className="vt-table-container vt-desktop-only">
                  <table className="vt-table">
                    <thead>
                      <tr>
                        <th className="vt-th">Ticket No.</th>
                        <th className="vt-th">Violation Type</th>
                        <th className="vt-th">Date Issued</th>
                        <th className="vt-th">Penalty</th>
                        <th className="vt-th">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {violations.length > 0 ? (
                        violations.map((v) => {
                          const vStatus = (v.status || 'pending').toLowerCase();
                          return (
                            <tr key={v.id} className="vt-tr">
                              <td className="vt-td" style={{ fontWeight: '600' }}>
                                {v.referenceNumber || `VIO-${v.id}`}
                              </td>
                              <td className="vt-td">
                                <div style={{ fontWeight: '600', color: '#1e293b' }}>{v.violationType}</div>
                                {v.description && (
                                  <div style={{ color: '#64748b', fontSize: '0.8rem' }}>{v.description}</div>
                                )}
                              </td>
                              <td className="vt-td">{formatDate(v.dateIssued)}</td>
                              <td className="vt-td" style={{ fontWeight: '700' }}>
                                {Number(v.penalty) > 0 ? formatCurrency(v.penalty) : 'Warning'}
                              </td>
                              <td className="vt-td">
                                <span className={`vt-status-badge ${vStatus === 'resolved' || vStatus === 'paid' ? 'paid' : 'pending'}`}>
                                  {v.status || 'Pending'}
                                </span>
                              </td>
                            </tr>
                          );
                        })
                      ) : (
                        <tr>
                          <td colSpan={5} className="vt-empty-row">
                            <div className="vt-empty-state-in-table">
                              <div className="vt-empty-check-icon">✓</div>
                              <div className="vt-empty-text">
                                <p className="vt-empty-title">Clean record! No violations found</p>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards for Violations */}
                <div className="vt-mobile-cards">
                  {violations.length === 0 ? (
                    <div className="vt-mobile-card">
                      <div className="vt-empty-state-in-table">
                        <div className="vt-empty-check-icon">✓</div>
                        <div className="vt-empty-text">
                          <p className="vt-empty-title">Clean record! No violations found</p>
                        </div>
                      </div>
                    </div>
                  ) : (
                    violations.map((v) => {
                      const vStatus = (v.status || 'pending').toLowerCase();
                      return (
                        <div key={`mob-vhm-v-${v.id}`} className="vt-mobile-card">
                          <div className="vt-card-header">
                            <span className="vt-ref-number">{v.referenceNumber || `VIO-${v.id}`}</span>
                            <span className={`vt-status-badge ${vStatus === 'resolved' || vStatus === 'paid' ? 'paid' : 'pending'}`}>
                              {v.status || 'Pending'}
                            </span>
                          </div>
                          <div className="vt-card-title-wrap">
                            <strong className="vt-card-title">{v.violationType || '-'}</strong>
                            {v.description && (
                              <span style={{ fontSize: '12px', color: '#64748b' }}>{v.description}</span>
                            )}
                          </div>
                          <div className="vt-card-grid">
                            <div className="vt-card-item">
                              <span className="vt-card-label">Date Issued</span>
                              <span className="vt-card-val">{formatDate(v.dateIssued)}</span>
                            </div>
                            <div className="vt-card-item">
                              <span className="vt-card-label">Penalty</span>
                              <span className="vt-card-val vt-amount">
                                {Number(v.penalty) > 0 ? formatCurrency(v.penalty) : 'Warning'}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </section>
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