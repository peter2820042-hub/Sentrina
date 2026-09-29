import React from 'react';
import './HomeownerVisitorTable.css';

function HomeownerVisitorTable({ visitors, formatDate, formatTime, onCancel }) {
  if (!visitors || visitors.length === 0) {
    return (
      <div className="vt-table-card">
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
    );
  }

  return (
    <div className="vt-table-card">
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
                  <span className="text-muted" style={{color:'#94a3b8'}}>None</span>
                )}
              </td>
              <td>{v.purpose || 'General Visit'}</td>
              <td>
                <span className={`vt-status-badge vt-status-${v.status === 'arrived' ? 'paid' : v.status === 'expected' ? 'pending' : 'rejected'}`}>
                  {v.status === 'expected' ? 'Expected' : v.status === 'arrived' ? 'On Premise' : 'Departed'}
                </span>
              </td>
              <td className="time-logs">
                {v.time_in ? <div style={{color:'#16a34a',fontSize:'12px',fontWeight:'600'}}>In: {formatTime(v.time_in)}</div> : null}
                {v.time_out ? <div style={{color:'#94a3b8',fontSize:'12px'}}>Out: {formatTime(v.time_out)}</div> : null}
                {!v.time_in && !v.time_out ? '-' : null}
              </td>
              <td>
                {v.status === 'expected' && (
                  <button
                    className="vt-action-btn"
                    style={{padding:'4px 10px', borderRadius:'6px', background:'#fef2f2', color:'#dc2626', border:'none', cursor:'pointer', fontWeight:'600'}}
                    onClick={() => onCancel(v.id)}
                  >
                    Cancel
                  </button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default HomeownerVisitorTable;
