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
  if (items.length === 0) {
    return (
      <div className="acc-empty-card-container">
        <div className="acc-empty-check">✓</div>
        <h4 className="acc-empty-title">No Homeowners Found</h4>
        <p className="acc-empty-desc">There are no homeowners matching the selected block, lot, or search keywords.</p>
      </div>
    );
  }

  return (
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
                  <span className="acc-verified-badge" title="Verified Homeowner">✓</span>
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
                viewLabel="View Info"
                editLabel="Credentials"
                deleteLabel="Delete"
                variant="homeowner"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export function StaffCardGrid({
  accounts = [],
  loading = false,
  onEdit,
  onDelete
}) {
  if (accounts.length === 0) {
    return (
      <div className="acc-empty-card-container">
        <div className="acc-empty-check">✓</div>
        <h4 className="acc-empty-title">No Staff Personnel Found</h4>
        <p className="acc-empty-desc">No staff personnel match your search criteria.</p>
      </div>
    );
  }

  return (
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
                  <span className="acc-verified-badge" title="Active Staff">✓</span>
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
                editLabel="Edit Account"
                deleteLabel="Delete"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

