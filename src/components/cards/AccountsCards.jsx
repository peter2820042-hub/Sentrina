import React from 'react';
import './AccountsCards.css';
import Button from '../buttons/Button';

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
        <h3 className="vt-section-title">Homeowners</h3>
      </div>

      {items.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">No Homeowners Found</h4>
          <p className="acc-empty-desc">There are no homeowners matching the selected block, lot, or search keywords.</p>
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

            return (
              <div key={resident.id} className="acc-profile-card">
                <div className="acc-card-top">
                  <div className="acc-avatar">
                    {initials}
                  </div>
                  <div className="acc-card-identity">
                    <div className="acc-name-row">
                      <h4 className="acc-card-name" title={resident.fullName}>
                        {resident.fullName || 'Unnamed Homeowner'}
                      </h4>
                    </div>
                    <p className="acc-card-sub">
                      @{resident.username || 'homeowner'}
                    </p>
                  </div>
                </div>

                <div className="acc-card-details">
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Property Unit:</span>
                    <span className="acc-lot-tag">{lotDisplay}</span>
                  </div>
                  <div className="acc-detail-item">
                    <span className="acc-detail-label">Ownership:</span>
                    <span className="acc-detail-val">{resident.propertyOwnershipType || 'Resident Owner'}</span>
                  </div>
                  {resident.phone && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Contact:</span>
                      <span className="acc-detail-val">{resident.phone}</span>
                    </div>
                  )}
                </div>

                <div className="acc-card-footer">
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
        <h3 className="vt-section-title">Staff Personnel</h3>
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

            return (
              <div key={staff.id} className="acc-profile-card">
                <div className="acc-card-top">
                  <div className="acc-avatar staff-role">
                    {initials}
                  </div>
                  <div className="acc-card-identity">
                    <div className="acc-name-row">
                      <h4 className="acc-card-name" title={staff.fullName || staff.username}>
                        {staff.fullName || staff.username}
                      </h4>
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
                  {staff.email && (
                    <div className="acc-detail-item">
                      <span className="acc-detail-label">Email:</span>
                      <span className="acc-detail-val" style={{ fontSize: '11.5px' }}>{staff.email}</span>
                    </div>
                  )}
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

  return (
    <section className="vt-table-section">
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginBottom: '16px' }}>
        <h3 className="vt-section-title">Registrations & Approvals</h3>
      </div>

      {accounts.length === 0 ? (
        <div className="acc-empty-card-container">
          <div className="acc-empty-check">✓</div>
          <h4 className="acc-empty-title">No Registrations Found</h4>
          <p className="acc-empty-desc">There are no homeowner registrations matching your search or filters.</p>
        </div>
      ) : (
        <div className="acc-cards-grid">
          {accounts.map((acc) => {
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

            <div className="acc-card-details">
              <div className="acc-detail-item">
                <span className="acc-detail-label">Property Unit:</span>
                <span className="acc-lot-tag">{lotDisplay}</span>
              </div>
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
                  showView={false}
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


