import React from 'react';
import './Table.css';

function HomeownerHistoryTable({ data = [], loading = false, activeTab = 'bills', formatCurrency, formatDate }) {
  const isBills = activeTab === 'bills';
  const emptyTitle = isBills ? 'No bills found' : 'No payments found';
  
  if (loading) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Homeowner History</h3>
        </div>
        <div className="vt-table-container">
          <table className="vt-table">
            <tbody>
              <tr>
                <td colSpan="8" className="vt-empty-row">
                  <div className="vt-loading-state">
                    <div className="vt-spinner"></div>
                    <span>Loading history...</span>
                  </div>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    );
  }

  if (!data || data.length === 0) {
    return (
      <section className="vt-table-section">
        <div className="vt-section-header">
          <h3 className="vt-section-title">Homeowner History</h3>
        </div>
        <div className="vt-table-container">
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
      </section>
    );
  }

  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">Homeowner History</h3>
      </div>
      <div className="vt-table-container">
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
                <td className="vt-amount">{formatCurrency(item.amount)}</td>
                <td>{formatDate(item.created_at || item.dateIssued)}</td>
                <td>{formatDate(isBills ? item.dueDate : (item.paymentDate || item.date))}</td>
                <td>
                  <span className={`vt-status-badge ${statusClass}`}>
                    {item.status ? item.status.charAt(0).toUpperCase() + item.status.slice(1).toLowerCase() : '-'}
                  </span>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
    </section>
  );
}

export default HomeownerHistoryTable;
