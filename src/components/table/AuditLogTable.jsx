import React, { useState, useMemo } from 'react';
import './Table.css';
import Button from '../buttons/Button';

const formatTimestamp = (timestamp) => {
  if (!timestamp) return { date: 'N/A', time: '' };
  try {
    const date = timestamp.includes(' ')
      ? new Date(timestamp.replace(' ', 'T'))
      : new Date(timestamp);
    const datePart = date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
    const timePart = date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit'
    });
    return { date: datePart, time: timePart };
  } catch {
    return { date: timestamp, time: '' };
  }
};

const ROWS_PER_PAGE_OPTIONS = [5, 10, 25, 50];

const getPageNumbers = (currentPage, totalPages) => {
  const pages = [];
  const showEllipsis = totalPages > 7;
  if (!showEllipsis) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
    return pages;
  }
  pages.push(1);
  if (currentPage > 3) pages.push('...');
  for (let i = Math.max(2, currentPage - 1); i <= Math.min(totalPages - 1, currentPage + 1); i++) {
    if (!pages.includes(i)) pages.push(i);
  }
  if (currentPage < totalPages - 2) pages.push('...');
  if (!pages.includes(totalPages)) pages.push(totalPages);
  return pages;
};

function AuditLogTable({
  logs,
  loading,
  onView,
  title = 'Audit Logs',
  showHeader = true,
  currentPage = 1,
  totalPages = 1,
  rowsPerPage = 10,
  totalItems = 0,
  onPageChange,
  onRowsPerPageChange,
  error
}) {
  if (error) {
    return (
      <section className="vt-table-section">
        {showHeader && (
          <div className="vt-section-header">
            <h3 className="vt-section-title">{title}</h3>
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

  const paginatedLogs = logs;

  const handleRowsPerPageChange = (e) => {
    if (onRowsPerPageChange) {
      onRowsPerPageChange(parseInt(e.target.value, 10));
    }
  };

  const goToPage = (page) => {
    if (onPageChange) onPageChange(page);
  };

  const startEntry = totalItems === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, totalItems);

  return (
    <section className="vt-table-section">
      <div className="vt-section-header">
        <h3 className="vt-section-title">{title}</h3>
      </div>
      <div className="vt-table-container">
        <table className="vt-table">
            <colgroup>
              <col style={{ width: '15%' }} />
              <col style={{ width: '20%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '20%' }} />
            </colgroup>
            {!loading && totalItems > 0 && (
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Module</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            )}
            <tbody>
              {loading ? (
                <tr>
                  <td colSpan={6} className="vt-loading-cell">
                    <div className="vt-loading-state">
                      <div className="vt-spinner"></div>
                      <span>Loading audit logs...</span>
                    </div>
                  </td>
                </tr>
              ) : totalItems === 0 ? (
                <tr>
                  <td colSpan={6} className="vt-empty-row">
                    <div className="vt-empty-state-in-table">
                      <div className="vt-empty-check-icon">✓</div>
                      <div className="vt-empty-text">
                        <p className="vt-empty-title">No Audit Logs Found</p>
                        <p className="vt-empty-message">There are no audit logs matching your filters.</p>
                      </div>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => {
                  const timestamp = formatTimestamp(log.timestamp);

                  return (
                    <tr key={log.id}>
                      <td className="vt-timestamp-cell">
                        <span className="vt-date">{timestamp.date}</span>
                        <span className="vt-time">{timestamp.time}</span>
                      </td>
                      <td className="vt-user-cell">
                        <div className="vt-user-info">
                          <div className="vt-user-avatar">
                            {log.profileImage ? (
                              <img src={log.profileImage} alt={log.user} className="vt-avatar-img" />
                            ) : (
                              log.user?.split(' ')[0]?.charAt(0) || '?'
                            )}
                          </div>
                          <div className="vt-user-details">
                            <span className="vt-user-name">{log.user?.split(' ')[0] || log.user}</span>
                            <span className="vt-user-role">{log.userRole || 'N/A'}</span>
                          </div>
                        </div>
                      </td>
                      <td className="vt-action-cell">
                        {log.action}
                      </td>
                      <td className="vt-module-cell">
                        {log.module}
                      </td>
                      <td className="vt-status-cell">
                        <span className={`vt-status-badge status-${(log.status || 'default').toLowerCase()}`}>
                          {log.status || 'default'}
                        </span>
                      </td>
                      <td className="vt-actions-cell">
                        <Button
                          onView={onView}
                          item={log}
                          showView={!!onView}
                          viewLabel="View"
                          variant="audit"
                        />
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {!loading && totalPages > 1 && (
          <div className="vt-pagination">
            <div className="vt-pagination-info">
              Showing {startEntry} to {endEntry} of {totalItems} entries
            </div>

            <div className="vt-pagination-controls">
              <select
                className="vt-pagination-select"
                value={rowsPerPage}
                onChange={handleRowsPerPageChange}
              >
                {ROWS_PER_PAGE_OPTIONS.map((option) => (
                  <option key={option} value={option}>
                    {option} / page
                  </option>
                ))}
              </select>

              <button
                className="vt-pagination-btn"
                onClick={() => goToPage(currentPage - 1)}
                disabled={currentPage === 1}
              >
                Previous
              </button>

              <div className="vt-pagination-pages">
                {getPageNumbers(currentPage, totalPages).map((page, idx) =>
                  page === '...' ? (
                    <span key={`ellipsis-${idx}`} className="vt-pagination-ellipsis">...</span>
                  ) : (
                    <button
                      key={page}
                      className={`vt-pagination-page ${currentPage === page ? 'vt-pagination-page-active' : ''}`}
                      onClick={() => goToPage(page)}
                    >
                      {page}
                    </button>
                  )
                )}
              </div>

              <button
                className="vt-pagination-btn"
                onClick={() => goToPage(currentPage + 1)}
                disabled={currentPage === totalPages}
              >
                Next
              </button>
            </div>
          </div>
        )}
      </section>
    );
  }

export default AuditLogTable;
