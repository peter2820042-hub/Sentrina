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
  showHeader = true
}) {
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
                      <p className="vt-empty-title">No staff accounts found</p>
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
                      editLabel="Edit"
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
