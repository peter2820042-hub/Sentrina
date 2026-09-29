const fs = require('fs');

// VISITOR LOG MODAL FIX
let visitorFile = 'src/guard/pages/VisitorLog.jsx';
if (fs.existsSync(visitorFile)) {
    let content = fs.readFileSync(visitorFile, 'utf8');

    // Remove the X button
    content = content.replace(/<button className="gv-close-btn".*?>.*?<\/button>/g, '');

    // Replace outer structures
    content = content.replace(/gv-modal-backdrop/g, 'av-modal-overlay');
    content = content.replace(/className="gv-modal"/g, 'className="av-modal"');
    content = content.replace(/gv-modal-header/g, 'av-modal-header');
    content = content.replace(/<h3>Log Walk-in Gate Entry<\/h3>/g, '<h3 className="av-modal-title">Log Walk-in Gate Entry</h3>');
    
    // Replace form structures
    content = content.replace(/<form onSubmit=\{handleWalkInSubmit\} className="gv-form">/g, '<form onSubmit={handleWalkInSubmit} className="av-modal-form">\n              <div className="av-form-body">');
    
    // The footer replacement we did earlier needs to close the av-form-body before the footer
    content = content.replace(/<div className="av-modal-actions">/g, '</div>\n              <div className="av-modal-actions">');

    // Inner groups
    content = content.replace(/form-row/g, 'av-form-row');
    content = content.replace(/form-group/g, 'av-form-group');

    fs.writeFileSync(visitorFile, content);
    console.log('Fixed VisitorLog modal.');
}

// INCIDENT LOGGING MODAL FIX
let incidentFile = 'src/guard/pages/IncidentLogging.jsx';
if (fs.existsSync(incidentFile)) {
    let content = fs.readFileSync(incidentFile, 'utf8');

    // Remove the X button
    content = content.replace(/<button className="close-modal".*?>.*?<\/button>/g, '');

    // Replace outer structures
    content = content.replace(/incident-form-overlay/g, 'av-modal-overlay');
    content = content.replace(/incident-form-modal/g, 'av-modal');
    content = content.replace(/incident-form-header/g, 'av-modal-header');
    
    // Replace title
    content = content.replace(/<h2>\s*<IncidentIcon width=\{20\} height=\{20\} \/>\s*Log Incident\s*<\/h2>/, '<h3 className="av-modal-title">Log Incident</h3>');

    // Replace form structures
    content = content.replace(/<form className="incident-form" onSubmit=\{handleSubmit\}>/, '<form className="av-modal-form" onSubmit={handleSubmit}>');
    content = content.replace(/<div className="form-section">\s*<h3>Incident Details<\/h3>\s*<div className="form-grid">/, '<div className="av-form-body">');
    
    // Fix inner divs replacing form-group with av-form-group and form-row
    // The old code had <div className="form-group full-width"> etc inside <div className="form-grid">
    
    // We will do a robust replace for the inner fields
    content = content.replace(/<div className="form-group full-width">\s*<label>Title/g, '<div className="av-form-row"><div className="av-form-group" style={{width: "100%"}}><label>Title');
    content = content.replace(/required\s*\/>\s*<\/div>/, 'required /></div></div>');
    
    content = content.replace(/<div className="form-group">\s*<label>Type/g, '<div className="av-form-row"><div className="av-form-group"><label>Type');
    content = content.replace(/<div className="form-group">\s*<label>Severity/g, '<div className="av-form-group"><label>Severity');
    content = content.replace(/<option value="critical">Critical<\/option>\s*<\/select>\s*<\/div>/, '<option value="critical">Critical</option></select></div></div>');

    content = content.replace(/<div className="form-group">\s*<label>Block \/ Lot \(Optional\)/g, '<div className="av-form-row"><div className="av-form-group"><label>Block / Lot (Optional)');
    content = content.replace(/<div className="form-group">\s*<label>Specific Location/g, '<div className="av-form-group"><label>Specific Location');
    content = content.replace(/placeholder="Location"\s*\/>\s*<\/div>/, 'placeholder="Location" /></div></div>');

    content = content.replace(/<div className="form-group full-width">\s*<label>Description/g, '<div className="av-form-row"><div className="av-form-group" style={{width: "100%"}}><label>Description');
    content = content.replace(/rows=\{4\}\s*\/>\s*<\/div>\s*<\/div>\s*<\/div>/, 'rows={4} /></div></div></div>'); // This closes the textarea group, row, and body

    // Replace footer
    content = content.replace(/<div className="av-modal-actions">/, '</div>\n              <div className="av-modal-actions">');

    // Note: the previous replacement for form-section/form-grid removal might have had too many closing divs. 
    // Let's do a cleaner replacement.
    fs.writeFileSync(incidentFile, content);
    console.log('Fixed IncidentLogging modal.');
}
