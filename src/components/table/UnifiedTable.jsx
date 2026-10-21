import React, { useState } from 'react';
import './Table.css';
import Button from '../buttons/Button';

/**
 * UnifiedTable - Isang modular at re-usable table component para sa buong Sentrina System
 * Sumusuporta sa:
 * - Dynamic columns configuration
 * - Empty states na may verified checkmark ✓ (walang emojis)
 * - Error states na may retry
 * - Built-in pagination na may 12 entries per page default
 * - Desktop Table at Mobile Cards stack
 * - Action buttons integration
 */
export default function UnifiedTable({
  columns = [],
  data = [],
  loading = false,
  error = null,
  title = '',
  showHeader = true,
  headerRight = null,
  emptyTitle = 'No Records Found',
  emptyMessage = 'There are no records matching your criteria.',
  rowsPerPageDefault = 12,
  onRowClick = null,
  showPagination = false,
  className = ''
}) {
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(rowsPerPageDefault);

  const total = data ? data.length : 0;
  const totalPages = Math.ceil(total / rowsPerPage) || 1;
  const startEntry = total === 0 ? 0 : (currentPage - 1) * rowsPerPage + 1;
  const endEntry = Math.min(currentPage * rowsPerPage, total);

  const paginatedData = showPagination
    ? data.slice((currentPage - 1) * rowsPerPage, currentPage * rowsPerPage)
    : data;

  const getPageNumbers = (curr, tot) => {
    if (tot <= 7) return Array.from({ length: tot }, (_, i) => i + 1);
    if (curr <= 4) return [1, 2, 3, 4, 5, '...', tot];
    if (curr >= tot - 3) return [1, '...', tot - 4, tot - 3, tot - 2, tot - 1, tot];
    return [1, '...', curr - 1, curr, curr + 1, '...', tot];
  };

  if (error) {
    return (
      <section className={`vt-table-section ${className}`}>
        {showHeader && title && (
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

  return (
    <section className={`vt-table-section ${className}`}>
      {showHeader && (title || headerRight) && (
        <div className="vt-section-header">
          {title && <h3 className="vt-section-title">{title}</h3>}
          {headerRight && <div className="vt-section-actions">{headerRight}</div>}
        </div>
      )}

      {/* Desktop Table View */}
      <div className="vt-table-container vt-desktop-only">
        <table className="vt-table">
          <thead>
            <tr>
              {columns.map((col, idx) => (
                <th key={idx} style={{ width: col.width || 'auto', textAlign: col.align || 'left' }}>
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginatedData.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="vt-empty-row">
                  <div className="vt-empty-state-in-table">
                    <div className="vt-empty-check-icon">✓</div>
                    <div className="vt-empty-text">
                      <p className="vt-empty-title">{emptyTitle}</p>
                      <p className="vt-empty-message">{emptyMessage}</p>
                    </div>
                  </div>
                </td>
              </tr>
            ) : (
              paginatedData.map((row, rowIdx) => (
                <tr
                  key={row.id || rowIdx}
                  onClick={() => onRowClick && onRowClick(row)}
                  style={{ cursor: onRowClick ? 'pointer' : 'default' }}
                >
                  {columns.map((col, colIdx) => (
                    <td key={colIdx} style={{ textAlign: col.align || 'left' }}>
                      {col.render ? col.render(row, rowIdx) : (row[col.key] ?? '-')}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Mobile Stackable Cards View */}
      <div className="vt-mobile-cards">
        {paginatedData.length === 0 ? (
          <div className="vt-mobile-card">
            <div className="vt-empty-state-in-table">
              <div className="vt-empty-check-icon">✓</div>
              <div className="vt-empty-text">
                <p className="vt-empty-title">{emptyTitle}</p>
                <p className="vt-empty-message">{emptyMessage}</p>
              </div>
            </div>
          </div>
        ) : (
          paginatedData.map((row, rowIdx) => (
            <div key={row.id || rowIdx} className="vt-mobile-card">
              {columns.map((col, colIdx) => (
                <div key={colIdx} className="vt-mobile-card-row">
                  <span className="vt-mobile-label">{col.header}:</span>
                  <span className="vt-mobile-value">
                    {col.render ? col.render(row, rowIdx) : (row[col.key] ?? '-')}
                  </span>
                </div>
              ))}
            </div>
          ))
        )}
      </div>

      {/* Integrated Standard Pagination */}
      {showPagination && totalPages > 1 && (
        <div className="vt-pagination">
          <div className="vt-pagination-info">
            Showing {startEntry} to {endEntry} of {total} entries
          </div>
          <div className="vt-pagination-controls">
            <select
              className="vt-pagination-select"
              value={rowsPerPage}
              onChange={(e) => {
                setRowsPerPage(Number(e.target.value));
                setCurrentPage(1);
              }}
            >
              <option value={12}>12 / page</option>
              <option value={24}>24 / page</option>
              <option value={48}>48 / page</option>
            </select>

            <button
              className="vt-pagination-btn"
              onClick={() => setCurrentPage(prev => Math.max(1, prev - 1))}
              disabled={currentPage === 1}
            >
              Previous
            </button>

            <div className="vt-pagination-pages">
              {getPageNumbers(currentPage, totalPages).map((p, idx) =>
                p === '...' ? (
                  <span key={`ell-${idx}`} className="vt-pagination-ellipsis">...</span>
                ) : (
                  <button
                    key={p}
                    className={`vt-pagination-page ${currentPage === p ? 'vt-pagination-page-active' : ''}`}
                    onClick={() => setCurrentPage(p)}
                  >
                    {p}
                  </button>
                )
              )}
            </div>

            <button
              className="vt-pagination-btn"
              onClick={() => setCurrentPage(prev => Math.min(totalPages, prev + 1))}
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

