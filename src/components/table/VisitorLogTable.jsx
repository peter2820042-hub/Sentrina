import React from 'react';
import './VisitorLogTable.css';

function VisitorLogTable({ visitors, formatDate, formatTime, onTimeIn, onTimeOut }) {
  if (!visitors || visitors.length === 0) {
    return (
      <div className="vt-table-wrapper">
        <table className="vt-table">
          <tbody>
            <tr>
              <td colSpan={9} className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">No visitors found</p>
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
    <div className="vt-table-wrapper">
      <table className="vt-table">
        <thead>
          <tr>
            <th>Visitor Name</th>
            <th>Destination (Lot / Block)</th>
            <th>Host Resident</th>
            <th>Plate Number</th>
            <th>Purpose</th>
            <th>Date / Time In</th>
            <th>Time Out</th>
            <th>Status</th>
            <th>Gate Action</th>
          </tr>
        </thead>
        <tbody>
          {visitors.map((v) => (
            <tr key={v.id}>
              <td>
                <strong>{v.visitor_name}</strong>
                {v.visitor_phone && <div className="sub-phone" style={{fontSize:'12px',color:'#64748b'}}>{v.visitor_phone}</div>}
              </td>
              <td>
                <span className="vt-type-badge">Lot {v.lot_number}</span>
              </td>
              <td>{v.resident_name || 'Resident'}</td>
              <td>
                {v.plate_number ? (
                  <span className="vt-type-badge" style={{background:"#f1f5f9", color:"#475569"}}>{v.plate_number}</span>
                ) : (
                  <span className="text-muted" style={{color:'#94a3b8'}}>None</span>
                )}
              </td>
              <td>{v.purpose || 'Visit'}</td>
              <td>
                <div>{formatDate(v.expected_date)}</div>
                {v.time_in && <div className="time-highlight" style={{color:'#16a34a',fontSize:'12px',fontWeight:'600'}}>In: {formatTime(v.time_in)}</div>}
              </td>
              <td>{v.time_out ? formatTime(v.time_out) : '-'}</td>
              <td>
                <span className={`vt-status-badge vt-status-${v.status === 'arrived' ? 'paid' : v.status === 'expected' ? 'pending' : 'rejected'}`}>
                  {v.status === 'expected'
                    ? 'Expected'
                    : v.status === 'arrived'
                    ? 'Inside'
                    : 'Departed'}
                </span>
              </td>
              <td>
                {v.status === 'expected' && (
                  <button
                    className="vt-action-btn"
                    style={{padding:'4px 8px', borderRadius:'6px', background:'#eff6ff', color:'#1d4ed8', border:'none', cursor:'pointer', fontWeight:'600'}}
                    onClick={() => onTimeIn(v.id, v.visitor_name)}
                  >
                    ✓ Approve Entry
                  </button>
                )}
                {v.status === 'arrived' && (
                  <button
                    className="vt-action-btn"
                    style={{padding:'4px 8px', borderRadius:'6px', background:'#fef2f2', color:'#dc2626', border:'none', cursor:'pointer', fontWeight:'600'}}
                    onClick={() => onTimeOut(v.id, v.visitor_name)}
                  >
                    ➜ Time Out
                  </button>
                )}
                {v.status === 'departed' && (
                  <span style={{color:'#94a3b8', fontSize:'13px'}}>Cleared</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default VisitorLogTable;
