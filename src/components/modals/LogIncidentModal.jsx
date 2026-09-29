import React, { useState } from 'react';
import './LogIncidentModal.css';

const INCIDENT_TYPES = ['theft', 'vandalism', 'disturbance', 'accident', 'other'];

function LogIncidentModal({ show, onClose, onSuccess, homeowners = [], uniqueBlocks = [], reporterName }) {
  const [selectedBlock, setSelectedBlock] = useState('');
  const [selectedLot, setSelectedLot] = useState('');
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    type: '',
    severity: 'low',
    location: '',
    description: '',
    reportedBy: reporterName || 'Guard',
  });

  if (!show) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/guard/incidents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      if (!res.ok) throw new Error('Failed to log incident');
      
      if (onSuccess) onSuccess();
      onClose();
      
      // reset
      setFormData({
        title: '',
        type: '',
        severity: 'low',
        location: '',
        description: '',
        reportedBy: reporterName || 'Guard',
      });
      setSelectedBlock('');
      setSelectedLot('');
    } catch (err) {
      console.error(err);
      alert(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="li-modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="li-modal">
        <div className="li-modal-header">
          <h3 className="li-modal-title">Log Incident</h3>
        </div>
        <form className="li-modal-form" onSubmit={handleSubmit}>
          <div className="li-form-body">
            <div className="li-form-row">
              <div className="li-form-group" style={{width: '100%'}}>
                <label>Title <span className="required">*</span></label>
                <input type="text" name="title" value={formData.title} onChange={handleChange} placeholder="Brief description" required />
              </div>
            </div>
            
            <div className="li-form-row">
              <div className="li-form-group">
                <label>Type</label>
                <select name="type" value={formData.type} onChange={handleChange}>
                  <option value="">Select type</option>
                  {INCIDENT_TYPES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="li-form-group">
                <label>Severity</label>
                <select name="severity" value={formData.severity} onChange={handleChange}>
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            <div className="li-form-row">
              <div className="li-form-group">
                <label>Block / Lot (Optional)</label>
                <div style={{display: 'flex', gap: '10px'}}>
                  <select value={selectedBlock} onChange={(e) => { setSelectedBlock(e.target.value); setSelectedLot(''); setFormData(prev => ({ ...prev, location: e.target.value ? `Block ${e.target.value}` : '' })); }}>
                    <option value="">Block</option>
                    {uniqueBlocks.map(b => <option key={b} value={b}>{b}</option>)}
                  </select>
                  <select value={selectedLot} onChange={(e) => { setSelectedLot(e.target.value); setFormData(prev => ({ ...prev, location: `Block ${selectedBlock} Lot ${e.target.value}` })); }} disabled={!selectedBlock}>
                    <option value="">Lot</option>
                    {homeowners.filter(h => String(h.block) === String(selectedBlock)).map(h => (
                      <option key={h.id} value={h.lot_number || h.lotNumber}>{h.lot_number || h.lotNumber}</option>
                    ))}
                  </select>
                </div>
              </div>
              <div className="li-form-group">
                <label>Specific Location</label>
                <input type="text" name="location" value={formData.location} onChange={handleChange} placeholder="Location" />
              </div>
            </div>

            <div className="li-form-row">
              <div className="li-form-group" style={{width: '100%'}}>
                <label>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Describe the incident..." rows={4} />
              </div>
            </div>
          </div>

          <div className="li-modal-actions">
            <button type="button" className="li-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="li-submit-btn" disabled={loading}>
              {loading ? (
                <span className="li-spinner-container">
                  <span className="li-spinner"></span>
                  Logging...
                </span>
              ) : (
                'Log Incident'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default LogIncidentModal;
