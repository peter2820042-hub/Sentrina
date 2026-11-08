import React from 'react';
import './DataEmptyState.css';

function DataEmptyState({
  loading = false,
  loadingLabel = 'Loading...',
  title = 'No Records Found',
  message = 'There are no records matching your filters.'
}) {
  return (
    <div className="data-empty-state" role="status" aria-live="polite">
      {loading ? (
        <div className="data-empty-state__spinner" aria-hidden="true" />
      ) : (
        <div className="data-empty-state__check" aria-hidden="true">✓</div>
      )}
      <h4 className="data-empty-state__title">
        {loading ? loadingLabel : title}
      </h4>
      {!loading && message && <p className="data-empty-state__message">{message}</p>}
    </div>
  );
}

export default DataEmptyState;
