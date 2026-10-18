import React from 'react';
import './Table.css';
import Button from '../buttons/Button';

function StaffTable({
  accounts = [],
  loading = false,
  onEdit,
  onDelete,
  getRoleBadgeClass,
  showEmailColumn = true,
  showPositionColumn = true,
  showHeader = true,
  error
}) {
  if (error) {
    return (
      <section className="vt-table-section">
        {showHeader && (
          <div className="vt-section-header">
            <h3 className="vt-section-title">Staff</h3>
          </div>
        )}
        <div className="vt-table-container">
          <div className="vt-error-state">
            <p>{error}</p>
            <button className="vt-retry-btn" onClick={() => window.location.reload()}>Retry</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="vt-table-section">
      {showHeader && (
        <div className="vt-section-header">
          <h3 className="vt-section-title">Staff</h3>
        </div>
      )}
      <div className="vt-table-container">
      <table className="vt-table">
            {!loading && accounts.length > 0 && (
            <thead>
              <tr>
                <th>Username</th>
                <th>Role</th>
                {showPositionColumn && <th>Position</th>}
                {showEmailColumn && <th>Email</th>}
                <th>Actions</th>
              </tr>
            </thead>
            )}
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={(showPositionColumn ? 1 : 0) + (showEmailColumn ? 1 : 0) + 3} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading accounts...</span>
                  </div>
                </td>
              </tr>
              ) : accounts.length === 0 ? (
                <tr>
                  <td colSpan={(showPositionColumn ? 1 : 0) + (showEmailColumn ? 1 : 0) + 3} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No Staff Accounts Found</p>
                      <p className="vt-empty-message">There are no staff accounts matching your filters.</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
               accounts.map((account) => (
                 <tr key={account.id}>
                    <td>{account.username || '-'}</td>
                   <td>
                     <span className={`vt-status-badge ${getRoleBadgeClass ? getRoleBadgeClass(account.role) : ''}`}>
                       {account.role}
                     </span>
                   </td>
                   {showPositionColumn && <td>{account.position || '-'}</td>}
                   {showEmailColumn && <td>{account.email || '-'}</td>}
                   <td>
                    <Button
                      onEdit={onEdit}
                      onDelete={onDelete}
                      item={account}
                      editLabel="Change"
                      deleteLabel="Delete"
                      showEdit={!!onEdit}
                      showDelete={!!onDelete}
                      variant="staff"
                    />
                  </td>
                </tr>
              ))
            )}
           </tbody>
         </table>
       </div>
    </section>
  );
}

export default StaffTable;
