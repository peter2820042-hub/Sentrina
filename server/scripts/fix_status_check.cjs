const fs = require('fs');

let code = fs.readFileSync('src/homeowner/pages/Violations.jsx', 'utf8');

const oldCheck = `                const status = (report.status || 'pending').toLowerCase();
                const isApproved = status === 'approved';
                const isRejected = status === 'rejected';
                const isPending = status === 'pending';`;

const newCheck = `                const rawStatus = (report.status || 'pending').toLowerCase();
                const isApproved = rawStatus.includes('verified') || rawStatus.includes('actioned') || rawStatus === 'approved';
                const isRejected = rawStatus.includes('dismissed') || rawStatus.includes('rejected');
                const isPending = !isApproved && !isRejected;
                const displayStatus = isApproved ? 'Verified & Actioned' : isRejected ? 'Dismissed / Rejected' : 'Under Verification';`;

if (code.includes(oldCheck)) {
  code = code.replace(oldCheck, newCheck);
  code = code.replace(
    "{isPending ? 'Under Verification' : isApproved ? 'Verified & Actioned' : 'Dismissed / Rejected'}",
    "{displayStatus}"
  );
  fs.writeFileSync('src/homeowner/pages/Violations.jsx', code, 'utf8');
  console.log('SUCCESS: Status checks updated in Violations.jsx!');
} else {
  console.log('Old check string not found');
}

