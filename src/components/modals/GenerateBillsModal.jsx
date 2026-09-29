import React from 'react';
import './GenerateBillsModal.css';

function GenerateBillsModal({
  show,
  onClose,
  onSubmit,
  loading = false,
  genPeriod,
  setGenPeriod,
  genAmount,
  setGenAmount,
  genDueDate,
  setGenDueDate,
  genBlock,
  setGenBlock,
  genBillType,
  setGenBillType,
  billTypes = [],
  uniqueBlocks = [],
  previewCount = null,
}) {
  if (!show) return null;

  return (
    <div className="gdm-modal-overlay" onClick={onClose}>
      <div className="gdm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="gdm-modal-header">
          <h3 className="gdm-modal-title">Generate Monthly Dues</h3>
          </div>

        {/* Form Body */}
        <form className="gdm-modal-form" onSubmit={(e) => { e.preventDefault(); onSubmit(); }}>
          <div className="gdm-form-body">
            <div className="gdm-form-row" style={{ gridTemplateColumns: '1fr' }}>
              <div className="gdm-form-group">
                <label htmlFor="genBillType">Bill Type</label>
                <select
                  id="genBillType"
                  value={genBillType}
                  onChange={(e) => setGenBillType(e.target.value)}
                >
                  {billTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="gdm-form-row">
              <div className="gdm-form-group">
                <label htmlFor="block">Block</label>
                <select
                  id="block"
                  value={genBlock}
                  onChange={(e) => setGenBlock(e.target.value)}
                >
                  <option value="ALL">ALL</option>
                  {uniqueBlocks.map((block) => (
                    <option key={block} value={block}>{block}</option>
                  ))}
                </select>
              </div>

              <div className="gdm-form-group">
                <label htmlFor="amount">Amount (₱) <span className="required">*</span></label>
                <div className="gdm-input-prefix-wrapper">
                  <span className="gdm-input-prefix">₱</span>
                  <input
                    id="amount"
                    type="number"
                    min="0"
                    step="0.01"
                    value={genAmount}
                    onChange={(e) => setGenAmount(e.target.value)}
                    placeholder="0.00"
                    className="gdm-input-prefixed"
                    required
                  />
                </div>
              </div>
            </div>

            <div className="gdm-form-row">
              <div className="gdm-form-group">
                <label htmlFor="billingPeriod">Billing Period <span className="required">*</span></label>
                <input
                  id="billingPeriod"
                  type="month"
                  value={genPeriod}
                  onChange={(e) => setGenPeriod(e.target.value)}
                  required
                />
              </div>

              <div className="gdm-form-group">
                <label htmlFor="dueDate">Due Date <span className="required">*</span></label>
                <input
                  id="dueDate"
                  type="date"
                  value={genDueDate}
                  onChange={(e) => setGenDueDate(e.target.value)}
                  required
                />
              </div>
            </div>

            
          </div>

          {/* Action Footer */}
          <div className="gdm-modal-actions">
            <button type="button" className="gdm-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="gdm-submit-btn" disabled={loading || !genPeriod || !genDueDate || !genAmount}>
              {loading ? (
                <span className="gdm-spinner-container">
                  <span className="gdm-spinner"></span>
                  Generating...
                </span>
              ) : (
                'Generate'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default GenerateBillsModal;
