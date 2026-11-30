import React from 'react';
import './PageControlsSection.css';

function PageControlsSection({ tabs, actions }) {
  if (!tabs && !actions) return null;

  return (
    <div className="page-controls-section">
      {tabs && <div className="page-controls-section-tabs">{tabs}</div>}
      {actions && <div className="page-controls-section-actions">{actions}</div>}
    </div>
  );
}

export default PageControlsSection;
