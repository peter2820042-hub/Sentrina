import React from 'react';
import './Table.css';
import Button from '../buttons/Button';

function HomeownerTable({
  items,
  loading,
  initialLoadDone,
  onView,
  showContactColumns = true,
  showHeader = true
}) {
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
            <col style={{ width: '22%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '10%' }} />
            <col style={{ width: '15%' }} />
            {showContactColumns && <><col style={{ width: '20%' }} /><col style={{ width: '15%' }} /></>}
            <col style={{ width: '18%' }} />
          </colgroup>
          {!loading && items.length > 0 && (
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Block</th>
              <th>Lot</th>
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
                <td colSpan={showContactColumns ? 6 : 4} className="vt-loading-cell">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading homeowners...</span>
                  </div>
                </td>
              </tr>
            ) : !initialLoadDone ? (
              <tr>
                <td colSpan={showContactColumns ? 6 : 4} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No homeowners registered yet</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : items.length === 0 ? (
              <tr>
                <td colSpan={showContactColumns ? 6 : 4} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No homeowners found</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              items.map((resident) => (
                <tr key={resident.id}>
                  <td>{resident.fullName || '-'}</td>
                  <td>{resident.block || '-'}</td>
                  <td>{resident.lotNumber || '-'}</td>
                  <td>{resident.phase || '-'}</td>
                  <td>{resident.propertyOwnershipType || '-'}</td>
                  {showContactColumns && <><td>{resident.email || '-'}</td><td>{resident.phone || '-'}</td></>}
                  <td className="vt-resident-tbl-actions">
                    <Button
                      onView={onView}
                      item={resident}
                      showView={!!onView}
                      viewLabel="View"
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
