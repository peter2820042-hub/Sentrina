import React, {  } from 'react';
import './ChangeViolationsModal.css';

function ChangeViolationsModal({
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
  submitText = 'Update'
}) {
  if (!show) return null;

  const isCreateMode = !editingViolation && autoPenalty !== null;

  const penaltyField = isCreateMode ? (
    <div className="av-penalty-display">
      <span className="av-penalty-value">{autoPenalty}</span>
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

        <div className="av-modal-header">
          <h3 className="av-modal-title">
            {editingViolation ? 'Change Violation' : 'Create New Violation'}
          </h3>
        </div>

        <form className="av-modal-form" onSubmit={onSubmit}>
          <div className="av-form-body">

            {isCreateMode ? (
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
                </div>
              </div>
            ) : (
              <div className="av-form-group">
                <label htmlFor="status">Status <span className="required">*</span></label>
                <select
                  id="status"
                  name="status"
                  value={formData.status || ''}
                  onChange={onInputChange}
                  required
                >
                  <option value="pending_warning">Pending Warning</option>
                  <option value="penalty_applied">Penalty Applied</option>
                  <option value="acknowledged">Acknowledged</option>
                  <option value="resolved">Resolved</option>
                  <option value="overdue">Overdue</option>
                  <option value="paid">Paid</option>
                </select>
              </div>
            )}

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
                <label htmlFor="penalty">Penalty / Fine Amount</label>
                {penaltyField}
              </div>
            </div>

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

          </div>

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

// =============================================================
// ChangePaymentModal
// =============================================================

export default ChangeViolationsModal;
export { ChangeViolationsModal };
