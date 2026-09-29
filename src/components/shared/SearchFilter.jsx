import React from 'react';
import './SearchFilter.css'; // Make sure this is imported if not already, or relies on App.css

function SearchFilter({ searchQuery, onSearchChange, searchPlaceholder = 'Search...', filters = [], onClear }) {
  return (
    <div className="sf-container">
      <div className="sf-filter-row">
        
        {/* Search Input Box */}
        <div className="sf-filter-item sf-search-item">
          <label className="sf-filter-label">Search</label>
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
              <button className="sf-search-clear" onClick={() => onSearchChange('')} type="button">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Filters */}
        <div className="sf-filters-group">
          {filters.map((filter, index) => (
            <div key={index} className="sf-filter-item">
              {filter.label && <label className="sf-filter-label">{filter.label}</label>}
              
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

              {filter.type === 'date' && (
                <input
                  type="date"
                  className="sf-date-input"
                  value={filter.value}
                  onChange={(e) => filter.onChange(e.target.value)}
                />
              )}
            </div>
          ))}

          {/* Clear Button */}
          {onClear && (
            <div className="sf-filter-item sf-clear-item">
              <button className="sf-clear-btn" onClick={onClear} type="button" title="Clear all filters">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
                Clear
              </button>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}

export default SearchFilter;
