const fs = require('fs');

let s = fs.readFileSync('server/routes/violations.js', 'utf8');

const target = 'if (!lot_number || !blockVal) {';
const replacement = `// Strict Self-Reporting Restriction: Homeowners cannot report their own unit
  if (authUser && String(authUser.block) === String(blockVal) && String(authUser.lotNumber) === String(lot_number)) {
    return res.status(400).json({ error: 'Self-reporting restriction: You cannot file a violation report against your own unit (Block ' + blockVal + ', Lot ' + lot_number + ').' });
  }

  if (!lot_number || !blockVal) {`;

if (s.includes(target) && !s.includes('Self-reporting restriction')) {
  s = s.replace(target, replacement);
  fs.writeFileSync('server/routes/violations.js', s, 'utf8');
  console.log('SUCCESS: Self-reporting restriction added to /report in violations.js!');
} else {
  console.log('Already updated or target not found');
}

