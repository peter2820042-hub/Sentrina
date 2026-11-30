import React from 'react';
import './SearchFilter.css';

function SearchFilter({ searchQuery, onSearchChange, searchPlaceholder = 'Search...', filters = [], onClear, viewToggle }) {
  return (
    <div className="sf-container">
      <div className="sf-filter-row">
        {/* Search Input Box */}
        <div className="sf-filter-item sf-search-item">
          <div className="sf-search-wrapper">
            <svg className="sf-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
            <input
              type="text"
              className="sf-search-input"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
            />
            {searchQuery && (
              <button className="sf-search-clear" onClick={() => onSearchChange('')} type="button" aria-label="Clear search">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="14" height="14">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Filters */}
        {filters.length > 0 && (
          <div className="sf-filters-group">
            {filters.map((filter, index) => {
              const hasMonthPlaceholder = filter.type === 'month' && filter.placeholder;
              const monthFilterClass = hasMonthPlaceholder
                ? ` sf-month-filter ${filter.value ? 'has-value' : 'is-empty'}`
                : '';

              return (
              <div key={index} className={`sf-filter-item${monthFilterClass}`}>
                {filter.type === 'select' && (
                  <select
                    className="sf-select"
                    value={filter.value}
                    onChange={(e) => filter.onChange(e.target.value)}
                    disabled={filter.disabled}
                  >
                    {filter.options.map((option, optIndex) => (
                      <option key={optIndex} value={option.value !== undefined ? option.value : option}>
                        {option.label !== undefined ? option.label : option}
                      </option>
                    ))}
                  </select>
                )}

                {(filter.type === 'date' || filter.type === 'month') && (
                  <input
                    type={filter.type}
                    className="sf-date-input"
                    value={filter.value}
                    onChange={(e) => filter.onChange(e.target.value)}
                    aria-label={filter.label || filter.placeholder || 'Select date'}
                    title={filter.label || 'Select date'}
                  />
                )}
                {hasMonthPlaceholder && !filter.value && (
                  <span className="sf-month-placeholder" aria-hidden="true">
                    {filter.placeholder}
                  </span>
                )}
              </div>
              );
            })}
          </div>
        )}

        {/* Clear Button */}
        {onClear && (
          <div className="sf-filter-item sf-clear-item">
            <button className="sf-clear-btn" onClick={onClear} type="button" title="Clear all filters">
              Clear
            </button>
          </div>
        )}

        {viewToggle && (
          <div className="sf-view-toggle">
            {viewToggle}
          </div>
        )}

      </div>
    </div>
  );
}

export default SearchFilter;
