import React, { useEffect, useCallback, useState } from 'react';
import './ViewHomeownersDetailsModal.css';


const getBillTypeColor = (type) => {
  const t = (type || '').toLowerCase();
  if (t.includes('water')) return { bg: '#e0f2fe', text: '#0284c7' };
  if (t.includes('electric')) return { bg: '#fef08a', text: '#ca8a04' };
  if (t.includes('maintenance')) return { bg: '#f3e8ff', text: '#9333ea' };
  if (t.includes('security')) return { bg: '#fee2e2', text: '#dc2626' };
  if (t.includes('association') || t.includes('dues')) return { bg: '#dcfce7', text: '#16a34a' };
  if (t.includes('utility')) return { bg: '#ffedd5', text: '#ea580c' };
  return { bg: '#f3f4f6', text: '#4b5563' };
};


function ViewHomeownersDetailsModal({ show, resident, houseInfo, bills = [], violations = [], onClose }) {
  const [activeTab, setActiveTab] = useState('household'); // 'household', 'bills', 'violations'

  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
      setActiveTab('household');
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

  return (
    <div className="vhm-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="vhm-modal" onClick={(e) => e.stopPropagation()}>
        
        {/* Profile Header */}
        <div className="vhm-header" style={{ justifyContent: 'center' }}>
          <div className="vhm-title">
            <h3 style={{ fontSize: '18px', fontWeight: '600', margin: 0, textAlign: 'center' }}>Homeowner Details</h3>
          </div>
          <button className="vhm-close-btn" onClick={onClose} aria-label="Close" style={{ position: 'absolute', right: '22px' }}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Modal Navigation Tabs */}
        <div className="vhm-nav-tabs">
          <button
            className={`vhm-nav-tab ${activeTab === 'household' ? 'active' : ''}`}
            onClick={() => setActiveTab('household')}
          >
            House Info
          </button>
          <button
            className={`vhm-nav-tab ${activeTab === 'bills' ? 'active' : ''}`}
            onClick={() => setActiveTab('bills')}
          >
            Bills & Dues
            {activeBills.length > 0 && <span className="vhm-tab-badge warning">{activeBills.length}</span>}
          </button>
          <button
            className={`vhm-nav-tab ${activeTab === 'violations' ? 'active' : ''}`}
            onClick={() => setActiveTab('violations')}
          >
            Violations
            {activeViolations.length > 0 && <span className="vhm-tab-badge danger">{activeViolations.length}</span>}
          </button>
        </div>

        {/* Modal Scrollable Body */}
        <div className="vhm-body">

          {/* TAB 1: HOUSEHOLD & PROPERTY */}
          {activeTab === 'household' && (
            <>


              {/* Quick Overview Stats */}
              <div className="vhm-stats-grid" style={{ marginTop: '16px' }}>
                <div className="vhm-stat-card stat-blue">
                  <span className="vhm-stat-label">Total Household</span>
                  <span className="vhm-stat-value">{members.length} {members.length === 1 ? 'Member' : 'Members'}</span>
                </div>
                <div className="vhm-stat-card stat-amber">
                  <span className="vhm-stat-label">Senior Citizens</span>
                  <span className="vhm-stat-value">{seniorCount} Senior{seniorCount !== 1 ? 's' : ''}</span>
                </div>
                <div className="vhm-stat-card stat-slate">
                  <span className="vhm-stat-label">PWDs Registered</span>
                  <span className="vhm-stat-value">{pwdCount} PWD{pwdCount !== 1 ? 's' : ''}</span>
                </div>
              </div>

              {/* Property Information Section */}
              <div className="vhm-section">
                <div className="vhm-section-header">
                  <h4>Property Information</h4>
                </div>
                <div className="vhm-property-grid">
                  <div className="vhm-property-item">
                    <span className="label">Block</span>
                    <span className="value">{hi.block || resident.block || '-'}</span>
                  </div>
                  <div className="vhm-property-item">
                    <span className="label">Lot</span>
                    <span className="value">{hi.lot || hi.lot_number || resident.lotNumber || resident.lot || '-'}</span>
                  </div>
                  <div className="vhm-property-item">
                    <span className="label">Phase</span>
                    <span className="value">{hi.phase || resident.phase || '-'}</span>
                  </div>
                  <div className="vhm-property-item">
                    <span className="label">Ownership Type</span>
                    <span className="value">{hi.property_ownership_type || '-'}</span>
                  </div>
                </div>
              </div>

              {/* Household Members Section */}
              <div className="vhm-section">
                <div className="vhm-section-header">
                  <h4>Household Members</h4>
                  <span className="vhm-count-badge">{members.length}</span>
                </div>

                {members.length > 0 ? (
                  <div className="vhm-cards-list">
                    {members.map((member, index) => {
                      const isSenior = Number(member.age) >= 60;
                      const isPwd = member.is_pwd === true || member.is_pwd === 'yes' || member.is_pwd === 'true' || member.is_pwd === 1;

                      return (
                        <div key={member.id || index} className="vhm-member-card">
                          <div className="vhm-member-details">
                            <span className="vhm-member-name">{member.name || 'Unnamed Member'}</span>
                            <span className="vhm-member-sub">
                              {member.relation || 'Member'} {member.age ? `• ${member.age} yrs old` : ''}
                            </span>
                          </div>
                          <div className="vhm-badges">
                            {isSenior && <span className="vhm-badge badge-amber">Senior</span>}
                            {isPwd && <span className="vhm-badge badge-blue">PWD</span>}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="vhm-empty-state">No household members recorded.</div>
                )}
              </div>

              {/* Registered Vehicles Section */}
              <div className="vhm-section">
                <div className="vhm-section-header">
                  <h4>Vehicle Registrations</h4>
                  <span className="vhm-count-badge">{vehicles.length}</span>
                </div>

                {vehicles.length > 0 ? (
                  <div className="vhm-cards-list">
                    {vehicles.map((vehicle, index) => (
                      <div key={vehicle.id || index} className="vhm-vehicle-card">
                        <div className="vhm-vehicle-details">
                          <span className="vhm-vehicle-type">{vehicle.type || 'Vehicle'}</span>
                          <div className="vhm-vehicle-meta">
                            <span>Plate No: <strong>{vehicle.plate || vehicle.plate_number || 'N/A'}</strong></span>
                            <span>CS No: <strong>{vehicle.cs_number || 'N/A'}</strong></span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="vhm-empty-state">No vehicle registration recorded.</div>
                )}
              </div>

              {/* Emergency Contact Section */}
              <div className="vhm-section">
                <div className="vhm-section-header">
                  <h4>Emergency Contact</h4>
                </div>
                
                <div className="vhm-emergency-card">
                  <div className="vhm-emergency-header">
                    <div>
                      <span className="vhm-emergency-name">{hi.emergency_contact || 'Not provided'}</span>
                      <span className="vhm-emergency-relation">{hi.emergency_relationship ? `(${hi.emergency_relationship})` : ''}</span>
                    </div>
                  </div>

                  <div className="vhm-emergency-grid">
                    <div className="vhm-emergency-item">
                      <span className="label">Phone Number</span>
                      <span className="value">{hi.emergency_phone || 'Not provided'}</span>
                    </div>
                    <div className="vhm-emergency-item">
                      <span className="label">Alternative Address</span>
                      <span className="value">{hi.emergency_address || 'Not provided'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {/* TAB 2: ACTIVE & PAST BILLS */}
          {activeTab === 'bills' && (
            <div className="vhm-tab-content">
              {/* Bills Summary Banner */}
              <div className="vhm-summary-banner">
                <div className="banner-item">
                  <span className="banner-lbl">Active Unpaid Bills</span>
                  <span className="banner-val danger">{formatCurrency(totalActiveBillsAmt)}</span>
                  <span className="banner-sub">{activeBills.length} pending bill item{activeBills.length !== 1 ? 's' : ''}</span>
                </div>
                <div className="banner-item">
                  <span className="banner-lbl">Settled Bills</span>
                  <span className="banner-val success">{paidBills.length}</span>
                  <span className="banner-sub">Paid statement records</span>
                </div>
              </div>

              {/* Active / Unpaid Bills List */}
              <div className="vhm-section">
                <div className="vhm-section-header">
                  <h4>Pending &amp; Active Statements</h4>
                  <span className="vhm-count-badge warning">{activeBills.length}</span>
                </div>

                {activeBills.length === 0 ? (
                  <div className="vhm-empty-state positive">
                    ✓ All clear! Resident has no outstanding or overdue bills.
                  </div>
                ) : (
                  <div className="vhm-items-table-wrapper">
                    <table className="vhm-items-table">
                      <thead>
                        <tr>
                          <th>Bill No.</th>
                          <th>Type / Period</th>
                          <th>Due Date</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeBills.map((b) => (
                          <tr key={b.id}>
                            <td><strong>{b.billNumber || `BILL-${b.id}`}</strong></td>
                            <td>
                              <div style={{ display: 'inline-block', padding: '2px 6px', borderRadius: '4px', backgroundColor: getBillTypeColor(b.billType).bg, color: getBillTypeColor(b.billType).text, fontSize: '0.85em', fontWeight: '500' }}>{b.billType}</div>
                              {b.billingPeriod && <small className="text-muted">{b.billingPeriod}</small>}
                            </td>
                            <td>{formatDate(b.dueDate)}</td>
                            <td className="amt-cell danger">{formatCurrency(b.amount)}</td>
                            <td>
                              <span className={`status-pill ${b.status?.toLowerCase() === 'overdue' ? 'overdue' : 'pending'}`}>
                                {b.status || 'Pending'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Paid Bills History */}
              {paidBills.length > 0 && (
                <div className="vhm-section">
                  <div className="vhm-section-header">
                    <h4>Paid Bills History</h4>
                    <span className="vhm-count-badge">{paidBills.length}</span>
                  </div>
                  <div className="vhm-items-table-wrapper">
                    <table className="vhm-items-table">
                      <thead>
                        <tr>
                          <th>Bill No.</th>
                          <th>Type</th>
                          <th>Amount</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {paidBills.map((b) => (
                          <tr key={b.id}>
                            <td>{b.billNumber || `BILL-${b.id}`}</td>
                            <td><span style={{ display: 'inline-block', padding: '2px 6px', borderRadius: '4px', backgroundColor: getBillTypeColor(b.billType).bg, color: getBillTypeColor(b.billType).text, fontSize: '0.85em', fontWeight: '500' }}>{b.billType}</span></td>
                            <td className="amt-cell">{formatCurrency(b.amount)}</td>
                            <td><span className="status-pill settled">Paid</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: ACTIVE & PAST VIOLATIONS */}
          {activeTab === 'violations' && (
            <div className="vhm-tab-content">
              {/* Violation Summary Banner */}
              <div className="vhm-summary-banner">
                <div className="banner-item">
                  <span className="banner-lbl">Unresolved Violations</span>
                  <span className="banner-val danger">{activeViolations.length}</span>
                  <span className="banner-sub">Pending / unsettled notices</span>
                </div>
                <div className="banner-item">
                  <span className="banner-lbl">Total Unpaid Penalties</span>
                  <span className="banner-val danger">{formatCurrency(totalActivePenalties)}</span>
                  <span className="banner-sub">Linked to resident balance</span>
                </div>
                <div className="banner-item">
                  <span className="banner-lbl">Settled Cases</span>
                  <span className="banner-val success">{resolvedViolations.length}</span>
                  <span className="banner-sub">Resolved notices</span>
                </div>
              </div>

              {/* Active Violations List */}
              <div className="vhm-section">
                <div className="vhm-section-header">
                  <h4>Active / Unsettled Violations</h4>
                  <span className="vhm-count-badge danger">{activeViolations.length}</span>
                </div>

                {activeViolations.length === 0 ? (
                  <div className="vhm-empty-state positive">
                    ✓ Clean record! No unresolved violations or penalties on file for this property.
                  </div>
                ) : (
                  <div className="vhm-items-table-wrapper">
                    <table className="vhm-items-table">
                      <thead>
                        <tr>
                          <th>Ticket No.</th>
                          <th>Violation Type</th>
                          <th>Issued Date</th>
                          <th>Penalty</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {activeViolations.map((v) => (
                          <tr key={v.id}>
                            <td><strong>{v.referenceNumber || `VIO-${v.id}`}</strong></td>
                            <td>
                              <div>{v.violationType}</div>
                              {v.description && <small className="text-muted">{v.description}</small>}
                            </td>
                            <td>{formatDate(v.dateIssued)}</td>
                            <td className="amt-cell danger">
                              {Number(v.penalty) > 0 ? formatCurrency(v.penalty) : 'Warning'}
                            </td>
                            <td>
                              <span className="status-pill pending">{v.status || 'Pending'}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Resolved Violations History */}
              {resolvedViolations.length > 0 && (
                <div className="vhm-section">
                  <div className="vhm-section-header">
                    <h4>Resolved Violations History</h4>
                    <span className="vhm-count-badge">{resolvedViolations.length}</span>
                  </div>
                  <div className="vhm-items-table-wrapper">
                    <table className="vhm-items-table">
                      <thead>
                        <tr>
                          <th>Ticket No.</th>
                          <th>Type</th>
                          <th>Issued Date</th>
                          <th>Penalty</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {resolvedViolations.map((v) => (
                          <tr key={v.id}>
                            <td>{v.referenceNumber || `VIO-${v.id}`}</td>
                            <td>{v.violationType}</td>
                            <td>{formatDate(v.dateIssued)}</td>
                            <td className="amt-cell">{formatCurrency(v.penalty)}</td>
                            <td><span className="status-pill settled">Resolved</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          )}

        </div>



      </div>
    </div>
  );
}

export default ViewHomeownersDetailsModal;