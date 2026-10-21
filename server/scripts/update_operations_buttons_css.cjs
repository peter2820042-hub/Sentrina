const fs = require('fs');

let css = fs.readFileSync('src/components/cards/OperationsCards.css', 'utf8');

const additionalStyles = `
/* Balanced and aligned white card buttons for Operations (Bills & Violations) */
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
  background: #ffffff !important;
  border: 1px solid #cbd5e1 !important;
  border-radius: 8px !important;
  font-size: 13px !important;
  font-weight: 600 !important;
  color: #0B2239 !important;
  cursor: pointer !important;
  transition: all 0.15s ease !important;
  text-align: center !important;
  display: inline-flex !important;
  align-items: center !important;
  justify-content: center !important;
  box-sizing: border-box !important;
}

.bv-card-footer .table-action-btn:hover {
  background: #f8fafc !important;
  border-color: #0B2239 !important;
  color: #0B2239 !important;
}

/* Optional delete / archive subtle hover */
.bv-card-footer .table-action-delete-btn:hover {
  border-color: #ef4444 !important;
  color: #dc2626 !important;
  background: #fef2f2 !important;
}

/* Optional restore subtle hover */
.bv-card-footer .table-action-restore-btn:hover {
  border-color: #10b981 !important;
  color: #059669 !important;
  background: #ecfdf5 !important;
}
`;

if (!css.includes('Balanced and aligned white card buttons for Operations')) {
  css += additionalStyles;
  fs.writeFileSync('src/components/cards/OperationsCards.css', css, 'utf8');
  console.log('SUCCESS: OperationsCards.css updated with white aligned button styling!');
} else {
  console.log('Already updated');
}
