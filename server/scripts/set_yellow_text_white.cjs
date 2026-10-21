const fs = require('fs');

let s = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

const targetOld = `color: '#0f172a',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            textAlign: 'center',
                            height: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxSizing: 'border-box'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#ca8a04'; e.currentTarget.style.color = '#ffffff'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = '#eab308'; e.currentTarget.style.color = '#0f172a'; }}`;

const targetNew = `color: '#ffffff',
                            cursor: 'pointer',
                            transition: 'all 0.15s ease',
                            textAlign: 'center',
                            height: '36px',
                            display: 'inline-flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            boxSizing: 'border-box'
                          }}
                          onMouseEnter={(e) => { e.currentTarget.style.background = '#ca8a04'; e.currentTarget.style.color = '#ffffff'; }}
                          onMouseLeave={(e) => { e.currentTarget.style.background = '#eab308'; e.currentTarget.style.color = '#ffffff'; }}`;

if (s.includes(targetOld)) {
  s = s.replace(targetOld, targetNew);
  fs.writeFileSync('src/homeowner/pages/Violations.jsx', s, 'utf8');
  console.log('SUCCESS: Yellow button text set to white in Violations.jsx!');
} else {
  console.log('targetOld not found in Violations.jsx');
}

// Also update OperationsCards.css
let css = fs.readFileSync('src/components/cards/OperationsCards.css', 'utf8');
const oldCss = `/* SOLID YELLOW: Edit / Credentials */
.bv-card-footer .table-action-edit-btn {
  background: #eab308 !important;
  border: 1px solid #ca8a04 !important;
  color: #0f172a !important;
}
.bv-card-footer .table-action-edit-btn:hover {
  background: #ca8a04 !important;
  color: #ffffff !important;
  border-color: #a16207 !important;
}`;

const newCss = `/* SOLID YELLOW: Edit / Credentials */
.bv-card-footer .table-action-edit-btn {
  background: #eab308 !important;
  border: 1px solid #ca8a04 !important;
  color: #ffffff !important;
}
.bv-card-footer .table-action-edit-btn:hover {
  background: #ca8a04 !important;
  color: #ffffff !important;
  border-color: #a16207 !important;
}`;

if (css.includes(oldCss)) {
  css = css.replace(oldCss, newCss);
  fs.writeFileSync('src/components/cards/OperationsCards.css', css, 'utf8');
  console.log('SUCCESS: Yellow button text set to white in OperationsCards.css!');
} else {
  console.log('oldCss not found in OperationsCards.css');
}
