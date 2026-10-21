const fs = require('fs');

let css = fs.readFileSync('src/components/cards/OperationsCards.css', 'utf8');

const targetIdx = css.indexOf('/* Balanced, side-by-side card action buttons');
if (targetIdx !== -1) {
  css = css.substring(0, targetIdx);
}

const solidColorsCSS = `
/* Balanced, side-by-side card action buttons with Solid Blue, Solid Red, Solid Yellow */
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
  font-weight: 700 !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
  text-align: center !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  box-sizing: border-box !important;
}

/* SOLID BLUE: Details / View / Review */
.bv-card-footer .table-action-view-btn,
.bv-card-footer .table-action-review-btn {
  background: #2563eb !important;
  border: 1px solid #1d4ed8 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-view-btn:hover,
.bv-card-footer .table-action-review-btn:hover {
  background: #1d4ed8 !important;
  border-color: #1e40af !important;
}

/* SOLID RED: Delete / Archive / Reject */
.bv-card-footer .table-action-delete-btn,
.bv-card-footer .table-action-reject-btn {
  background: #dc2626 !important;
  border: 1px solid #b91c1c !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-delete-btn:hover,
.bv-card-footer .table-action-reject-btn:hover {
  background: #b91c1c !important;
  border-color: #991b1b !important;
}

/* SOLID YELLOW: Edit / Credentials */
.bv-card-footer .table-action-edit-btn {
  background: #eab308 !important;
  border: 1px solid #ca8a04 !important;
  color: #0f172a !important;
}
.bv-card-footer .table-action-edit-btn:hover {
  background: #ca8a04 !important;
  color: #ffffff !important;
  border-color: #a16207 !important;
}

/* SOLID GREEN / BLUE: Restore */
.bv-card-footer .table-action-restore-btn {
  background: #10b981 !important;
  border: 1px solid #059669 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-restore-btn:hover {
  background: #059669 !important;
}
`;

css += solidColorsCSS;
fs.writeFileSync('src/components/cards/OperationsCards.css', css, 'utf8');
console.log('SUCCESS: OperationsCards.css updated with Solid Blue, Solid Red, and Solid Yellow!');

