import React from 'react';
import './PageHeader.css';

function PageHeader({ icon, title, subtitle, actions }) {
  return (
    <div className="ph-container">
      <div className="ph-left">
        <div className="ph-icon">{icon}</div>
        <div className="ph-text">
          <h2 className="ph-title">{title}</h2>
          {subtitle && <p className="ph-subtitle">{subtitle}</p>}
        </div>
      </div>
      {actions && <div className="ph-actions">{actions}</div>}
    </div>
  );
}

export default PageHeader;
