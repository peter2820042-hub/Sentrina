import React from 'react';
import './ViolationTable.css';
import Button from '../buttons/Button';

function HomeownerVisitorTable({ visitors, formatDate, formatTime, onCancel }) {
  if (!visitors || visitors.length === 0) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Homeowner Visitor</h3>
        </div>
        <div className="vt-table-container">
          <table className="vt-table">
            <tbody>
              <tr>
                <td colSpan="8" className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">No expected visitors found</p>
                    </div>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Homeowner Visitor</h3>
      </div>
      <div className="vt-table-container">
      <table className="vt-table">
        <thead>
          <tr>
            <th>Visitor Name</th>
            <th>Phone Number</th>
            <th>Expected Date</th>
            <th>Vehicle / Plate</th>
            <th>Purpose</th>
            <th>Entry Status</th>
            <th>Time In / Out</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          {visitors.map((v) => (
            <tr key={v.id}>
              <td>
                <strong>{v.visitor_name}</strong>
              </td>
              <td>{v.visitor_phone || '-'}</td>
              <td>{formatDate(v.expected_date)}</td>
              <td>
                {v.plate_number ? (
                  <span className="vt-type-badge" style={{background:"#f1f5f9", color:"#475569"}}>{v.plate_number}</span>
                ) : (
                  <span style={{color:"#94a3b8"}}>Walk-in</span>
                )}
              </td>
              <td>{v.purpose || '-'}</td>
              <td>
                <span className={`vt-status-badge ${
                  v.status === 'entered' ? 'vt-status-paid' :
                  v.status === 'denied' || v.status === 'cancelled' ? 'vt-status-rejected' :
                  'vt-status-pending'
                }`}>
                  {v.status || 'Pending'}
                </span>
              </td>
              <td style={{fontSize:'12px', color:'#64748b'}}>
                <div>{v.time_in ? `In: ${formatTime(v.time_in)}` : '-'}</div>
                <div>{v.time_out ? `Out: ${formatTime(v.time_out)}` : ''}</div>
              </td>
              <td className="vt-actions-cell">
                {(v.status === 'expected' || v.status === 'pending') && onCancel && (
                  <button type="button" className="vt-action-btn" title="Cancel Visitor" onClick={() => onCancel(v.id)}>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <line x1="18" y1="6" x2="6" y2="18" />
                      <line x1="6" y1="6" x2="18" y2="18" />
                    </svg>
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
    </section>
  );
}

export default HomeownerVisitorTable;
