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
const getActionTextColor = (action) => {
  const a = (action || '').toLowerCase();
  if (a.includes('login') || a.includes('sign in') || a.includes('create') || a.includes('add') || a.includes('approve') || a.includes('verify') || a.includes('pay') || a.includes('resolve')) {
    return '#059669';
  }
  if (a.includes('logout') || a.includes('sign out') || a.includes('delete') || a.includes('remove') || a.includes('reject') || a.includes('fail') || a.includes('cancel')) {
    return '#dc2626';
  }
  if (a.includes('update') || a.includes('edit') || a.includes('modify') || a.includes('change') || a.includes('notice')) {
    return '#2563eb';
  }
  if (a.includes('view') || a.includes('export') || a.includes('audit')) {
    return '#d97706';
  }
  return '#475569';
};

const getModuleTextColor = (module) => {
  const m = (module || '').toLowerCase();
  if (m.includes('bill')) return '#16a34a';
  if (m.includes('pay')) return '#0284c7';
  if (m.includes('violation')) return '#e11d48';
  if (m.includes('account') || m.includes('resident') || m.includes('user')) return '#9333ea';
  if (m.includes('emergency')) return '#ea580c';
  if (m.includes('report') || m.includes('audit')) return '#d97706';
  return '#2563eb';
};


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
  if (!pages.includes(totalPages)) pages.push(totalPages);
  return pages;
};

const getActionBadgeStyle = (action) => {
  const a = (action || '').toLowerCase();
  
  // Explicit Login -> Green
  if (a.includes('login') || a.includes('sign in')) {
    return { bg: '#d1fae5', color: '#065f46', border: '1px solid rgba(16, 185, 129, 0.25)' }; // Green
  }

  // Explicit Logout -> Red
  if (a.includes('logout') || a.includes('sign out')) {
    return { bg: '#fee2e2', color: '#991b1b', border: '1px solid rgba(239, 68, 68, 0.25)' }; // Red
  }

  // Creations, Approvals, Payments -> Green
  if (a.includes('create') || a.includes('add') || a.includes('approve') || a.includes('verify') || a.includes('pay') || a.includes('resolve')) {
    return { bg: '#d1fae5', color: '#065f46', border: '1px solid rgba(16, 185, 129, 0.25)' }; // Green
  }

  // Updates & Modifications -> Blue
  if (a.includes('update') || a.includes('edit') || a.includes('modify') || a.includes('change') || a.includes('notice')) {
    return { bg: '#dbeafe', color: '#1e40af', border: '1px solid rgba(59, 130, 246, 0.25)' }; // Blue
  }

  // Deletions & Rejections -> Red
  if (a.includes('delete') || a.includes('remove') || a.includes('reject') || a.includes('fail') || a.includes('cancel')) {
    return { bg: '#fee2e2', color: '#991b1b', border: '1px solid rgba(239, 68, 68, 0.25)' }; // Red
  }

  // View & Export -> Amber
  if (a.includes('view') || a.includes('export') || a.includes('audit')) {
    return { bg: '#fef3c7', color: '#92400e', border: '1px solid rgba(245, 158, 11, 0.25)' }; // Amber
  }

  return { bg: '#f1f5f9', color: '#475569', border: '1px solid #e2e8f0' };
};

const getModuleBadgeStyle = (module) => {
  const m = (module || '').toLowerCase();
  if (m.includes('bill')) return { bg: '#dcfce7', color: '#166534', border: '1px solid rgba(22, 101, 52, 0.2)' }; // Green
  if (m.includes('pay')) return { bg: '#e0f2fe', color: '#0369a1', border: '1px solid rgba(3, 105, 161, 0.2)' }; // Sky
  if (m.includes('violation')) return { bg: '#fee2e2', color: '#991b1b', border: '1px solid rgba(239, 68, 68, 0.25)' }; // Red
  if (m.includes('account') || m.includes('resident') || m.includes('user')) return { bg: '#f3e8ff', color: '#7e22ce', border: '1px solid rgba(147, 51, 234, 0.25)' }; // Purple
  if (m.includes('emergency')) return { bg: '#ffedd5', color: '#c2410c', border: '1px solid rgba(234, 88, 12, 0.25)' }; // Orange
  if (m.includes('report') || m.includes('audit')) return { bg: '#fef3c7', color: '#92400e', border: '1px solid rgba(245, 158, 11, 0.25)' }; // Amber
  return { bg: '#eff6ff', color: '#1e40af', border: '1px solid rgba(59, 130, 246, 0.2)' }; // Primary Blue
};

function AuditLogTable({
  logs,
  loading,
  onView,
  title = 'Audit Logs',
  showHeader = true,
  headerRight = null,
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
      <div className="vt-section-header" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
        <h3 className="vt-section-title">{title}</h3>
        {headerRight && <div className="vt-section-right">{headerRight}</div>}
      </div>
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table">
            <colgroup>
              <col style={{ width: '18%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '10%' }} />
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
                        <div className="vt-timestamp-content">
                          <span className="vt-date">{timestamp.date}</span>
                          <span className="vt-time">{timestamp.time}</span>
                        </div>
                      </td>
                      <td>
                        <strong>{log.user || 'System'}</strong>
                        {log.userRole && (
                          <span style={{ display: 'block', fontSize: '11px', color: '#64748b', fontWeight: 500, marginTop: '2px' }}>
                            {log.userRole}
                          </span>
                        )}
                      </td>
                      <td className="vt-action-cell">
                        <span style={{ color: getActionTextColor(log.action), fontWeight: 700, fontSize: '13px', textTransform: 'capitalize' }}>
                          {log.action}
                        </span>
                      </td>
                      <td className="vt-module-cell">
                        <span style={{ color: getModuleTextColor(log.module), fontWeight: 700, fontSize: '13px', textTransform: 'capitalize' }}>
                          {log.module}
                        </span>
                      </td>
                      <td className="vt-status-cell">
                        <span className={`vt-status-badge vt-status-${(log.status || 'default').toLowerCase()} ${(log.status || 'default').toLowerCase()}`}>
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

        {/* Mobile Stackable Cards View */}
        <div className="vt-mobile-cards">
          {loading ? (
            <div className="vt-mobile-card">
              <div className="vt-loading-state">
                <div className="vt-spinner"></div>
                <span>Loading audit logs...</span>
              </div>
            </div>
          ) : totalItems === 0 ? (
            <div className="vt-mobile-card">
              <div className="vt-empty-state-in-table">
                <div className="vt-empty-check-icon">✓</div>
                <div className="vt-empty-text">
                  <p className="vt-empty-title">No Audit Logs Found</p>
                  <p className="vt-empty-message">There are no audit logs matching your filters.</p>
                </div>
              </div>
            </div>
          ) : (
            paginatedLogs.map((log) => {
              const timestamp = formatTimestamp(log.timestamp);
              const actColor = getActionTextColor(log.action);
              const modColor = getModuleTextColor(log.module);
              return (
                <div key={`mob-al-${log.id}`} className="vt-mobile-card">
                  <div className="vt-card-header">
                    <span className="vt-card-date">{timestamp.date} {timestamp.time}</span>
                    <span className={`vt-status-badge vt-status-${(log.status || 'default').toLowerCase()} ${(log.status || 'default').toLowerCase()}`}>
                      {log.status || 'default'}
                    </span>
                  </div>

                  <div className="vt-card-title-wrap">
                    <strong className="vt-card-title">{log.user || 'System'}</strong>
                    {log.userRole && (
                      <span style={{ fontSize: '11.5px', color: '#64748b', fontWeight: 500 }}>
                        {log.userRole}
                      </span>
                    )}
                  </div>

                  <div className="vt-card-grid">
                    <div className="vt-card-item">
                      <span className="vt-card-label">Action</span>
                      <span className="vt-card-val">
                        <span style={{ color: actColor, fontWeight: 700, fontSize: '13px', textTransform: 'capitalize' }}>{log.action}</span>
                      </span>
                    </div>
                    <div className="vt-card-item">
                      <span className="vt-card-label">Module</span>
                      <span className="vt-card-val">
                        <span style={{ color: modColor, fontWeight: 700, fontSize: '13px', textTransform: 'capitalize' }}>{log.module}</span>
                      </span>
                    </div>
                  </div>

                  <div className="vt-card-actions">
                    <Button
                      onView={onView}
                      item={log}
                      showView={!!onView}
                      viewLabel="View"
                      variant="audit"
                    />
                  </div>
                </div>
              );
            })
          )}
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
