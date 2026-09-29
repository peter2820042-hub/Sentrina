import React, { useState } from 'react';
import './LogWalkInModal.css';

function LogWalkInModal({ show, onClose, onSuccess, homeowners = [], uniqueBlocks = [] }) {
  const [selectedBlock, setSelectedBlock] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [residentName, setResidentName] = useState('');
  const [visitorName, setVisitorName] = useState('');
  const [visitorPhone, setVisitorPhone] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [purpose, setPurpose] = useState('');
  const [loading, setLoading] = useState(false);

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch('/api/visitors/walk-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          visitor_name: visitorName,
          visitor_phone: visitorPhone,
          plate_number: plateNumber,
          purpose: purpose,
          lot_number: lotNumber,
          resident_name: residentName
        })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        throw new Error(errorData.error || 'Failed to log walk-in entry');
      }

      if (onSuccess) onSuccess();
      onClose();
      
      // reset form
      setSelectedBlock('');
      setLotNumber('');
      setResidentName('');
      setVisitorName('');
      setVisitorPhone('');
      setPlateNumber('');
      setPurpose('');
      
    } catch (error) {
      console.error(error);
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lwi-modal-overlay" onClick={onClose}>
      <div className="lwi-modal" onClick={(e) => e.stopPropagation()}>
        <div className="lwi-modal-header">
          <h3 className="lwi-modal-title">Log Walk-in Gate Entry</h3>
        </div>
        
        <form onSubmit={handleSubmit} className="lwi-modal-form">
          <div className="lwi-form-body">
            <div className="lwi-form-row">
              <div className="lwi-form-group">
                <label>Block <span className="required">*</span></label>
                <select value={selectedBlock} onChange={(e) => { setSelectedBlock(e.target.value); setLotNumber(''); setResidentName(''); }} required>
                  <option value="">Select Block</option>
                  {uniqueBlocks.map(block => (
                    <option key={block} value={block}>Block {block}</option>
                  ))}
                </select>
              </div>
              <div className="lwi-form-group">
                <label>Lot Number <span className="required">*</span></label>
                <select value={lotNumber} onChange={(e) => {
                    const lot = e.target.value;
                    setLotNumber(lot);
                    const resident = homeowners.find(h => String(h.block) === String(selectedBlock) && String(h.lot_number || h.lotNumber) === String(lot));
                    if (resident) {
                      const name = resident.first_name ? `${resident.first_name} ${resident.last_name}` : (resident.full_name || resident.username);
                      setResidentName(name);
                    }
                  }} required disabled={!selectedBlock}>
                  <option value="">Select Lot</option>
                  {homeowners.filter(h => String(h.block) === String(selectedBlock)).map(h => (
                    <option key={h.id} value={h.lot_number || h.lotNumber}>Lot {h.lot_number || h.lotNumber}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="lwi-form-row">
              <div className="lwi-form-group" style={{width: '100%'}}>
                <label>Host Resident Name</label>
                <input type="text" value={residentName} onChange={(e) => setResidentName(e.target.value)} disabled />
              </div>
            </div>

            <div className="lwi-form-row">
              <div className="lwi-form-group">
                <label>Visitor Full Name <span className="required">*</span></label>
                <input type="text" placeholder="Visitor Name" value={visitorName} onChange={(e) => setVisitorName(e.target.value)} required />
              </div>
              <div className="lwi-form-group">
                <label>Visitor Contact</label>
                <input type="text" placeholder="09xx xxx xxxx" value={visitorPhone} onChange={(e) => setVisitorPhone(e.target.value)} />
              </div>
            </div>

            <div className="lwi-form-row">
              <div className="lwi-form-group">
                <label>Vehicle Plate No.</label>
                <input type="text" placeholder="ABC 1234" value={plateNumber} onChange={(e) => setPlateNumber(e.target.value.toUpperCase())} />
              </div>
              <div className="lwi-form-group">
                <label>Purpose of Entry</label>
                <input type="text" placeholder="e.g. Delivery, Guest, Contractor" value={purpose} onChange={(e) => setPurpose(e.target.value)} />
              </div>
            </div>
          </div>

          <div className="lwi-modal-actions">
            <button type="button" className="lwi-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="lwi-submit-btn" disabled={loading}>
              {loading ? (
                <span className="lwi-spinner-container">
                  <span className="lwi-spinner"></span>
                  Logging...
                </span>
              ) : (
                'Approve Entry'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default LogWalkInModal;
