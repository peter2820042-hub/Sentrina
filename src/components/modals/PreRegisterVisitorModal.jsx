import React, { useState } from 'react';
import './PreRegisterVisitorModal.css';

function PreRegisterVisitorModal({ show, onClose, onSubmit, loading }) {
  const [visitorName, setVisitorName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [plateNumber, setPlateNumber] = useState('');
  const [purpose, setPurpose] = useState('');

  if (!show) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onSubmit({
      visitorName,
      contactNumber,
      expectedDate,
      plateNumber,
      purpose,
    });
    
    // Optional: reset form internally if parent handles success differently, 
    // but usually parent unmounts/hides the modal and state resets.
    // However, it's safer to let the parent pass a clean prop or just reset on unmount.
  };

  return (
    <div className="av-modal-overlay" onClick={onClose}>
      <div className="av-modal" onClick={(e) => e.stopPropagation()}>
        <div className="av-modal-header">
          <h3>Pre-register Expected Visitor</h3>
          <button className="av-close-btn" onClick={onClose}>×</button>
        </div>

        <form onSubmit={handleSubmit} className="av-modal-form">
        <div className="av-form-body">
          <div className="av-form-group">
            <label>Visitor Full Name *</label>
            <input
              type="text"
              placeholder="e.g. Maria Santos"
              value={visitorName}
              onChange={(e) => setVisitorName(e.target.value)}
              required
            />
          </div>

          <div className="av-form-row">
            <div className="av-form-group">
              <label>Contact Number</label>
              <input
                type="text"
                placeholder="0912 345 6789"
                value={contactNumber}
                onChange={(e) => setContactNumber(e.target.value)}
              />
            </div>
            <div className="av-form-group">
              <label>Expected Arrival Date *</label>
              <input
                type="date"
                value={expectedDate}
                onChange={(e) => setExpectedDate(e.target.value)}
                required
                min={new Date().toISOString().split('T')[0]}
              />
            </div>
          </div>

          <div className="av-form-group">
            <label>Vehicle Plate No. (Optional)</label>
            <input
              type="text"
              placeholder="ABC 1234"
              value={plateNumber}
              onChange={(e) => setPlateNumber(e.target.value)}
            />
          </div>

          <div className="av-form-group">
            <label>Purpose of Visit</label>
            <textarea
              placeholder="e.g. Family gathering, delivery"
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              rows={2}
            ></textarea>
          </div>

          </div>
        <div className="av-modal-actions">
            <button type="button" className="av-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="av-submit-btn" disabled={loading}>
              {loading ? 'Registering...' : 'Register Visitor'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default PreRegisterVisitorModal;
