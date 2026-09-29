const fs = require('fs');

let file = 'src/guard/pages/VisitorLog.jsx';
if (fs.existsSync(file)) {
    let jsx = fs.readFileSync(file, 'utf8');

    // Remove the old table HTML completely
    // We will find from <div className="vt-table-wrapper"> up to </table>\n          </div>
    const oldTableRegex = /<div className="vt-table-wrapper">\s*<table className="vt-table">[\s\S]*?<\/table>\s*<\/div>/;
    
    // Add import if not present
    if (!jsx.includes('VisitorLogTable')) {
        jsx = jsx.replace(/(import .*?;)\r?\n/, `$1\nimport VisitorLogTable from '../../components/table/VisitorLogTable';\n`);
    }

    const newComponentCall = `
        <VisitorLogTable 
          visitors={filteredVisitors}
          formatDate={formatDate}
          formatTime={formatTime}
          onTimeIn={handleTimeIn}
          onTimeOut={handleTimeOut}
        />
    `;
    
    jsx = jsx.replace(oldTableRegex, newComponentCall);

    fs.writeFileSync(file, jsx);
    console.log('Cleaned up VisitorLog.jsx to use new VisitorLogTable component');
}
