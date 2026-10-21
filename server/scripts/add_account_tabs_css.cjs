const fs = require('fs');

let vcss = fs.readFileSync('src/homeowner/pages/Violations.css', 'utf8');
if (!vcss.includes('.account-tabs-unified')) {
  const cssToAdd = `
/* Account Tabs Unified (Same Design from Accounts Page) */
.account-tabs-row {
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.account-tabs-unified {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  background: #f1f5f9;
  padding: 5px;
  border-radius: 12px;
  border: 1px solid #e2e8f0;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.04);
  flex-wrap: nowrap;
  white-space: nowrap;
}

.account-tab-btn {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 8px 16px;
  border: 1px solid #e2e8f0;
  background: #ffffff;
  color: #64748b;
  font-size: 13.5px;
  font-weight: 600;
  border-radius: 9px;
  cursor: pointer;
  transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
  white-space: nowrap;
  flex-shrink: 0;
  user-select: none;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.04);
}

.account-tab-btn:hover {
  color: #0f172a;
  background: #f8fafc;
  border-color: #cbd5e1;
}

.account-tab-btn.active {
  background: #0B2239;
  color: #ffffff;
  border-color: #0B2239;
  box-shadow: 0 2px 8px rgba(11, 34, 57, 0.25);
}

.account-tab-icon {
  width: 16px;
  height: 16px;
  stroke: currentColor;
  stroke-width: 2;
  flex-shrink: 0;
  transition: stroke 0.2s;
}

.account-tab-btn.active .account-tab-icon {
  stroke: #ffffff;
}

.account-tab-label {
  font-weight: 600;
  letter-spacing: -0.1px;
}

.account-tab-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0 6px;
  height: 20px;
  min-width: 20px;
  font-size: 11.5px;
  font-weight: 700;
  border-radius: 10px;
  background: #e2e8f0;
  color: #475569;
  line-height: 1;
  transition: all 0.2s;
}

.account-tab-btn:hover .account-tab-count {
  background: #cbd5e1;
  color: #1e293b;
}

.account-tab-btn.active .account-tab-count {
  background: rgba(255, 255, 255, 0.2);
  color: #ffffff;
  border: 1px solid rgba(255, 255, 255, 0.25);
}

.account-tab-count.alert {
  background: #fee2e2 !important;
  color: #dc2626 !important;
  border: 1px solid #fecaca !important;
}

.account-tab-btn.active .account-tab-count.alert {
  background: #fee2e2 !important;
  color: #dc2626 !important;
  border: 1px solid #fecaca !important;
}
`;
  fs.writeFileSync('src/homeowner/pages/Violations.css', vcss + cssToAdd, 'utf8');
  console.log('SUCCESS: Tab styles appended to Violations.css!');
} else {
  console.log('Already in Violations.css');
}

