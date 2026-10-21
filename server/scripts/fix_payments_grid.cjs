const fs = require('fs');

let s = fs.readFileSync('src/components/cards/OperationsCards.jsx', 'utf8');

const target = `  loading = false,
  formatCurrency,
  formatDate,
  onView
}) {`;

const replacement = `export function PaymentsCardGrid({
  payments = [],
  loading = false,
  formatCurrency,
  formatDate,
  onView
}) {`;

if (s.includes(target)) {
  s = s.replace(target, replacement);
  fs.writeFileSync('src/components/cards/OperationsCards.jsx', s, 'utf8');
  console.log('SUCCESS: PaymentsCardGrid signature restored!');
} else {
  console.log('Target not found');
}

