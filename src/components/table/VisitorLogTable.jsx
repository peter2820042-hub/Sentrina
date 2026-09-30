import React from 'react';
import './ViolationTable.css';
import Button from '../buttons/Button';

function VisitorLogTable({ visitors, formatDate, formatTime, onTimeIn, onTimeOut }) {
  if (!visitors || visitors.length === 0) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Visitor Log</h3>
        </div>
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
      </section>
    );
  }

  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Visitor Log</h3>
      </div>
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
                <td>
                  {v.host_name}
                </td>
                <td>
                  {v.plate_number ? (
                    <span className="vt-type-badge" style={{background:"#f1f5f9", color:"#475569"}}>{v.plate_number}</span>
                  ) : (
                    <span style={{color:"#94a3b8"}}>Walk-in</span>
                  )}
                </td>
                <td>{v.purpose || '-'}</td>
                <td style={{fontSize:'12px', color:'#334155'}}>
                  {v.expected_date ? (
                     <>
                        <div>{formatDate(v.expected_date)}</div>
                        {v.time_in && <div style={{fontWeight:600}}>{formatTime(v.time_in)}</div>}
                     </>
                  ) : '-'}
                </td>
                <td style={{fontSize:'12px', color:'#334155'}}>
                  {v.time_out ? <span style={{fontWeight:600}}>{formatTime(v.time_out)}</span> : '-'}
                </td>
                <td>
                  <span className={`vt-status-badge ${
                    v.status === 'entered' ? 'vt-status-paid' :
                    v.status === 'departed' ? 'vt-status-pending' :
                    v.status === 'denied' || v.status === 'cancelled' ? 'vt-status-rejected' :
                    'vt-status-unpaid'
                  }`}>
                    {v.status || 'Pending'}
                  </span>
                </td>
                <td className="vt-actions-cell">
                  {v.status === 'expected' && onTimeIn && (
                     <button type="button" className="vt-action-btn" style={{padding:'4px 10px', borderRadius:'6px', background:'#eff6ff', color:'#1d4ed8', border:'none', cursor:'pointer', fontWeight:'600'}} onClick={() => onTimeIn(v.id)}>
                       Time In
                     </button>
                  )}
                  {v.status === 'entered' && onTimeOut && (
                     <button type="button" className="vt-action-btn" style={{padding:'4px 10px', borderRadius:'6px', background:'#f0fdf4', color:'#16a34a', border:'none', cursor:'pointer', fontWeight:'600'}} onClick={() => onTimeOut(v.id)}>
                       Time Out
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

export default VisitorLogTable;
