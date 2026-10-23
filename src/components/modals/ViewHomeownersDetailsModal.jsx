import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './ViewHomeownersDetailsModal.css';
import Button from '../buttons/Button';
import ViewBillsModal from './ViewBillsModal';
import ViewPaymentModal from './ViewPaymentModal';
import PayBillModal from './PayBillModal';
import ChangeHouseModal from './ChangeHouseModal';
import ConfirmDialog from '../shared/ConfirmDialog';
import { useBilling } from '../../hooks/useBilling';
import { useToast } from '../../contexts/ToastContext';

function ViewHomeownersDetailsModal({
  show,
  resident,
  houseInfo,
  bills = [],
  violations = [],
  loadingDetails = false,
  onClose,
  onRefresh,
  onNavigateResident,
  totalResidentsCount = 0,
  currentResidentIndex = -1
}) {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState('overview'); // 'overview', 'bills', 'violations'
  const [billFilter, setBillFilter] = useState('all'); // 'all' | 'unpaid' | 'paid'
  const [violationFilter, setViolationFilter] = useState('all'); // 'all' | 'active' | 'resolved'
  const [selectedBill, setSelectedBill] = useState(null);
  const [showViewBillModal, setShowViewBillModal] = useState(false);
  const [showPayBillModal, setShowPayBillModal] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState(null);
  const [showReceiptModal, setShowReceiptModal] = useState(false);

  // Module 1.2 #7: Admin/Staff direct House & Census edit + Status toggle
  const [showEditHouseModal, setShowEditHouseModal] = useState(false);
  const [savingHouseInfo, setSavingHouseInfo] = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);
  const [showStatusConfirm, setShowStatusConfirm] = useState(false);
  const [localStatus, setLocalStatus] = useState(null);

  const { payCash, sendNotice } = useBilling(); // useBilling provides payCash and sendNotice

  useEffect(() => {
    setLocalStatus(resident?.status || 'active');
    setBillFilter('all');
    setViolationFilter('all');
  }, [resident]);

  const handleEscape = useCallback((e) => {
    if (e.key === 'Escape') {
      if (showStatusConfirm) setShowStatusConfirm(false);
      else if (showEditHouseModal) setShowEditHouseModal(false);
      else if (showReceiptModal) setShowReceiptModal(false);
      else if (showPayBillModal) setShowPayBillModal(false);
      else if (showViewBillModal) setShowViewBillModal(false);
      else onClose();
    }
  }, [showStatusConfirm, showEditHouseModal, showReceiptModal, showPayBillModal, showViewBillModal, onClose]);

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  const filteredBillsList = useMemo(() => {
    if (billFilter === 'unpaid') return bills.filter(b => (b.status || '').toLowerCase() !== 'paid');
    if (billFilter === 'paid') return bills.filter(b => (b.status || '').toLowerCase() === 'paid');
    return bills;
  }, [bills, billFilter]);

  const filteredViolationsList = useMemo(() => {
    if (violationFilter === 'active') {
      return violations.filter(v => {
        const s = (v.status || '').toLowerCase();
        return s !== 'resolved' && s !== 'paid';
      });
    }
    if (violationFilter === 'resolved') {
      return violations.filter(v => {
        const s = (v.status || '').toLowerCase();
        return s === 'resolved' || s === 'paid';
      });
    }
    return violations;
  }, [violations, violationFilter]);

  if (!show || !resident) return null;

  const hi = houseInfo || {};
  const members = hi.householdMembers || [];
  const totalOccupants = hi.totalMembers !== undefined
    ? hi.totalMembers
    : resident?.totalOccupants !== undefined
    ? resident.totalOccupants
    : (members.length > 0 ? members.length : 1);
  const seniorCount = hi.seniorCount !== undefined
    ? hi.seniorCount
    : resident?.seniorCount !== undefined
    ? resident.seniorCount
    : members.filter(m => parseInt(m.age, 10) >= 60 || m.relation === 'Senior').length;
  const pwdCount = hi.pwdCount !== undefined
    ? hi.pwdCount
    : resident?.pwdCount !== undefined
    ? resident.pwdCount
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

  // Active / Unpaid Bills & Violations
  const activeBills = bills.filter(b => b.status?.toLowerCase() !== 'paid');
  const paidBillsCount = bills.filter(b => b.status?.toLowerCase() === 'paid').length;
  const totalActiveBillsAmt = activeBills.reduce((acc, curr) => acc + (Number(curr.amount) || 0), 0);

  const activeViolations = violations.filter(v => {
    const s = (v.status || '').toLowerCase();
    return s !== 'resolved' && s !== 'paid';
  });
  const resolvedViolationsCount = violations.length - activeViolations.length;

  // Ownership string & status
  const ownershipType = hi.property_ownership_type || resident.propertyOwnershipType || resident.property_ownership_type || resident.ownership || 'Homeowner';
  const currentStatus = (localStatus || resident.status || 'active').toLowerCase();
  const isInactive = currentStatus === 'inactive';
  const statusStr = isInactive ? 'MOVED OUT (INACTIVE)' : 'ACTIVE';
  const lotNum = resident.lotNumber || resident.lot_number || resident.lot || '-';
  const blockNum = resident.block || '-';
  const creditBalance = Number(resident.creditBalance ?? resident.credit_balance ?? 0);

  const emergencyContactVal = hi.emergency_contact || resident.emergencyContact || '';
  const emergencyRelationshipVal = hi.emergency_relationship || resident.emergencyRelationship || '';
  const emergencyPhoneVal = hi.emergency_phone || resident.emergencyPhone || '';
  const emergencyAddressVal = hi.emergency_address || resident.emergencyAddress || '';
  const hasEmergencyInfo = Boolean(emergencyContactVal.trim() || emergencyPhoneVal.trim());

  const canNavigate = typeof onNavigateResident === 'function' && totalResidentsCount > 1 && currentResidentIndex >= 0;
  const hasPrevResident = canNavigate && currentResidentIndex > 0;
  const hasNextResident = canNavigate && currentResidentIndex < totalResidentsCount - 1;

  const handleSaveHouseInfo = async (updatedData) => {
    if (!resident?.id) return;
    setSavingHouseInfo(true);
    try {
      const response = await fetch(`/api/profile/house/${resident.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          propertyOwnershipType: updatedData.property_ownership_type,
          emergencyContact: updatedData.emergency_contact,
          emergencyRelationship: updatedData.emergency_relationship,
          emergencyPhone: updatedData.emergency_phone,
          emergency_address: updatedData.emergency_address,
          totalMembers: updatedData.totalMembers,
          seniorCount: updatedData.seniorCount,
          pwdCount: updatedData.pwdCount
        })
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        showToast('success', 'House & Census profile updated successfully!');
        setShowEditHouseModal(false);
        if (onRefresh) onRefresh();
      } else {
        showToast('error', data.error || 'Failed to update House & Census information');
      }
    } catch {
      showToast('error', 'Failed to update House & Census information');
    } finally {
      setSavingHouseInfo(false);
    }
  };

  const handleToggleAccountStatus = async () => {
    if (!resident?.id || togglingStatus) return;
    const nextStatus = isInactive ? 'active' : 'inactive';
    setTogglingStatus(true);
    try {
      const response = await fetch(`/api/homeowners/${resident.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: nextStatus })
      });
      const data = await response.json().catch(() => ({}));
      if (response.ok) {
        setLocalStatus(nextStatus);
        setShowStatusConfirm(false);
        showToast('success', data.message || `Account status updated to ${nextStatus}.`);
        if (onRefresh) onRefresh();
      } else {
        showToast('error', data.error || 'Failed to update account status');
      }
    } catch {
      showToast('error', 'Failed to update account status');
    } finally {
      setTogglingStatus(false);
    }
  };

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
        {/* #4 Clean Dark Top Header */}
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
                <span className="vhm-tag role">{ownershipType}</span>
                <span className="vhm-tag location">Blk {blockNum}, Lot {lotNum}</span>
                <span
                  className="vhm-tag"
                  style={{
                    background: isInactive ? '#f1f5f9' : '#ecfdf5',
                    color: isInactive ? '#64748b' : '#059669',
                    border: `1px solid ${isInactive ? '#cbd5e1' : '#a7f3d0'}`
                  }}
                >
                  {isInactive ? 'Moved Out' : 'Active'}
                </span>
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            {canNavigate && (
              <div
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  background: 'rgba(255, 255, 255, 0.08)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                  borderRadius: '8px',
                  padding: '3px 6px'
                }}
              >
                <button
                  type="button"
                  disabled={!hasPrevResident}
                  onClick={() => hasPrevResident && onNavigateResident(currentResidentIndex - 1)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: hasPrevResident ? '#ffffff' : 'rgba(255,255,255,0.3)',
                    cursor: hasPrevResident ? 'pointer' : 'not-allowed',
                    padding: '4px 6px',
                    fontSize: '12px',
                    fontWeight: 700
                  }}
                  title="Previous Resident"
                >
                  Prev
                </button>
                <span style={{ fontSize: '11px', fontWeight: 700, color: '#cbd5e1', padding: '0 4px' }}>
                  {currentResidentIndex + 1} / {totalResidentsCount}
                </span>
                <button
                  type="button"
                  disabled={!hasNextResident}
                  onClick={() => hasNextResident && onNavigateResident(currentResidentIndex + 1)}
                  style={{
                    background: 'transparent',
                    border: 'none',
                    color: hasNextResident ? '#ffffff' : 'rgba(255,255,255,0.3)',
                    cursor: hasNextResident ? 'pointer' : 'not-allowed',
                    padding: '4px 6px',
                    fontSize: '12px',
                    fontWeight: 700
                  }}
                  title="Next Resident"
                >
                  Next
                </button>
              </div>
            )}
            <button type="button" className="vhm-close-btn" onClick={onClose} aria-label="Close modal">
              <svg viewBox="0 0 24 24" width="20" height="20" stroke="currentColor" strokeWidth="2.5" fill="none">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
              </svg>
            </button>
          </div>
        </div>

        {/* #2 Slim Segmented Tab Bar */}
        <div className="vhm-tabbar">
          <button
            type="button"
            className={`vhm-tab-btn ${activeTab === 'overview' ? 'active' : ''}`}
            onClick={() => setActiveTab('overview')}
          >
            Overview &amp; Census
            <span className="vhm-tab-count">{totalOccupants}</span>
          </button>
          <button
            type="button"
            className={`vhm-tab-btn ${activeTab === 'bills' ? 'active' : ''}`}
            onClick={() => setActiveTab('bills')}
          >
            Bills &amp; Ledger
            <span className={`vhm-tab-count ${activeBills.length > 0 ? 'warn' : ''}`}>
              {loadingDetails ? '...' : activeBills.length > 0 ? `${activeBills.length} Unpaid (${formatCurrency(totalActiveBillsAmt)})` : `${bills.length} Total`}
            </span>
          </button>
          <button
            type="button"
            className={`vhm-tab-btn ${activeTab === 'violations' ? 'active' : ''}`}
            onClick={() => setActiveTab('violations')}
          >
            Violations
            <span className={`vhm-tab-count ${activeViolations.length > 0 ? 'warn' : ''}`}>
              {loadingDetails ? '...' : activeViolations.length}
            </span>
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="vhm-body">

          {loadingDetails && (
            <div
              style={{
                background: '#eff6ff',
                border: '1px solid #bfdbfe',
                color: '#1e40af',
                borderRadius: '8px',
                padding: '8px 12px',
                fontSize: '12px',
                fontWeight: 600
              }}
            >
              Syncing latest house profile, billing statements, and violation records...
            </div>
          )}

          {/* TAB: OVERVIEW (Compact Strip + 2-Column Compact Cards) */}
          {activeTab === 'overview' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              {/* #3 Compact 3-Column Census Summary Strip */}
              <div className="vhm-census-strip">
                <div className="vhm-census-item">
                  <div>
                    <span className="vhm-census-label">Total Occupants</span>
                    <span className="vhm-census-sub">Living in property</span>
                  </div>
                  <span className="vhm-census-val">{totalOccupants}</span>
                </div>

                <div className="vhm-census-item senior">
                  <div>
                    <span className="vhm-census-label">Senior Citizens</span>
                    <span className="vhm-census-sub">Aged 60+ (Priority)</span>
                  </div>
                  <span className="vhm-census-val">{seniorCount}</span>
                </div>

                <div className="vhm-census-item pwd">
                  <div>
                    <span className="vhm-census-label">PWD Residents</span>
                    <span className="vhm-census-sub">Assistance Priority</span>
                  </div>
                  <span className="vhm-census-val">{pwdCount}</span>
                </div>
              </div>

              {/* #5 Compact 2-Column Grid for Property & Emergency Details */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
                {/* LEFT: Property Information Card */}
                <div className="vhm-info-card">
                  <h4 className="vhm-card-title">Property &amp; Account Info</h4>
                  <div className="vhm-compact-kv-grid">
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Block &amp; Lot</span>
                      <span className="vhm-kv-val">Blk {blockNum}, Lot {lotNum}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Ownership Type</span>
                      <span className="vhm-kv-val">{ownershipType}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Username</span>
                      <span className="vhm-kv-val">@{resident.username || '-'}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Date Registered</span>
                      <span className="vhm-kv-val">{formatDate(resident.dateRegistered || resident.created_at)}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Account Status</span>
                      <span className="vhm-kv-val">
                        <span className={`vt-status-badge ${isInactive ? 'warning' : 'active'}`}>{statusStr}</span>
                      </span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Financial Standing</span>
                      <span className="vhm-kv-val">
                        <span className={`vt-status-badge ${activeBills.length > 0 ? 'warning' : 'active'}`}>
                          {activeBills.length > 0 ? `With Dues (${activeBills.length})` : 'Good Standing'}
                        </span>
                      </span>
                    </div>
                    {creditBalance > 0 && (
                      <div className="vhm-kv-cell full">
                        <span className="vhm-kv-label">Advance / Credit Balance</span>
                        <span className="vhm-kv-val" style={{ color: '#059669' }}>
                          {formatCurrency(creditBalance)}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* RIGHT: Emergency & Contact Details Card */}
                <div className="vhm-info-card">
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '10px', paddingBottom: '8px', borderBottom: '1px solid #f1f5f9' }}>
                    <h4 className="vhm-card-title" style={{ margin: 0, padding: 0, border: 'none' }}>Emergency &amp; Contact Details</h4>
                    {!loadingDetails && !hasEmergencyInfo && (
                      <button
                        type="button"
                        onClick={() => setShowEditHouseModal(true)}
                        style={{
                          background: '#fff1f2',
                          color: '#e11d48',
                          border: '1px solid #fecdd3',
                          borderRadius: '6px',
                          padding: '2px 8px',
                          fontSize: '11px',
                          fontWeight: 700,
                          cursor: 'pointer'
                        }}
                      >
                        Missing — Set Now
                      </button>
                    )}
                  </div>
                  <div className="vhm-compact-kv-grid">
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Emergency Contact</span>
                      <span className="vhm-kv-val" style={{ color: emergencyContactVal ? undefined : '#e11d48' }}>
                        {emergencyContactVal || 'Not Set'}
                      </span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Relationship</span>
                      <span className="vhm-kv-val">{emergencyRelationshipVal || '-'}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Emergency Phone</span>
                      <span className="vhm-kv-val">{emergencyPhoneVal || '-'}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Resident Phone</span>
                      <span className="vhm-kv-val">{resident.phone || resident.contactNumber || '-'}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Resident Email</span>
                      <span className="vhm-kv-val">{resident.email || '-'}</span>
                    </div>
                    <div className="vhm-kv-cell">
                      <span className="vhm-kv-label">Emergency Address</span>
                      <span className="vhm-kv-val">{emergencyAddressVal || '-'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB: BILLS & STATEMENTS (CARDS VIEW) */}
          {activeTab === 'bills' && (
            <div className="vhm-tab-pane">
              <div className="vhm-section-top" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <h3 className="vhm-pane-title">Billing Ledger &amp; Statements ({filteredBillsList.length})</h3>
                <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setBillFilter('all')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: `1px solid ${billFilter === 'all' ? '#0B2239' : '#e2e8f0'}`,
                      background: billFilter === 'all' ? '#0B2239' : '#ffffff',
                      color: billFilter === 'all' ? '#ffffff' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    All ({bills.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillFilter('unpaid')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: `1px solid ${billFilter === 'unpaid' ? '#0B2239' : '#e2e8f0'}`,
                      background: billFilter === 'unpaid' ? '#0B2239' : '#ffffff',
                      color: billFilter === 'unpaid' ? '#ffffff' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    Unpaid / Overdue ({activeBills.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setBillFilter('paid')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: `1px solid ${billFilter === 'paid' ? '#0B2239' : '#e2e8f0'}`,
                      background: billFilter === 'paid' ? '#0B2239' : '#ffffff',
                      color: billFilter === 'paid' ? '#ffffff' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    Paid ({paidBillsCount})
                  </button>
                </div>
              </div>

              {filteredBillsList.length === 0 ? (
                <div className="vhm-empty-card">
                  <div className="vhm-empty-icon">✓</div>
                  <p className="vhm-empty-title">No matching billing records found</p>
                  <p className="vhm-empty-sub">There are no billing statements matching the selected filter.</p>
                </div>
              ) : (
                <div className="vhm-items-grid">
                  {filteredBillsList.map((b) => {
                    const bStatus = (b.status || 'pending').toLowerCase();
                    const isBillPaid = bStatus === 'paid';
                    const paidDateVal = b.paidDate || b.datePaid || b.payment?.paymentDate || null;
                    const paymentMethodVal = b.paymentMethod || b.payment?.paymentMethod || null;
                    const fullBill = {
                      ...b,
                      lotNumber: b.lotNumber || resident?.lotNumber || resident?.lot,
                      block: b.block || resident?.block,
                      residentName: b.residentName || resident?.fullName || resident?.name,
                      billReference: b.billReference || b.billNumber || `B - ${String(b.id).padStart(2, '0')}`
                    };

                    const handleBillClick = () => {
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
                          {isBillPaid && (paidDateVal || paymentMethodVal) && (
                            <div className="vhm-detail-row">
                              <span className="vhm-detail-label">Paid Info</span>
                              <span className="vhm-detail-val" style={{ color: '#059669' }}>
                                {paymentMethodVal ? `${paymentMethodVal}` : 'Paid'}
                                {paidDateVal ? ` · ${formatDate(paidDateVal)}` : ''}
                              </span>
                            </div>
                          )}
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
              <div className="vhm-section-top" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '10px' }}>
                <h3 className="vhm-pane-title">Violation Notices &amp; History ({filteredViolationsList.length})</h3>
                <div style={{ display: 'inline-flex', gap: '6px', flexWrap: 'wrap' }}>
                  <button
                    type="button"
                    onClick={() => setViolationFilter('all')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: `1px solid ${violationFilter === 'all' ? '#0B2239' : '#e2e8f0'}`,
                      background: violationFilter === 'all' ? '#0B2239' : '#ffffff',
                      color: violationFilter === 'all' ? '#ffffff' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    All ({violations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViolationFilter('active')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: `1px solid ${violationFilter === 'active' ? '#0B2239' : '#e2e8f0'}`,
                      background: violationFilter === 'active' ? '#0B2239' : '#ffffff',
                      color: violationFilter === 'active' ? '#ffffff' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    Active / Unresolved ({activeViolations.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setViolationFilter('resolved')}
                    style={{
                      padding: '5px 12px',
                      borderRadius: '999px',
                      fontSize: '11.5px',
                      fontWeight: 700,
                      border: `1px solid ${violationFilter === 'resolved' ? '#0B2239' : '#e2e8f0'}`,
                      background: violationFilter === 'resolved' ? '#0B2239' : '#ffffff',
                      color: violationFilter === 'resolved' ? '#ffffff' : '#475569',
                      cursor: 'pointer'
                    }}
                  >
                    Resolved ({resolvedViolationsCount})
                  </button>
                </div>
              </div>

              {filteredViolationsList.length === 0 ? (
                <div className="vhm-empty-card">
                  <div className="vhm-empty-icon">✓</div>
                  <p className="vhm-empty-title">Clean record! No violations found</p>
                  <p className="vhm-empty-sub">This resident has no violation records matching the selected filter.</p>
                </div>
              ) : (
                <div className="vhm-items-grid">
                  {filteredViolationsList.map((v) => {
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

        {/* #4 Sticky Bottom Action Bar */}
        <div className="vhm-footer">
          <span style={{ fontSize: '12px', color: '#64748b', fontWeight: 600 }}>
            Block {blockNum}, Lot {lotNum} · {ownershipType}
          </span>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Button
              item={resident}
              showEdit={true}
              showDelete={!isInactive}
              showRestore={isInactive}
              editLabel="Edit House & Census"
              deleteLabel={togglingStatus ? 'Updating...' : 'Mark Moved Out'}
              restoreLabel={togglingStatus ? 'Updating...' : 'Reactivate Account'}
              onEdit={() => setShowEditHouseModal(true)}
              onDelete={() => !togglingStatus && setShowStatusConfirm(true)}
              onRestore={() => !togglingStatus && setShowStatusConfirm(true)}
            />
          </div>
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

      <ChangeHouseModal
        show={showEditHouseModal}
        houseInfo={{
          totalMembers: totalOccupants,
          seniorCount,
          pwdCount,
          emergency_contact: emergencyContactVal,
          emergency_relationship: emergencyRelationshipVal,
          emergency_phone: emergencyPhoneVal,
          emergency_address: emergencyAddressVal,
          property_ownership_type: ownershipType
        }}
        user={{
          block: blockNum,
          lotNumber: lotNum
        }}
        saving={savingHouseInfo}
        onClose={() => setShowEditHouseModal(false)}
        onSave={handleSaveHouseInfo}
      />

      <ConfirmDialog
        show={showStatusConfirm}
        title={isInactive ? 'Reactivate Homeowner Account' : 'Mark Resident as Moved Out'}
        message={
          isInactive
            ? `Are you sure you want to reactivate ${resident.fullName || resident.username} (Block ${blockNum}, Lot ${lotNum})?`
            : `Are you sure you want to mark ${resident.fullName || resident.username} (Block ${blockNum}, Lot ${lotNum}) as Moved Out / Inactive?${activeBills.length > 0 ? ` Note: This resident still has ${activeBills.length} unpaid bill(s) (${formatCurrency(totalActiveBillsAmt)}).` : ''}`
        }
        confirmText={isInactive ? 'Reactivate Account' : 'Mark Moved Out'}
        cancelText="Cancel"
        confirmVariant={isInactive ? 'primary' : 'danger'}
        loading={togglingStatus}
        onConfirm={handleToggleAccountStatus}
        onCancel={() => setShowStatusConfirm(false)}
      />
    </div>
  );
}

export default ViewHomeownersDetailsModal;
