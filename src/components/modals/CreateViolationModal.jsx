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

  return (
    <div className="av-modal-overlay" onClick={onClose}>
      <div className="av-modal" onClick={(e) => e.stopPropagation()}>

        {/* Header Section */}
        <div className="av-modal-header">
          <h3 className="av-modal-title">
            {editingViolation ? 'Change Violation' : 'Create New Violation'}
          </h3>

        </div>

        {/* Form Body */}
        <form className="av-modal-form" onSubmit={onSubmit}>
          <div className="av-form-body">
            <div className="av-info-banner">
              <div className="av-info-banner-text">
                <strong>Violation Notice:</strong> Document subdivision infractions accurately. Issued violations will be appended to the homeowner permanent record.
              </div>
            </div>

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
              </div>

              <div className="av-form-group">
                <label htmlFor="lotNumber">Lot Number <span className="required">*</span></label>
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
              </div>
            </div>

            {/* Violation Details */}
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
              </div>

              <div className="av-form-group">
                <label>Due Period <span className="required">*</span></label>
                <div className="av-due-display">
                  <span className="av-due-badge">1 week</span>
                  <span className="av-due-note">from date issued</span>
                </div>
              </div>
            </div>

            {/* Description Textarea */}
            <div className="av-form-group">
              <label htmlFor="description">Description</label>
              <textarea
                id="description"
                name="description"
                value={formData.description || ''}
                onChange={onInputChange}
                rows="3"
                placeholder="Enter details or notes regarding the violation..."
              />
            </div>

            {/* Penalty Amount */}
            <div className="av-form-group">
              <label htmlFor="penalty">Penalty / Fine Amount</label>
              {penaltyField}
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
                submitText
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateViolationModal;
