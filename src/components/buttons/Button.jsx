import React from 'react';
import './Button.css';

function Button({ type,
  onClick,
  children,
  icon = null,
  variant = 'primary',
  className = '',
  loading = false,
  disabled = false,
  size = 'md',
  count,
  alert = false,
  active = false,
  onView,
  onEdit,
  onDelete,
  onApprove,
  onReject,
  onRestore,
  onAcknowledge,
  onResolve,
  onReview,
  item,
  viewLabel = 'View',
  editLabel = 'Edit',
  deleteLabel = 'Remove',
  approveLabel = 'Approve',
  rejectLabel = 'Reject',
  restoreLabel = 'Restore',
  acknowledgeLabel = 'Acknowledge',
  resolveLabel = 'Resolve',
  reviewLabel = 'Review',
  showView = false,
  showEdit = false,
  showDelete = false,
  showApprove = false,
  showReject = false,
  showRestore = false,
  showAcknowledge = false,
  showResolve = false,
  showReview = false,
}) {
  const isActionMode = showView || showEdit || showDelete || showApprove || showReject || showRestore || showAcknowledge || showResolve || showReview;

  if (isActionMode) {
    return (
      <div className={`table-actions-container ${className}`}>
        {showReview && onReview && (
          <button
            type="button"
            className="table-action-btn table-action-review-btn"
            onClick={() => onReview(item)}
          >
            {reviewLabel}
          </button>
        )}
        {showView && onView && (
          <button className="table-action-btn table-action-view-btn" onClick={() => onView(item)}>
            {viewLabel}
          </button>
        )}
        {showEdit && onEdit && (
          <button className="table-action-btn table-action-edit-btn" onClick={() => onEdit(item)}>
            {editLabel}
          </button>
        )}
        {showRestore && onRestore && (
          <button
            type="button"
            className="table-action-btn table-action-restore-btn"
            onClick={(e) => {
              e.stopPropagation();
              onRestore(item);
            }}
          >
            {restoreLabel}
          </button>
        )}
        {showDelete && onDelete && (
          <button className="table-action-btn table-action-delete-btn" onClick={() => onDelete(item)}>
            {deleteLabel}
          </button>
        )}
        {showApprove && onApprove && (
          <button className="table-action-btn table-action-approve-btn" onClick={() => onApprove(item)}>
            {approveLabel}
          </button>
        )}
        {showReject && onReject && (
          <button className="table-action-btn table-action-reject-btn" onClick={() => onReject(item)}>
            {rejectLabel}
          </button>
        )}
        {showAcknowledge && onAcknowledge && (
          <button
            type="button"
            className="table-action-btn table-action-acknowledge-btn"
            onClick={() => onAcknowledge(item)}
          >
            {acknowledgeLabel}
          </button>
        )}
        {showResolve && onResolve && (
          <button
            type="button"
            className="table-action-btn table-action-resolve-btn"
            onClick={() => onResolve(item)}
          >
            {resolveLabel}
          </button>
        )}
      </div>
    );
  }

  const icons = {
    plus: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 5v14M5 12h14" />
      </svg>
    ),
    home: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        <polyline points="9 22 9 12 15 12 15 22" />
      </svg>
    ),
    user: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="12" cy="7" r="4" />
      </svg>
    ),
    users: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
    edit: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
      </svg>
    ),
    key: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5 6 10.5 7 11.5C19 14.5 20 10 20 9c0-3.87-3.13-7-8-7z" />
        <circle cx="12" cy="9" r="2.5" />
      </svg>
    ),
    download: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
        <polyline points="7 10 12 15 17 10" />
        <line x1="12" y1="15" x2="12" y2="3" />
      </svg>
    ),
    'file-text': (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
        <polyline points="14 2 14 8 20 8" />
        <line x1="16" y1="13" x2="8" y2="13" />
        <line x1="16" y1="17" x2="8" y2="17" />
      </svg>
    ),
    eye: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z" />
        <circle cx="12" cy="12" r="3" />
      </svg>
    ),
    trash: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="3 6 5 6 21 6" />
        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
      </svg>
    ),
    check: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    ),
    x: (
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <line x1="18" y1="6" x2="6" y2="18" />
        <line x1="6" y1="6" x2="18" y2="18" />
      </svg>
    )
  };

  const isExport = variant === 'csv' || variant === 'pdf';
  const resolvedVariant = active ? 'primary' : variant;
  const baseClass = isExport ? `exp-btn exp-btn-${variant}` : `btn-${resolvedVariant}`;
  const sizeClass = size === 'sm' ? 'btn-sm' : '';
  const activeClass = active ? 'active' : '';
  const btnClass = `${baseClass} ${activeClass} ${className} ${sizeClass}`.trim().replace(/\s+/g, ' ');

  return (
    <button
      type={type || "button"}
      className={btnClass}
      onClick={onClick}
      disabled={disabled || loading}
    >
      {loading ? (
        <svg className="exp-spinner" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <path d="M21 12a9 9 0 11-6.219-8.56" />
        </svg>
      ) : (
        icon ? icons[icon] : null
      )}
      <span>{children}</span>
      {count !== undefined && count !== null && (
        <span className={`btn-tab-count ${alert ? 'alert' : ''}`}>
          {count}
        </span>
      )}
    </button>
  );
}

/**
 * ViewModeToggle - Reusable component for Cards / Table / Archive buttons
 */
export function ViewModeToggle({
  viewMode,
  onViewModeChange,
  showArchive = false,
  isArchive = false,
  onToggleArchive,
  rightActions = null,
  className = '',
  style = {},
}) {
  return (
    <div
      className={`acc-view-toggle-bar ${className}`.trim()}
      style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '10px', ...style }}
    >
      {onViewModeChange && (
        <div className="acc-view-mode-tabs" role="tablist" aria-label="Display mode">
          <button
            type="button"
            className={`acc-view-mode-tab ${viewMode === 'grid' ? 'active' : ''}`}
            role="tab"
            aria-selected={viewMode === 'grid'}
            onClick={() => onViewModeChange('grid')}
          >
            Cards
          </button>
          <button
            type="button"
            className={`acc-view-mode-tab ${viewMode === 'table' ? 'active' : ''}`}
            role="tab"
            aria-selected={viewMode === 'table'}
            onClick={() => onViewModeChange('table')}
          >
            Table
          </button>
        </div>
      )}
      {rightActions && (
        <div className="acc-view-mode-btns" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {rightActions}
        </div>
      )}
      {showArchive && onToggleArchive && (
        <Button
          size="sm"
          active={isArchive}
          variant={isArchive ? 'primary' : 'secondary'}
          onClick={onToggleArchive}
        >
          {isArchive ? 'Back' : 'Archive'}
        </Button>
      )}
    </div>
  );
}

export default Button;
