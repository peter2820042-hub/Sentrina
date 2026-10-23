import React, {  } from 'react';
import './CreateViolationModal.css';

function CreateViolationModal({
  show,
  formData,
  onInputChange,
  onBlockChange,
  onLotChange,
  onSubmit,
  onClose,
  loading = false,
  uniqueBlocks = [],
  filteredResidents = [],
  violationTypes = [],
  editingViolation,
  autoPenalty = null,
  submitText = 'Create'
}) {
  if (!show) return null;

  const isCreateMode = !editingViolation && autoPenalty !== null;

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      alert('Please upload an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Image must be under 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      if (onInputChange) {
        onInputChange({ target: { name: 'image', value: ev.target.result } });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleRemoveImage = () => {
    if (onInputChange) {
      onInputChange({ target: { name: 'image', value: null } });
    }
  };

  return (
    <div className="cbm-modal-overlay" onClick={onClose}>
      <div className="cbm-modal" onClick={(e) => e.stopPropagation()}>

        {/* Enterprise Header */}
        <div className="cbm-modal-header">
          <div className="cbm-header-title-wrap">
            <h3 className="cbm-modal-title">
              {editingViolation ? 'Edit Violation' : 'Create New Violation'}
            </h3>
            <span className="cbm-target-subtitle">
              {editingViolation ? 'Update community infraction record' : 'Issue policy notice or record a new violation'}
            </span>
          </div>
          <button type="button" className="cbm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Conflict-Prevention Privacy Notice */}
        <div style={{
          background: '#eff6ff',
          borderLeft: '4px solid #2563eb',
          padding: '10px 16px',
          margin: '0 20px 10px',
          borderRadius: '6px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '10px'
        }}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" style={{ flexShrink: 0, marginTop: '2px' }}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <div style={{ fontSize: '11.5px', color: '#1e3a8a', lineHeight: '1.4' }}>
            <strong>Confidential &amp; Verified Reporting:</strong> Your identity is 100% hidden from neighbors. Security guards will neutrally verify the scene on-site before any notice is served to preserve community harmony.
          </div>
        </div>

        {/* Form Body */}
        <form className="cbm-modal-form" onSubmit={onSubmit}>
          <div className="cbm-form-body">
            
            {/* Target Location Grid */}
            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="block">Block <span className="required">*</span></label>
                <select
                  id="block"
                  name="block"
                  value={formData.block || ''}
                  onChange={onBlockChange}
                  required
                >
                  <option value="">Select Block</option>
                  {uniqueBlocks.map((block) => (
                    <option key={block} value={block}>Block {block}</option>
                  ))}
                </select>
              </div>

              <div className="cbm-form-group">
                <label htmlFor="lotNumber">Lot <span className="required">*</span></label>
                <select
                  id="lotNumber"
                  name="lotNumber"
                  value={formData.lotNumber || ''}
                  onChange={onLotChange || onInputChange}
                  required
                  disabled={!formData.block}
                >
                  <option value="">Select Lot</option>
                  {filteredResidents.map((resident) => (
                    <option key={resident.id || resident.lotNumber} value={resident.lotNumber}>
                      Lot {resident.lotNumber}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Violation Type & Penalty Amount */}
            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="violationType">Violation Type <span className="required">*</span></label>
                <select
                  id="violationType"
                  name="violationType"
                  value={formData.violationType || ''}
                  onChange={onInputChange}
                  required
                >
                  <option value="" disabled>Select type</option>
                  {violationTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>

              <div className="cbm-form-group">
                <label htmlFor="penalty">Penalty / Fine Amount</label>
                {isCreateMode ? (
                  <div className="cbm-amount-display-box">
                    <span className="cbm-amount-fixed-badge" style={{ color: '#854d0e', backgroundColor: '#fefce8', borderColor: '#fde68a' }}>
                      {autoPenalty || 'Warning (₱0.00)'}
                    </span>
                  </div>
                ) : (
                  <input
                    id="penalty"
                    name="penalty"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.penalty || ''}
                    onChange={onInputChange}
                    placeholder="0.00"
                    className="cbm-input"
                  />
                )}
              </div>
            </div>

            {/* Picture / Evidence Proof Attachment */}
            <div className="cbm-form-group">
              <label htmlFor="violationImage">Picture / Evidence <span className="required">*</span></label>
              {!formData.image ? (
                <label className="av-file-upload-box" htmlFor="violationImage">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16">
                    <rect x="3" y="3" width="18" height="18" rx="2" ry="2"/>
                    <circle cx="8.5" cy="8.5" r="1.5"/>
                    <polyline points="21 15 16 10 5 21"/>
                  </svg>
                  <span>Click to attach photo evidence (Max 5MB)</span>
                  <input
                    id="violationImage"
                    name="image"
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="av-file-input"
                  />
                </label>
              ) : (
                <div className="av-preview-container">
                  <img src={formData.image} alt="Preview" className="av-preview-img" />
                  <div className="av-preview-details">
                    <span className="av-preview-label">Photo evidence attached</span>
                    <button
                      type="button"
                      className="av-remove-img-btn"
                      onClick={handleRemoveImage}
                    >
                      Remove photo
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Description Narrative */}
            <div className="cbm-form-group">
              <label htmlFor="description">Description <span className="required">*</span></label>
              <textarea
                id="description"
                name="description"
                value={formData.description || ''}
                onChange={onInputChange}
                rows="3"
                placeholder="Enter details or notes regarding the violation..."
                required
              />
            </div>

          </div>

          {/* Action Footer */}
          <div className="cbm-modal-actions">
            <button type="button" className="cbm-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="cbm-submit-btn" disabled={loading}>
              {loading ? (
                <span className="cbm-spinner-container">
                  <span className="cbm-spinner"></span>
                  Saving...
                </span>
              ) : (
                submitText || 'Create'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// CreateReportViolationModal
// =============================================================

export default CreateViolationModal;
export { CreateViolationModal };
