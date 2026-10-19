import React from 'react';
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

  const getPenaltyNumber = (val) => {
    if (val === null || val === undefined || val === '') return 0;
    const str = String(val).replace(/[^0-9.]/g, '');
    return Number(str) || 0;
  };

  const penaltyValue = isCreateMode ? getPenaltyNumber(autoPenalty) : getPenaltyNumber(formData.penalty);
  const penaltySizeClass = penaltyValue >= 2000 ? 'av-penalty-large' : penaltyValue >= 500 ? 'av-penalty-medium' : '';

  const penaltyField = isCreateMode ? (
    <div className="av-penalty-display">
      <span className={`av-penalty-value ${penaltySizeClass}`}>{autoPenalty}</span>
      <span className="av-penalty-hint">Auto-assigned based on violation count</span>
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
      placeholder="Enter penalty amount"
      className="av-input"
    />
  );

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
    <div className="av-modal-overlay" onClick={onClose}>
      <div className="av-modal" onClick={(e) => e.stopPropagation()}>

        {/* Header Section */}
        <div className="av-modal-header">
          <div className="av-header-title-wrap">
            <h3 className="av-modal-title">
              {editingViolation ? 'Edit Violation' : 'Create New Violation'}
            </h3>
            <span className="av-target-subtitle">
              {editingViolation ? 'Update community infraction record' : 'Issue policy notice or record a new violation'}
            </span>
          </div>
          <button type="button" className="av-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Form Body */}
        <form className="av-modal-form" onSubmit={onSubmit}>
          <div className="av-form-body">
            {/* Target Location */}
            <div className="av-form-row">
              <div className="av-form-group">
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
                    <option key={block} value={block}>{block}</option>
                  ))}
                </select>
                <span className="av-field-hint">Select resident's subdivision block</span>
              </div>

              <div className="av-form-group">
                <label htmlFor="lotNumber">Lot <span className="required">*</span></label>
                <select
                  id="lotNumber"
                  name="lotNumber"
                  value={formData.lotNumber || ''}
                  onChange={onLotChange || onInputChange}
                  required
                >
                  <option value="">Select Lot</option>
                  {filteredResidents.map((resident) => (
                    <option key={resident.id || resident.lotNumber} value={resident.lotNumber}>
                      {resident.lotNumber}
                    </option>
                  ))}
                </select>
                <span className="av-field-hint">Target lot number for infraction</span>
              </div>
            </div>

            {/* Violation Details & Penalty Amount */}
            <div className="av-form-row">
              <div className="av-form-group">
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
                <span className="av-field-hint">Community guideline or rule breached</span>
              </div>

              <div className="av-form-group">
                <label htmlFor="penalty">Penalty / Fine Amount</label>
                {penaltyField}
                <span className="av-field-hint">Applicable fine or disciplinary fee in PHP</span>
              </div>
            </div>

            {/* Picture / Evidence Proof Attachment */}
            <div className="av-form-group">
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
                    <span className="av-preview-label">Photo attached</span>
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
              <span className="av-field-hint">Photo proof or visual documentation of the violation</span>
            </div>

            {/* Description Textarea */}
            <div className="av-form-group">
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
              <span className="av-field-hint">Specific incident details, timestamps, or offender information</span>
            </div>

          </div>

          {/* Action Footer */}
          <div className="av-modal-actions">
            <button type="button" className="av-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="av-submit-btn" disabled={loading}>
              {loading ? (
                <span className="av-spinner-container">
                  <span className="av-spinner"></span>
                  Saving...
                </span>
              ) : (
                'Create'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateViolationModal;
