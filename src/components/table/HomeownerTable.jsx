import { formatFullTimestamp } from '../../utils/dateUtils';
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
      <div className="vt-table-container vt-desktop-only">
      <table className="vt-table">
          <colgroup>
            <col style={{ width: '28%' }} />
            <col style={{ width: '20%' }} />
            <col style={{ width: '18%' }} />
            {showContactColumns && <><col style={{ width: '18%' }} /><col style={{ width: '18%' }} /></>}
            <col style={{ width: '16%' }} />
          </colgroup>
          {!loading && items.length > 0 && (
          <thead>
            <tr>
              <th>Full Name</th>
              <th>Block / Lot</th>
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
                <td colSpan={showContactColumns ? 6 : 4} className="vt-empty-row">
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
                <td colSpan={showContactColumns ? 6 : 4} className="vt-empty-row">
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
                  <td>{resident.propertyOwnershipType || '-'}</td>
                  <td style={{ fontSize: "11.5px", color: "#475569" }}>{formatFullTimestamp(resident.createdAt || resident.created_at || resident.dateRegistered)}</td>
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

      {/* Mobile Stackable Cards View */}
      <div className="vt-mobile-cards">
        {loading ? (
          <div className="vt-mobile-card">
            <div className="vt-loading-state">
              <div className="vt-spinner"></div>
              <span>Loading homeowners...</span>
            </div>
          </div>
        ) : !initialLoadDone || items.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">{!initialLoadDone ? 'No Homeowners Registered' : 'No Homeowners Found'}</p>
                <p className="vt-empty-message">{!initialLoadDone ? 'There are no homeowners registered in the system yet.' : 'There are no homeowners matching your filters.'}</p>
              </div>
            </div>
          </div>
        ) : (
          items.map((resident) => (
            <div key={`mob-ho-${resident.id}`} className="vt-mobile-card">
              <div className="vt-card-header">
                <strong className="vt-card-title">{resident.fullName || '-'}</strong>
                <span className="vt-status-badge vt-status-paid">{resident.propertyOwnershipType || 'Owner'}</span>
              </div>

              <div className="vt-card-grid">
                <div className="vt-card-item">
                  <span className="vt-card-label">Block / Lot</span>
                  <span className="vt-card-val">
                    {resident.block && resident.lotNumber
                      ? `Blk ${resident.block}, Lot ${resident.lotNumber}`
                      : resident.block
                      ? `Blk ${resident.block}`
                      : resident.lotNumber
                      ? `Lot ${resident.lotNumber}`
                      : '-'}
                  </span>
                </div>
                {showContactColumns && (
                  <>
                    <div className="vt-card-item">
                      <span className="vt-card-label">Phone</span>
                      <span className="vt-card-val">{resident.phone || '-'}</span>
                    </div>
                    <div className="vt-card-item" style={{ gridColumn: 'span 2' }}>
                      <span className="vt-card-label">Email</span>
                      <span className="vt-card-val">{resident.email || '-'}</span>
                    </div>
                  </>
                )}
              </div>

              <div className="vt-card-actions">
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
          ))
        )}
      </div>
    </section>
  );
}

export default HomeownerTable;
