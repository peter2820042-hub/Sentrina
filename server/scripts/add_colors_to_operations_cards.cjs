const fs = require('fs');

let css = fs.readFileSync('src/components/cards/OperationsCards.css', 'utf8');

// Replace the previous grayscale override with vibrant, theme-matched colors
const oldBlockStart = css.indexOf('/* Balanced and aligned white card buttons for Operations');
if (oldBlockStart !== -1) {
  css = css.substring(0, oldBlockStart);
}

const colorStyles = `
/* Balanced, side-by-side card action buttons with modern themed colors */
.bv-card-footer {
  display: flex;
  align-items: center;
  gap: 8px;
  padding-top: 10px;
  margin-top: 10px;
  border-top: 1px solid #f1f5f9;
  width: 100%;
}

.bv-card-footer .table-actions-container {
  display: flex !important;
  width: 100% !important;
  gap: 8px !important;
  margin: 0 !important;
  justify-content: stretch !important;
}

.bv-card-footer .table-action-btn {
  flex: 1 1 0% !important;
  height: 36px !important;
  padding: 8px 12px !important;
  border-radius: 8px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
  text-align: center !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  box-sizing: border-box !important;
}

/* Primary View / Details Button - Vibrant Navy / Royal Blue */
.bv-card-footer .table-action-view-btn {
  background: #0B2239 !important;
  border: 1px solid #0B2239 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-view-btn:hover {
  background: #1e3a5f !important;
  border-color: #1e3a5f !important;
}

/* Review / Verification Button - Indigo */
.bv-card-footer .table-action-review-btn {
  background: #4f46e5 !important;
  border: 1px solid #4f46e5 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-review-btn:hover {
  background: #4338ca !important;
  border-color: #4338ca !important;
}

/* Edit / Credentials Button - Amber */
.bv-card-footer .table-action-edit-btn {
  background: #f59e0b !important;
  border: 1px solid #d97706 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-edit-btn:hover {
  background: #d97706 !important;
}

/* Delete / Archive Button - Crimson Rose */
.bv-card-footer .table-action-delete-btn {
  background: #ef4444 !important;
  border: 1px solid #dc2626 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-delete-btn:hover {
  background: #dc2626 !important;
}

/* Restore Button - Emerald Green */
.bv-card-footer .table-action-restore-btn {
  background: #10b981 !important;
  border: 1px solid #059669 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-restore-btn:hover {
  background: #059669 !important;
}
`;

css += colorStyles;
fs.writeFileSync('src/components/cards/OperationsCards.css', css, 'utf8');
console.log('SUCCESS: OperationsCards.css updated with vibrant themed colors!');
