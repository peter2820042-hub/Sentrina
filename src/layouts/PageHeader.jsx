import React from 'react';
import './PageHeader.css';
 
function PageHeader({ icon, title, subtitle, actions, infoNotice }) {
  // If actions exist, keep the container with actions in their exact same right-aligned position.
  // If no actions and no infoNotice, render nothing since title and subtitle are now located in the Main Header.
  if (!actions && !infoNotice) {
    return null;
  }

  return (
    <>
      {actions && (
        <div className="ph-container ph-actions-only">
          <div className="ph-left" />
          <div className="ph-actions">{actions}</div>
        </div>
      )}
      {infoNotice && (
        <div className="ph-info-banner">
          <div className="banner-text">
            <strong>{infoNotice.label}:</strong> {infoNotice.text}
          </div>
        </div>
      )}
    </>
  );
}

export default PageHeader;
