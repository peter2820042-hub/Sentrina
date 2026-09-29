import React from 'react';
import './HomeownerHistoryTable.css';

function HomeownerHistoryTable({ type = 'bills', data = [], formatCurrency, formatDate }) {
  const isBills = type === 'bills';
  const emptyTitle = isBills ? 'No bills found' : 'No payments found';
  
  if (!data || data.length === 0) {
    return (
      <div className="vt-table-wrapper">
        <table className="vt-table">
          <tbody>
            <tr>
              <td colSpan="8" className="vt-empty-row">
                <div className="vt-empty-state-in-table">
                  <div className="vt-empty-check-icon">✓</div>
                  <div className="vt-empty-text">
                    <p className="vt-empty-title">{emptyTitle}</p>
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
            <th>Block</th>
            <th>Lot</th>
            <th>Resident Name</th>
            <th>{isBills ? 'Bill Type' : 'Bill Reference'}</th>
            <th>Amount</th>
            <th>Date Issued</th>
            <th>{isBills ? 'Due Date' : 'Payment Date'}</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {data.map(item => {
            const statusClass = item.status?.toLowerCase() === 'paid' ? 'vt-status-paid' : item.status?.toLowerCase() === 'unpaid' ? 'vt-status-unpaid' : 'vt-status-pending';
            return (
              <tr key={item.id}>
                <td>{item.block || '-'}</td>
                <td>{item.lotNumber || '-'}</td>
                <td>{item.residentName || '-'}</td>
                <td>{isBills ? (item.billType || item.description || '-') : (item.billReference || '-')}</td>
                <td style={{fontWeight: 600, color: '#0f172a'}}>{formatCurrency(item.amount)}</td>
                <td>{formatDate(item.created_at || item.dateIssued)}</td>
                <td>{formatDate(isBills ? item.dueDate : (item.paymentDate || item.date))}</td>
                <td>
                  <span className={`vt-status-badge ${statusClass}`}>
                    {item.status}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default HomeownerHistoryTable;
