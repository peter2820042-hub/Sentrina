import React from 'react';
import './Table.css';
import Button from '../buttons/Button';

function HomeownerTable({
  items,
  loading,
  initialLoadDone,
  error,
  onView,
  onChangeCredentials,
  onDelete,
  showContactColumns = true,
  showHeader = true
}) {
  if (error) {
    return (
      <section className="vt-table-section">
        {showHeader && (
          <div className="vt-section-header">
            <h3 className="vt-section-title">Homeowner</h3>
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
          <h3 className="vt-section-title">Homeowner</h3>
        </div>
      )}
      <div className="vt-table-container">
      <table className="vt-table">
          <colgroup>
            <col style={{ width: '24%' }} />
            <col style={{ width: '16%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '14%' }} />
            {showContactColumns && <><col style={{ width: '18%' }} /><col style={{ width: '18%' }} /></>}
            <col style={{ width: '18%' }} />
          </colgroup>
          {!loading && items.length > 0 && (
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Block / Lot</th>
              <th>Phase</th>
              <th>Ownership Type</th>
              {showContactColumns && <><th>Email</th><th>Phone</th></>}
              <th>Actions</th>
            </tr>
          </thead>
          )}
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={showContactColumns ? 7 : 5} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading homeowners...</span>
                  </div>
                </td>
              </tr>
            ) : !initialLoadDone ? (
              <tr>
                <td colSpan={showContactColumns ? 7 : 5} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No Homeowners Registered</p>
                      <p className="vt-empty-message">There are no homeowners registered in the system yet.</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={showContactColumns ? 7 : 5} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No Homeowners Found</p>
                      <p className="vt-empty-message">There are no homeowners matching your filters.</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((resident) => (
                <tr key={resident.id}>
                  <td>{resident.fullName || '-'}</td>
                  <td>
                    {resident.block && resident.lotNumber
                      ? `Blk ${resident.block}, Lot ${resident.lotNumber}`
                      : resident.block
                      ? `Blk ${resident.block}`
                      : resident.lotNumber
                      ? `Lot ${resident.lotNumber}`
                      : '-'}
                  </td>
                  <td>{resident.phase || '-'}</td>
                  <td>{resident.propertyOwnershipType || '-'}</td>
                  {showContactColumns && <><td>{resident.email || '-'}</td><td>{resident.phone || '-'}</td></>}
                  <td className="vt-resident-tbl-actions">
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

export default HomeownerTable;
