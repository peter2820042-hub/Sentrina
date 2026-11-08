import { formatFullTimestamp } from '../../utils/dateUtils';
import React, { useState, useMemo } from 'react';
import './AccountsCards.css';
import Button from '../buttons/Button';

const getOwnershipBadgeStyle = (type) => {
  const t = (type || 'Homeowner').toLowerCase();
  if (t.includes('tenant')) {
    return { bg: '#fffbeb', color: '#b45309', border: '1px solid #fde68a' };
  }
  if (t.includes('family')) {
    return { bg: '#ecfdf5', color: '#047857', border: '1px solid #a7f3d0' };
  }
  if (t.includes('caretaker')) {
    return { bg: '#f3e8ff', color: '#6d28d9', border: '1px solid #ddd6fe' };
  }
  return { bg: '#eff6ff', color: '#1d4ed8', border: '1px solid #bfdbfe' };
};

export function HomeownerCardGrid({
  items = [],
  loading = false,
  onView,
  onChangeCredentials,
  onDelete
}) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">Homeowners ({items.length})</h3>
      </div>

      {items.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">No Homeowners Found</h4>
          <p className="acc-empty-desc">There are no homeowners matching the selected block, lot, census filter, or search keywords.</p>
        </div>
      ) : (
        <div className="acc-cards-grid">
          {items.map((resident) => {
            const initials = (resident.fullName || 'User')
              .split(' ')
              .map(w => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase();

            const lotDisplay = resident.block && resident.lotNumber
              ? `Blk ${resident.block}, Lot ${resident.lotNumber}`
              : resident.block
              ? `Blk ${resident.block}`
              : resident.lotNumber
              ? `Lot ${resident.lotNumber}`
              : 'Pending Address';

            const statusLower = (resident.status || 'active').toLowerCase();
            const isInactive = statusLower === 'inactive';
            const ownershipLabel = resident.propertyOwnershipType || 'Homeowner';
            const ownershipStyle = getOwnershipBadgeStyle(ownershipLabel);

            const totalOccupants = Math.max(1, parseInt(resident.totalOccupants || 1, 10));
            const seniorCount = Math.max(0, parseInt(resident.seniorCount || 0, 10));
            const pwdCount = Math.max(0, parseInt(resident.pwdCount || 0, 10));
            const hasEmergencyContact = Boolean((resident.emergencyContact || '').trim() || (resident.emergencyPhone || '').trim());

            return (
              <div
                key={resident.id}
                className={`acc-profile-card ${isInactive ? 'acc-card-inactive' : ''}`}
                onClick={() => onView && onView(resident)}
                style={{ cursor: onView ? 'pointer' : 'default' }}
              >
                <div className="acc-card-top">
                  <div className="acc-avatar">
                    {resident.profileImage ? (
                      <img src={resident.profileImage} alt={resident.fullName || 'Resident'} />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className="acc-card-identity">
                    <div className="acc-name-row" style={{ justifyContent: 'space-between' }}>
                      <h4 className="acc-card-name" title={resident.fullName}>
                        {resident.fullName || 'Unnamed Homeowner'}
                      </h4>
                      <span className={`acc-status-pill ${isInactive ? 'inactive' : 'active'}`}>
                        {isInactive ? 'Moved Out' : 'Active'}
                      </span>
                    </div>
                    <p className="acc-card-sub">
                      @{resident.username || 'homeowner'}
                    </p>
                  </div>
                </div>

                {/* Module 1.2 #6: Household Census, Vulnerability & Emergency Contact Pills */}
                <div className="acc-census-pills-row">
                  <span className="acc-census-pill occupants" title="Total Registered Household Occupants">
                    {totalOccupants} {totalOccupants === 1 ? 'Occupant' : 'Occupants'}
                  </span>
                  {seniorCount > 0 && (
                    <span className="acc-census-pill senior" title="Senior Citizens (Aged 60+) — Priority Assistance">
                      {seniorCount} {seniorCount === 1 ? 'Senior' : 'Seniors'}
                    </span>
                  )}
                  {pwdCount > 0 && (
                    <span className="acc-census-pill pwd" title="Persons with Disability — Priority Evacuation">
                      {pwdCount} PWD
                    </span>
                  )}
                  {!hasEmergencyContact ? (
                    <span className="acc-census-pill emergency-missing" title="Emergency contact information has not been completed yet">
                      No Emergency Info
                    </span>
                  ) : (
                    <span className="acc-census-pill emergency-ok" title={`Emergency Contact: ${resident.emergencyContact}${resident.emergencyPhone ? ` (${resident.emergencyPhone})` : ''}`}>
                      Emergency Contact
                    </span>
                  )}
                </div>

                <div className="acc-card-details">
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Property Unit:</span>
                    <span className="acc-lot-tag">{lotDisplay}</span>
                  </div>
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Ownership:</span>
                    <span
                      className="acc-ownership-pill"
                      style={{
                        background: ownershipStyle.bg,
                        color: ownershipStyle.color,
                        border: ownershipStyle.border
                      }}
                    >
                      {ownershipLabel}
                    </span>
                  </div>
                  {resident.phone && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Contact:</span>
                      <span className="acc-detail-val">{resident.phone}</span>
                    </div>
                  )}
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Registered:</span>
                    <span className="acc-detail-val" style={{ fontSize: '11px', color: '#64748b' }}>
                      {formatFullTimestamp(resident.createdAt || resident.created_at || resident.dateRegistered)}
                    </span>
                  </div>
                </div>

                <div className="acc-card-footer" onClick={(e) => e.stopPropagation()}>
                  <Button
                    onView={onView}
                    onEdit={onChangeCredentials}
                    onDelete={onDelete}
                    item={resident}
                    showView={!!onView}
                    showEdit={!!onChangeCredentials}
                    showDelete={!!onDelete}
                    viewLabel="View"
                    editLabel="Change"
                    deleteLabel="Delete"
                    variant="homeowner"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function StaffCardGrid({
  accounts = [],
  loading = false,
  onEdit,
  onDelete
}) {
  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">Staff Personnel ({accounts.length})</h3>
      </div>

      {accounts.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">No Staff Personnel Found</h4>
          <p className="acc-empty-desc">No staff personnel match your search criteria.</p>
        </div>
      ) : (
        <div className="acc-cards-grid">
          {accounts.map((staff) => {
            const initials = (staff.fullName || staff.username || 'Staff')
              .split(' ')
              .map(w => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase();

            const isInactive = (staff.status || 'active').toLowerCase() === 'inactive';

            return (
              <div key={staff.id} className={`acc-profile-card ${isInactive ? 'acc-card-inactive' : ''}`}>
                <div className="acc-card-top">
                  <div className="acc-avatar staff-role">
                    {staff.profileImage ? (
                      <img src={staff.profileImage} alt={staff.fullName || staff.username} />
                    ) : (
                      initials
                    )}
                  </div>
                  <div className="acc-card-identity">
                    <div className="acc-name-row" style={{ justifyContent: 'space-between' }}>
                      <h4 className="acc-card-name" title={staff.fullName || staff.username}>
                        {staff.fullName || staff.username}
                      </h4>
                      <span className={`acc-status-pill ${isInactive ? 'inactive' : 'active'}`}>
                        {isInactive ? 'Inactive' : 'Active'}
                      </span>
                    </div>
                    <p className="acc-card-sub">
                      @{staff.username}
                    </p>
                  </div>
                </div>

                <div className="acc-card-details">
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Position:</span>
                    <span className="acc-lot-tag" style={{ background: '#f1f5f9', color: '#0B2239' }}>
                      {staff.position || 'Staff Personnel'}
                    </span>
                  </div>
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Role Privilege:</span>
                    <span className="acc-detail-val" style={{ textTransform: 'capitalize' }}>
                      {staff.role || 'staff'}
                    </span>
                  </div>
                  {staff.phone && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Phone:</span>
                      <span className="acc-detail-val">{staff.phone}</span>
                    </div>
                  )}
                  {staff.email && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Email:</span>
                      <span className="acc-detail-val" style={{ fontSize: '11.5px' }}>{staff.email}</span>
                    </div>
                  )}
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Created At:</span>
                    <span className="acc-detail-val" style={{ fontSize: '11px', color: '#64748b' }}>
                      {formatFullTimestamp(staff.createdAt || staff.created_at)}
                    </span>
                  </div>
                </div>

                <div className="acc-card-footer">
                  <Button
                    onEdit={onEdit}
                    onDelete={onDelete}
                    item={staff}
                    showEdit={!!onEdit}
                    showDelete={!!onDelete}
                    editLabel="Change"
                    deleteLabel="Delete"
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export function SignedAccountsCardGrid({
  accounts = [],
  loading = false,
  onApprove,
  onReject,
  onView,
  onCardClick,
  selectedId = null,
  showActions = true
}) {
  const [statusFilter, setStatusFilter] = useState('all'); // 'all' | 'pending' | 'approved' | 'rejected'

  const statusCounts = useMemo(() => {
    const counts = { all: accounts.length, pending: 0, approved: 0, rejected: 0 };
    accounts.forEach((acc) => {
      const s = (acc.status || 'pending').toLowerCase();
      if (s === 'approved') counts.approved += 1;
      else if (s === 'rejected') counts.rejected += 1;
      else counts.pending += 1;
    });
    return counts;
  }, [accounts]);

  const filteredByStatus = useMemo(() => {
    if (statusFilter === 'all') return accounts;
    return accounts.filter((acc) => (acc.status || 'pending').toLowerCase() === statusFilter);
  }, [accounts, statusFilter]);

  const getStatusBadge = (status) => {
    const s = (status || 'pending').toLowerCase();
    switch (s) {
      case 'approved':
        return { label: 'Approved', bg: '#ecfdf5', text: '#059669', border: '#a7f3d0' };
      case 'rejected':
        return { label: 'Rejected', bg: '#fef2f2', text: '#dc2626', border: '#fecaca' };
      case 'pending':
      default:
        return { label: 'Pending', bg: '#fffbeb', text: '#d97706', border: '#fde68a' };
    }
  };

  const formatAppliedDate = (dateStr) => {
    if (!dateStr) return null;
    try {
      return new Date(dateStr).toLocaleDateString('en-PH', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
      });
    } catch {
      return null;
    }
  };

  return (
    <section className="vt-table-section">
      <div
        className="vt-section-header"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px',
          width: '100%',
          marginBottom: '16px'
        }}
      >
        <h3 className="vt-section-title">Registrations &amp; Approvals ({filteredByStatus.length})</h3>

        {/* #8 Status Filter Pills inside SignedAccountsCardGrid */}
        <div className="acc-status-filter-pills">
          <button
            type="button"
            className={`acc-filter-pill-btn ${statusFilter === 'all' ? 'active' : ''}`}
            onClick={() => setStatusFilter('all')}
          >
            All <span className="acc-filter-pill-count">{statusCounts.all}</span>
          </button>
          <button
            type="button"
            className={`acc-filter-pill-btn ${statusFilter === 'pending' ? 'active' : ''}`}
            onClick={() => setStatusFilter('pending')}
          >
            Pending <span className="acc-filter-pill-count">{statusCounts.pending}</span>
          </button>
          <button
            type="button"
            className={`acc-filter-pill-btn ${statusFilter === 'approved' ? 'active' : ''}`}
            onClick={() => setStatusFilter('approved')}
          >
            Approved <span className="acc-filter-pill-count">{statusCounts.approved}</span>
          </button>
          <button
            type="button"
            className={`acc-filter-pill-btn ${statusFilter === 'rejected' ? 'active' : ''}`}
            onClick={() => setStatusFilter('rejected')}
          >
            Rejected <span className="acc-filter-pill-count">{statusCounts.rejected}</span>
          </button>
        </div>
      </div>

      {filteredByStatus.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">No Registrations Found</h4>
          <p className="acc-empty-desc">There are no homeowner registrations matching your search or status filter.</p>
        </div>
      ) : (
        <div className="acc-cards-grid">
          {filteredByStatus.map((acc) => {
            const initials = (acc.fullName || 'User')
              .split(' ')
              .map(w => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase();

            const lotDisplay = acc.block && (acc.lotNumber || acc.lot_number)
              ? `Blk ${acc.block}, Lot ${acc.lotNumber || acc.lot_number}`
              : acc.block
              ? `Blk ${acc.block}`
              : (acc.lotNumber || acc.lot_number)
              ? `Lot ${acc.lotNumber || acc.lot_number}`
              : 'Pending Address';

            const statusStyle = getStatusBadge(acc.status);
            const isSelected = selectedId === acc.id;
            const appliedDateStr = formatAppliedDate(acc.createdAt || acc.created_at);
            const ownershipLabel = acc.propertyOwnershipType || 'Homeowner';
            const ownershipStyle = getOwnershipBadgeStyle(ownershipLabel);

            return (
              <div
                key={acc.id}
                className={`acc-profile-card ${isSelected ? 'acc-card-selected' : ''}`}
                onClick={() => onCardClick && onCardClick(acc)}
                style={{ cursor: onCardClick ? 'pointer' : 'default' }}
              >
                <div className="acc-card-top">
                  <div
                    className="acc-avatar"
                    style={{
                      background: acc.status === 'approved'
                        ? 'linear-gradient(135deg, #059669 0%, #047857 100%)'
                        : acc.status === 'rejected'
                        ? 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)'
                        : 'linear-gradient(135deg, #0B2239 0%, #1e3a5f 100%)'
                    }}
                  >
                    {initials}
                  </div>
                  <div className="acc-card-identity">
                    <div className="acc-name-row" style={{ justifyContent: 'space-between' }}>
                      <h4 className="acc-card-name" title={acc.fullName}>
                        {acc.fullName || 'Unnamed Applicant'}
                      </h4>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          padding: '2px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: 700,
                          background: statusStyle.bg,
                          color: statusStyle.text,
                          border: `1px solid ${statusStyle.border}`,
                          whiteSpace: 'nowrap'
                        }}
                      >
                        {statusStyle.label}
                      </span>
                    </div>
                    <p className="acc-card-sub">
                      Registration #{acc.id}
                    </p>
                  </div>
                </div>

                {/* #7 Rejection Reason Callout Box */}
                {(acc.status || '').toLowerCase() === 'rejected' && acc.rejectionReason && (
                  <div className="acc-rejection-callout">
                    <strong>Rejection Reason:</strong> {acc.rejectionReason}
                  </div>
                )}

                <div className="acc-card-details">
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Property Unit:</span>
                    <span className="acc-lot-tag">{lotDisplay}</span>
                  </div>
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Residency:</span>
                    <span
                      className="acc-ownership-pill"
                      style={{
                        background: ownershipStyle.bg,
                        color: ownershipStyle.color,
                        border: ownershipStyle.border
                      }}
                    >
                      {ownershipLabel}
                    </span>
                  </div>
                  {appliedDateStr && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Applied On:</span>
                      <span className="acc-detail-val">{appliedDateStr}</span>
                    </div>
                  )}
                  {acc.proofDocument && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Proof Attached:</span>
                      <span className="acc-detail-val" style={{ color: '#059669', fontWeight: 700, fontSize: '11.5px' }}>✓ Document Uploaded</span>
                    </div>
                  )}
                  {acc.email && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Email:</span>
                      <span className="acc-detail-val" style={{ fontSize: '12px', fontWeight: 600 }}>{acc.email}</span>
                    </div>
                  )}
                  {acc.phone && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Phone:</span>
                      <span className="acc-detail-val">{acc.phone}</span>
                    </div>
                  )}
                </div>

                <div className="acc-card-footer" onClick={(e) => e.stopPropagation()}>
                  {showActions ? (
                    <Button
                      item={acc}
                      showView={!!onView}
                      showApprove={acc.status === 'pending'}
                      showReject={acc.status === 'pending'}
                      onApprove={onApprove}
                      onReject={onReject}
                      onView={onView}
                      variant="signed"
                    />
                  ) : (
                    <Button
                      item={acc}
                      showView={true}
                      onView={onView}
                      variant="signed"
                    />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}



