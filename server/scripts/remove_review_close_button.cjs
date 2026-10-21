const fs = require('fs');

let s = fs.readFileSync('src/components/modals/UnifiedReviewModal.jsx', 'utf8');

const target = `        {/* Universal Top Close Button */}
        <button className="vvm-close" onClick={onClose} type="button" aria-label="Close">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
            <line x1="18" y1="6" x2="6" y2="18"></line>
            <line x1="6" y1="6" x2="18" y2="18"></line>
          </svg>
        </button>`;

if (s.includes(target)) {
  s = s.replace(target, '');
  fs.writeFileSync('src/components/modals/UnifiedReviewModal.jsx', s, 'utf8');
  console.log('SUCCESS: Universal close (X) button removed from UnifiedReviewModal.jsx!');
} else {
  console.log('Target close button not found, searching vvm-close:');
  const idx = s.indexOf('vvm-close');
  console.log(s.substring(idx - 100, idx + 200));
}

