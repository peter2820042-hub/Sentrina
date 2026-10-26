import React, { useMemo } from 'react';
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
  violationsHistory = [],
  submitText = 'Create'
}) {
  if (!show) return null;

  // Calculate existing history for this specific unit & violation type
  const priorRecords = useMemo(() => {
    if (!formData.block || !formData.lotNumber || !formData.violationType) return [];
    return (violationsHistory || []).filter(v =>
      String(v.block) === String(formData.block) &&
      String(v.lotNumber) === String(formData.lotNumber) &&
      String(v.violationType || '').toLowerCase() === String(formData.violationType || '').toLowerCase() &&
      (!editingViolation || String(v.id) !== String(editingViolation.id))
    );
  }, [formData.block, formData.lotNumber, formData.violationType, violationsHistory, editingViolation]);

  const priorCount = priorRecords.length;
  const suggestedTier = priorCount === 0 ? 1 : priorCount === 1 ? 2 : 3;

  // Handle Offense Tier selection
  const handleSelectOffenseTier = (tier) => {
    let penaltyVal = '0';
    if (tier === 1) penaltyVal = '0';
    else if (tier === 2) penaltyVal = '500';
    else if (tier === 3) penaltyVal = '1000';
    else if (tier === 4) penaltyVal = formData.penalty || '2000';

    if (onInputChange) {
      onInputChange({ target: { name: 'offenseCount', value: tier } });
      onInputChange({ target: { name: 'penalty', value: penaltyVal } });
    }
  };

  const currentTier = parseInt(formData.offenseCount, 10) || 1;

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
      <div className="cbm-modal" style={{ maxWidth: '560px' }} onClick={(e) => e.stopPropagation()}>

        {/* Enterprise Header */}
        <div className="cbm-modal-header">
          <div className="cbm-header-title-wrap">
            <h3 className="cbm-modal-title">
              {editingViolation ? 'Edit Violation' : 'Create New Violation'}
            </h3>
            <span className="cbm-target-subtitle">
              {editingViolation ? 'Update community infraction record' : 'Issue policy notice or record a new citation'}
            </span>
          </div>
          <button type="button" className="cbm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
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
                    <option key={resident.id || resident.lotNumber || resident.lot_number} value={resident.lotNumber || resident.lot_number}>
                      Lot {resident.lotNumber || resident.lot_number}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Violation Type */}
            <div className="cbm-form-group">
              <label htmlFor="violationType">Violation Type <span className="required">*</span></label>
              <select
                id="violationType"
                name="violationType"
                value={formData.violationType || ''}
                onChange={onInputChange}
                required
              >
                <option value="" disabled>Select violation type</option>
                {violationTypes.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            {/* Offense History Banner & Offense Selection */}
            {formData.block && formData.lotNumber && formData.violationType && (
              <div style={{
                background: priorCount === 0 ? '#f0fdf4' : priorCount === 1 ? '#fefce8' : '#fef2f2',
                border: `1px solid ${priorCount === 0 ? '#bbf7d0' : priorCount === 1 ? '#fef08a' : '#fecaca'}`,
                borderRadius: '8px',
                padding: '10px 12px',
                marginBottom: '12px',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '12px', fontWeight: 700, color: priorCount === 0 ? '#166534' : priorCount === 1 ? '#854d0e' : '#991b1b' }}>
                    Unit Offense History: Blk {formData.block}, Lot {formData.lotNumber}
                  </span>
                  <span style={{ fontSize: '11px', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', background: '#fff' }}>
                    {priorCount} prior {formData.violationType} citation{priorCount === 1 ? '' : 's'}
                  </span>
                </div>
                <div style={{ fontSize: '11.5px', color: '#475569' }}>
                  {priorCount === 0
                    ? 'No previous offense found for this unit. Suggested tier: 1st Offense (Warning).'
                    : priorCount === 1
                    ? 'Unit has 1 previous offense on file. Suggested tier: 2nd Offense (₱500).'
                    : `Unit has ${priorCount} previous offenses on file. Suggested tier: 3rd+ Offense (₱1,000 + Hearing).`}
                </div>
              </div>
            )}

            {/* Manual Offense Tier Selector Buttons */}
            <div className="cbm-form-group">
              <label style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span>Manual Offense Tier <span className="required">*</span></span>
                <span style={{ fontSize: '11px', color: '#64748b' }}>Click to select tier & penalty</span>
              </label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '6px', marginTop: '4px' }}>
                <button
                  type="button"
                  onClick={() => handleSelectOffenseTier(1)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: '6px',
                    border: currentTier === 1 ? '2px solid #2563eb' : '1px solid #cbd5e1',
                    background: currentTier === 1 ? '#eff6ff' : '#ffffff',
                    color: currentTier === 1 ? '#1d4ed8' : '#334155',
                    fontWeight: currentTier === 1 ? 700 : 500,
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>1st Offense</span>
                  <span style={{ fontSize: '10px', color: currentTier === 1 ? '#2563eb' : '#64748b' }}>Warning (₱0)</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectOffenseTier(2)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: '6px',
                    border: currentTier === 2 ? '2px solid #d97706' : '1px solid #cbd5e1',
                    background: currentTier === 2 ? '#fefce8' : '#ffffff',
                    color: currentTier === 2 ? '#b45309' : '#334155',
                    fontWeight: currentTier === 2 ? 700 : 500,
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>2nd Offense</span>
                  <span style={{ fontSize: '10px', color: currentTier === 2 ? '#d97706' : '#64748b' }}>₱500</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectOffenseTier(3)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: '6px',
                    border: currentTier === 3 ? '2px solid #dc2626' : '1px solid #cbd5e1',
                    background: currentTier === 3 ? '#fef2f2' : '#ffffff',
                    color: currentTier === 3 ? '#b91c1c' : '#334155',
                    fontWeight: currentTier === 3 ? 700 : 500,
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>3rd Offense</span>
                  <span style={{ fontSize: '10px', color: currentTier === 3 ? '#dc2626' : '#64748b' }}>₱1,000</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSelectOffenseTier(4)}
                  style={{
                    padding: '8px 4px',
                    borderRadius: '6px',
                    border: currentTier >= 4 ? '2px solid #7c3aed' : '1px solid #cbd5e1',
                    background: currentTier >= 4 ? '#f5f3ff' : '#ffffff',
                    color: currentTier >= 4 ? '#6d28d9' : '#334155',
                    fontWeight: currentTier >= 4 ? 700 : 500,
                    fontSize: '11px',
                    cursor: 'pointer',
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    gap: '2px',
                    transition: 'all 0.15s ease'
                  }}
                >
                  <span>Custom / Major</span>
                  <span style={{ fontSize: '10px', color: currentTier >= 4 ? '#7c3aed' : '#64748b' }}>Custom ₱</span>
                </button>
              </div>
            </div>

            {/* Manual Penalty Amount Input */}
            <div className="cbm-form-group">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <label htmlFor="penalty">Manual Penalty Amount (₱) <span className="required">*</span></label>
                <span style={{ fontSize: '11px', color: '#64748b' }}>0 = Warning Notice | &gt; 0 = Fine</span>
              </div>
              <input
                id="penalty"
                name="penalty"
                type="number"
                min="0"
                step="1"
                value={formData.penalty !== undefined && formData.penalty !== null ? formData.penalty : '0'}
                onChange={onInputChange}
                placeholder="0.00 (Enter 0 for Warning notice)"
                className="cbm-input"
                required
              />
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

          {/* Modal Footer */}
          <div className="cbm-modal-footer">
            <button
              type="button"
              className="cbm-cancel-btn"
              onClick={onClose}
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="cbm-submit-btn"
              disabled={loading}
            >
              {loading ? (
                <span className="cbm-btn-spinner-wrap">
                  <span className="cbm-btn-spinner"></span>
                  Processing...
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
