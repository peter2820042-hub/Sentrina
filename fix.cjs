const fs = require('fs');
let content = fs.readFileSync('server/routes/payments.js', 'utf8');
content = content.replace(
  /const itemId = parseInt\(normalizedItemReference\.replace\(\/\\^\[BV\]-\/, ''\)\);/g,
  `const normalizedItemRef = itemReference.replace(/\\s+/g, '');\n      const itemId = parseInt(normalizedItemRef.replace(/^[BV]-/, ''));\n      const itemType = normalizedItemRef.startsWith('V-') ? 'violation' : 'bill';`
);
content = content.replace(
  /const itemType = 'bill';\r?\n      \r?\n      await pool\.query\('DELETE FROM payment_items WHERE/g,
  `\n      await pool.query('DELETE FROM payment_items WHERE`
);
content = content.replace(
  /if \(item\.type === 'bill' && item\.billId\) \{/g,
  `if ((item.type === 'bill' || item.type === 'violation') && item.billId) {`
);
fs.writeFileSync('server/routes/payments.js', content);

let auth = fs.readFileSync('server/routes/auth.js', 'utf8');
auth = auth.replace(
  /const tableName = role === 'staff' \? 'staffs' : 'guards';/g,
  `const tableName = role === 'admin' ? 'admins' : role === 'staff' ? 'staffs' : 'guards';`
);
fs.writeFileSync('server/routes/auth.js', auth);

let audit = fs.readFileSync('server/routes/audit.js', 'utf8');
audit = audit.replace(
  /WHERE user_name LIKE \\\$1 OR user_role = 'homeowner'/g,
  `WHERE user_name LIKE $1 AND user_role = 'homeowner'`
);
fs.writeFileSync('server/routes/audit.js', audit);

console.log('Done.');
