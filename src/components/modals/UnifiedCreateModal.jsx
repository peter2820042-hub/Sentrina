import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './UnifiedCreateModal.css';
import { useToast } from '../../contexts/ToastContext';
import { useBilling } from '../../hooks/useBilling';

// =============================================================
// CreateBillModal
// =============================================================
function CreateBillModal({
  show,
  formData,
  onInputChange,
  onBlockChange,
  onSubmit,
  onClose,
  loading = false,
  uniqueBlocks = [],
  filteredResidents = [],
  billTypes = [],
  editingBill,
  submitText = 'Create',
  mode = 'single',
  checkingDuplicate = false,
  duplicateExists = false,
  duplicateBill = null,
  onCheckDuplicate
}) {
  if (!show) return null;

  const noBlockSelected = !formData?.block;

  const formatBillingPeriodDisplay = (period) => {
    if (!period) return '';
    try {
      const [year, month] = period.split('-').map(Number);
      if (!year || !month) return period;
      const d = new Date(year, month - 1, 1);
      return d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    } catch {
      return period;
    }
  };

  return (
    <div className="cbm-modal-overlay" onClick={onClose}>
      <div className="cbm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="cbm-modal-header">
          <div className="cbm-header-title-wrap">
            <h3 className="cbm-modal-title">
              {editingBill ? 'Edit Bill' : (mode === 'batch' ? 'Generate Monthly Dues' : 'Create New Bill')}
            </h3>

          </div>
          <button type="button" className="cbm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

         {/* Form Body */}
         <form className="cbm-modal-form" onSubmit={onSubmit}>
           <div className="cbm-form-body">
               {mode === 'batch' ? (
                 <>
                    <div className="cbm-form-row">
                    <div className="cbm-form-group">
                      <label htmlFor="billType">Bill Type <span className="required">*</span></label>
                      <select id="billType" name="billType" value={formData.billType || ''} onChange={onInputChange} required>
                        <option value="" disabled>Select Bill Type</option>
                        {billTypes.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                      <span className="cbm-field-hint">Classification of assessment to issue</span>
                    </div>

                    <div className="cbm-form-group">
                      <label htmlFor="amount">
                        Amount (₱) <span className="required">*</span>
                      </label>
                      <div className="cbm-amount-display-box">
                        <span className="cbm-amount-fixed-badge">
                          ₱{parseFloat(formData.amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                        </span>
                      </div>
                      <span className="cbm-field-hint">Fixed monthly HOA dues assessment rate</span>
                    </div>
                  </div>

                  <div className="cbm-form-row">
                    <div className="cbm-form-group">
                      <label htmlFor="billingPeriod">Billing Period <span className="required">*</span></label>
                      <input
                        id="billingPeriod"
                        type="text"
                        name="billingPeriod"
                        value={formatBillingPeriodDisplay(formData.billingPeriod)}
                        readOnly
                        className="cbm-input ez-readonly"
                      />
                      <span className="cbm-field-hint">Target calendar month for invoice</span>
                    </div>

                    <div className="cbm-form-group">
                      <label htmlFor="dueDate">Due Date & Cut-off Time <span className="required">*</span></label>
                      <div className="cbm-input-group" style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <input
                          id="dueDate"
                          type="date"
                          name="dueDate"
                          value={formData.dueDate || ''}
                          onChange={onInputChange}
                          required
                          className="cbm-input"
                        />
                        <div style={{
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          background: '#f8fafc',
                          padding: '6px 10px',
                          borderRadius: '6px',
                          border: '1px solid #e2e8f0',
                          fontSize: '12px',
                          color: '#475569',
                          fontWeight: '500'
                        }}>
                          <svg viewBox="0 0 24 24" width="14" height="14" stroke="currentColor" strokeWidth="2" fill="none" style={{ color: '#0284c7' }}>
                            <circle cx="12" cy="12" r="10"></circle>
                            <polyline points="12 6 12 12 16 14"></polyline>
                          </svg>
                          <span>Cut-off: <strong>{formData.dueDate ? new Date(formData.dueDate + 'T23:59:59').toLocaleDateString('en-PH', { month: 'short', day: 'numeric', year: 'numeric' }) : 'End of Month'} at 11:59 PM</strong></span>
                        </div>
                      </div>
                      <span className="cbm-field-hint">End of the month deadline (11:59 PM) before late penalty applies</span>
                    </div>
                  </div>
                </>
              ) : (
               <>
            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="block">Block <span className="required">*</span></label>
                <select id="block" name="block" value={formData.block || ''} onChange={onBlockChange} required>
                  <option value="">Select Block</option>
                  {uniqueBlocks.map((block) => (
                    <option key={block} value={block}>{block}</option>
                  ))}
                </select>
                <span className="cbm-field-hint">Select resident's subdivision block</span>
              </div>

              <div className="cbm-form-group">
                <label htmlFor="lotNumber">Lot <span className="required">*</span></label>
                  <select id="lotNumber" name="lotNumber" value={formData.lotNumber || ''} onChange={onInputChange} required disabled={noBlockSelected}>
                    <option value="">Select Lot</option>
                    {filteredResidents.map((resident) => (
                      <option key={resident.id || resident.lotNumber} value={resident.lotNumber}>
                        {resident.lotNumber}
                      </option>
                    ))}
                  </select>
                  <span className="cbm-field-hint">Select specific homeowner lot</span>
              </div>
            </div>

            {/* Resident Name and Billing Period */}
            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="residentName">Resident Name</label>
                <input
                  id="residentName"
                  type="text"
                  name="residentName"
                  value={formData.residentName || ''}
                  onChange={onInputChange}
                  readOnly
                  placeholder=""
                  className="cbm-input ez-readonly"
                />
                <span className="cbm-field-hint">Auto-detected resident for the lot</span>
              </div>

              <div className="cbm-form-group">
                <label htmlFor="billingPeriod">Billing Period <span className="required">*</span></label>
                <input
                  id="billingPeriod"
                  type="text"
                  name="billingPeriod"
                  value={formatBillingPeriodDisplay(formData.billingPeriod)}
                  readOnly
                  className="cbm-input ez-readonly"
                />
                <span className="cbm-field-hint">Billing cycle period</span>
              </div>
            </div>

            {/* Bill Info */}
            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="billType">Bill Type <span className="required">*</span></label>
                <select id="billType" name="billType" value={formData.billType || ''} onChange={onInputChange} required>
                  <option value="" disabled>Select Bill Type</option>
                  {billTypes.map((type) => (
                    <option key={type} value={type}>{type}</option>
                  ))}
                </select>
                <span className="cbm-field-hint">Category of HOA charge</span>
              </div>

              <div className="cbm-form-group">
                <label htmlFor="amount">
                  Amount <span className="required">*</span>
                </label>
                <div className="cbm-amount-display-box">
                  <span className="cbm-amount-fixed-badge">
                    ₱{parseFloat(formData.amount || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </span>
                </div>
                <span className="cbm-field-hint">Standard assessment fee in PHP</span>
              </div>
            </div>

             {/* Schedule Info */}
             <div className="cbm-form-row">
               <div className="cbm-form-group">
                 <label htmlFor="dateIssued">Date Issued <span className="required">*</span></label>
                 <input
                   id="dateIssued"
                   type="date"
                   name="dateIssued"
                   value={formData.dateIssued || ''}
                   onChange={onInputChange}
                   required
                 />
                 <span className="cbm-field-hint">Date statement is posted</span>
               </div>

               <div className="cbm-form-group">
                 <label htmlFor="dueDate">Due Date <span className="required">*</span></label>
                 <input 
                   id="dueDate"
                   type="date" 
                   name="dueDate" 
                   value={formData.dueDate || ''} 
                   onChange={onInputChange} 
                   required 
                 />
                 <span className="cbm-field-hint">Payment deadline for resident</span>
               </div>
             </div>

             {editingBill && (
               <div className="cbm-form-row">
                 <div className="cbm-form-group">
                   <label htmlFor="status">Status <span className="required">*</span></label>
                   <select
                     id="status"
                     name="status"
                     value={formData.status || 'pending'}
                     onChange={onInputChange}
                     required
                   >
                     <option value="pending">Pending</option>
                     <option value="paid">Paid</option>
                     <option value="overdue">Overdue</option>
                     <option value="unpaid">Unpaid</option>
                   </select>
                 </div>
               </div>
             )}

              {editingBill && formData.status === 'paid' && (
                <div className="cbm-form-row">
                  <div className="cbm-form-group">
                    <label htmlFor="cashTendered">Cash Tendered (₱) <span className="required">*</span></label>
                    <div className="cbm-input-prefix-wrapper">
                      <span className="cbm-input-prefix">₱</span>
                      <input
                        id="cashTendered"
                        type="number"
                        name="cashTendered"
                        value={formData.cashTendered || ''}
                        onChange={onInputChange}
                        placeholder="0.00"
                        step="0.01"
                        min={formData.amount || 0}
                        required
                        className="cbm-input-prefixed"
                      />
                    </div>
                  </div>
                  <div className="cbm-form-group">
                    <label htmlFor="changeAmount">Change Amount (₱)</label>
                    <input
                      id="changeAmount"
                      type="number"
                      name="changeAmount"
                      value={formData.changeAmount || ''}
                      onChange={onInputChange}
                      placeholder="0.00"
                      step="0.01"
                      readOnly
                      className="cbm-input ez-readonly"
                    />
                  </div>
                </div>
               )}

              {mode === 'single' && duplicateExists && duplicateBill && (
                <div className="cbm-duplicate-warning">
                  <strong>Duplicate bill detected:</strong> A {formData.billType} bill for {formData.billingPeriod || 'this period'} already exists for this homeowner (Ref: {duplicateBill.billReference || `B - ${duplicateBill.id}`}).
                </div>
              )}
            </>
              )}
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
// CreateViolationModal
// =============================================================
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
function CreateReportViolationModal({ show, user, onClose, onSubmit }) {
  const { showToast } = useToast();
  const [formData, setFormData] = useState({
    block: '',
    lotNumber: '',
    violationType: '',
    description: '',
    incidentDate: new Date().toISOString().split('T')[0],
    image: null,
  });
  const [submitting, setSubmitting] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);

  const violationTypes = [
    'Illegal Parking',
    'Waste Disposal',
    'Pet Violation',
    'Noise after hours',
    'Property Damage',
    'Unauthorized Construction',
    'Other',
  ];

  const handleEscape = useCallback(
    (e) => {
      if (e.key === 'Escape') onClose();
    },
    [onClose]
  );

  useEffect(() => {
    if (show) {
      window.addEventListener('keydown', handleEscape);
      return () => window.removeEventListener('keydown', handleEscape);
    }
  }, [show, handleEscape]);

  if (!show) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('error', 'Please upload an image file');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('error', 'Image must be under 5MB');
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      setImagePreview(ev.target.result);
      setFormData((prev) => ({ ...prev, image: ev.target.result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.image) {
      showToast('error', 'Please attach photo evidence / proof');
      return;
    }
    if (!formData.description || !formData.description.trim()) {
      showToast('error', 'Description is required');
      return;
    }
    setSubmitting(true);
    try {
      await onSubmit(formData);
      setFormData({
        block: '',
        lotNumber: '',
        violationType: '',
        description: '',
        incidentDate: new Date().toISOString().split('T')[0],
        image: null,
      });
      setImagePreview(null);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="crvm-modal-overlay" onClick={onClose}>
      <div className="crvm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="crvm-modal-header">
          <div className="crvm-header-title-wrap">
            <h3 className="crvm-modal-title">Report a Violation</h3>

          </div>
          <button type="button" className="crvm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

                {/* Conflict-Prevention Privacy Notice */}
        <div style={{
          background: '#eff6ff',
          borderLeft: '4px solid #2563eb',
          padding: '12px 16px',
          margin: '0 20px 10px',
          borderRadius: '6px',
          display: 'flex',
          alignItems: 'flex-start',
          gap: '10px'
        }}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" strokeWidth="2" style={{ flexShrink: 0, marginTop: '2px' }}>
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
          </svg>
          <div style={{ fontSize: '12px', color: '#1e3a8a', lineHeight: '1.4' }}>
            <strong>Confidential &amp; Verified Reporting:</strong> Your identity is 100% hidden from neighbors. Security guards will neutrally verify the scene on-site before any notice is served to preserve community harmony.
          </div>
        </div>

        {/* Form Body */}
        <form className="crvm-modal-form" onSubmit={handleSubmit}>
          <div className="crvm-form-body">
            {/* Target Location - Row 1 (Matches AddViolation layout) */}
            <div className="crvm-form-row">
              <div className="crvm-form-group">
                <label htmlFor="block">Block <span className="required">*</span></label>
                <input
                  id="block"
                  name="block"
                  type="text"
                  value={formData.block}
                  onChange={handleChange}
                  placeholder="e.g. 1"
                  required
                />
                <span className="crvm-field-hint">Block number of the incident</span>
              </div>

              <div className="crvm-form-group">
                <label htmlFor="lotNumber">Lot <span className="required">*</span></label>
                <input
                  id="lotNumber"
                  name="lotNumber"
                  type="text"
                  value={formData.lotNumber}
                  onChange={handleChange}
                  placeholder="e.g. 5"
                  required
                />
                <span className="crvm-field-hint">Lot number where violation occurred</span>
              </div>
            </div>

            {/* Violation Details - Row 2 (Matches AddViolation layout) */}
            <div className="crvm-form-row">
              <div className="crvm-form-group">
                <label htmlFor="violationType">Violation Type <span className="required">*</span></label>
                <select
                  id="violationType"
                  name="violationType"
                  value={formData.violationType}
                  onChange={handleChange}
                  required
                >
                  <option value="" disabled>Select type</option>
                  {violationTypes.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
                <span className="crvm-field-hint">Nature or category of policy infraction</span>
              </div>

              <div className="crvm-form-group">
                <label htmlFor="incidentDate">Date of Incident <span className="required">*</span></label>
                <input
                  id="incidentDate"
                  name="incidentDate"
                  type="date"
                  value={formData.incidentDate}
                  onChange={handleChange}
                  required
                />
                <span className="crvm-field-hint">Calendar date incident took place</span>
              </div>
            </div>

            {/* Picture Attachment - Row 3 */}
            <div className="crvm-form-group">
              <label htmlFor="violationImage">Picture / Evidence <span className="required">*</span></label>
              {!imagePreview ? (
                <label className="crvm-file-upload-box" htmlFor="violationImage">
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
                    className="crvm-file-input"
                  />
                </label>
              ) : (
                <div className="crvm-preview-container">
                  <img src={imagePreview} alt="Preview" className="crvm-preview-img" />
                  <div className="crvm-preview-details">
                    <span className="crvm-preview-label">Photo attached</span>
                    <button
                      type="button"
                      className="crvm-remove-img-btn"
                      onClick={() => {
                        setImagePreview(null);
                        setFormData((prev) => ({ ...prev, image: null }));
                      }}
                    >
                      Remove photo
                    </button>
                  </div>
                </div>
              )}
              <span className="crvm-field-hint">Clear photo supporting your violation report</span>
            </div>

            {/* Description Textarea - Row 4 */}
            <div className="crvm-form-group">
              <label htmlFor="description">Description <span className="required">*</span></label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="3"
                placeholder="Enter details or notes regarding the violation..."
                required
              />
              <span className="crvm-field-hint">Detailed narrative explaining the violation</span>
            </div>

          </div>

          {/* Action Footer */}
          <div className="crvm-modal-actions">
            <button type="button" className="crvm-cancel-btn" onClick={onClose} disabled={submitting}>
              Cancel
            </button>
            <button type="submit" className="crvm-submit-btn" disabled={submitting}>
              {submitting ? (
                <span className="crvm-spinner-container">
                  <span className="crvm-spinner"></span>
                  Submitting...
                </span>
              ) : (
                'Submit'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================
// CreateHomeownerModal
// =============================================================
function CreateHomeownerModal({ 
  show, 
  formData, 
  onInputChange, 
  onSubmit, 
  onClose, 
  loading = false, 
  onUsernameGenerated, 
  onPasswordGenerated 
}) {
  const generatedUsername = useMemo(() => {
    const first = (formData.first_name || '').trim().replace(/\s+/g, '');
    const last = (formData.last_name || '').trim().replace(/\s+/g, '');
    if (!first && !last) return '';
    return `${first}${last}`;
  }, [formData.first_name, formData.last_name]);

  const generatedPassword = useMemo(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let pwd = '';
    for (let i = 0; i < 8; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    return pwd;
  }, [show]);

  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
      if (onUsernameGenerated && generatedUsername) {
        onUsernameGenerated(generatedUsername);
      }
      if (onPasswordGenerated && generatedPassword) {
        onPasswordGenerated(generatedPassword);
      }
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [show, generatedUsername, generatedPassword, onUsernameGenerated, onPasswordGenerated]);

  if (!show) return null;

  return (
    <div className="ah-modal-overlay" onClick={onClose}>
      <div className="ah-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="ah-modal-header">
          <div className="ah-header-title-wrap">
            <h3 className="ah-modal-title">Create New Homeowner</h3>

          </div>
          <button type="button" className="ah-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        {/* Form Content */}
        <form className="ah-modal-form" onSubmit={onSubmit}>
          <div className="ah-form-body">
            {/* Personal Details */}
            <div className="ah-form-row">
              <div className="ah-form-group">
                <label htmlFor="first_name">First Name <span className="required">*</span></label>
                <input
                  id="first_name"
                  type="text"
                  name="first_name"
                  value={formData.first_name || ''}
                  onChange={onInputChange}
                  placeholder="e.g. Juan"
                  required
                />
                <span className="ah-field-hint">Primary given legal name</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="last_name">Last Name <span className="required">*</span></label>
                <input
                  id="last_name"
                  type="text"
                  name="last_name"
                  value={formData.last_name || ''}
                  onChange={onInputChange}
                  placeholder="e.g. Dela Cruz"
                  required
                />
                <span className="ah-field-hint">Family or legal surname</span>
              </div>
            </div>

            {/* Generated System Credentials */}
            <div className="ah-form-row ah-readonly-section">
              <div className="ah-form-group">
                <label htmlFor="generated_username">Username <span className="ah-badge">Auto-generated</span></label>
                <input
                  id="generated_username"
                  type="text"
                  value={generatedUsername}
                  readOnly
                  tabIndex={-1}
                  className="ah-input-readonly"
                  placeholder="Fill in first and last name"
                />
                <span className="ah-field-hint">System generated login identifier</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="generated_password">Password <span className="ah-badge">Auto-generated</span></label>
                <input
                  id="generated_password"
                  type="text"
                  value={generatedPassword}
                  readOnly
                  tabIndex={-1}
                  className="ah-input-readonly"
                />
                <span className="ah-field-hint">Default temporary access password</span>
              </div>
            </div>

            {/* Contact Details */}
            <div className="ah-form-row">
              <div className="ah-form-group">
                <label htmlFor="email">Email Address <span className="required">*</span></label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={onInputChange}
                  placeholder="juan@example.com"
                  required
                />
                <span className="ah-field-hint">Used for official HOA billing and updates</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="phone">Phone Number <span className="required">*</span></label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={onInputChange}
                  placeholder="0912 345 6789"
                  required
                />
                <span className="ah-field-hint">Active contact number for security notices</span>
              </div>
            </div>

            {/* Property Location */}
            <div className="ah-form-row">
              <div className="ah-form-group">
                <label htmlFor="block">Block Number <span className="required">*</span></label>
                <input
                  id="block"
                  type="number"
                  name="block"
                  value={formData.block || ''}
                  onChange={onInputChange}
                  placeholder="e.g. 1"
                  min="1"
                  required
                />
                <span className="ah-field-hint">Subdivision block location</span>
              </div>
              <div className="ah-form-group">
                <label htmlFor="lot_number">Lot <span className="required">*</span></label>
                <input
                  id="lot_number"
                  type="number"
                  name="lot_number"
                  value={formData.lot_number || ''}
                  onChange={onInputChange}
                  placeholder="e.g. 101"
                  min="1"
                  required
                />
                <span className="ah-field-hint">Homeowner assigned lot number</span>
              </div>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="ah-modal-actions">
            <button type="button" className="ah-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="ah-submit-btn" disabled={loading}>
              {loading ? (
                <span className="ah-spinner-container">
                  <span className="ah-spinner"></span>
                  Creating...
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

// =============================================================
// CreateStaffModal
// =============================================================
function CreateStaffModal({ 
  show, 
  formData, 
  onInputChange, 
  onSubmit, 
  onClose, 
  loading = false, 
  onUsernameGenerated, 
  onPasswordGenerated 
}) {
  const generatedPassword = useMemo(() => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let pwd = '';
    for (let i = 0; i < 8; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    return pwd;
  }, [show]);

  useEffect(() => {
    if (show) {
      document.body.style.overflow = 'hidden';
      if (onPasswordGenerated && generatedPassword) {
        onPasswordGenerated(generatedPassword);
      }
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [show, generatedPassword, onPasswordGenerated]);

  if (!show) return null;

  return (
    <div className="as-modal-overlay" onClick={onClose}>
      <div className="as-modal" onClick={(e) => e.stopPropagation()}>
        <div className="as-modal-header">
          <div className="as-header-title-wrap">
            <h3 className="as-modal-title">Create New Staff</h3>

          </div>
          <button type="button" className="as-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
        </div>

        <form className="as-modal-form" onSubmit={onSubmit}>
          <div className="as-form-body">
            <div className="as-form-row">
              <div className="as-form-group">
                <label htmlFor="username">Username <span className="as-badge">Auto-generated</span></label>
                <input
                  id="username"
                  type="text"
                  name="username"
                  value={formData.username || ''}
                  readOnly
                  tabIndex={-1}
                  className="as-input-readonly"
                />
                <span className="as-field-hint">Auto-assigned sequential staff ID</span>
              </div>
              <div className="as-form-group">
                <label htmlFor="generated_password">Password <span className="as-badge">Auto-generated</span></label>
                <input
                  id="generated_password"
                  type="text"
                  value={generatedPassword}
                  readOnly
                  tabIndex={-1}
                  className="as-input-readonly"
                />
                <span className="as-field-hint">Initial default access password</span>
              </div>
            </div>

            <div className="as-form-row">
              <div className="as-form-group">
                <label htmlFor="email">Email <span className="required">*</span></label>
                <input
                  id="email"
                  type="email"
                  name="email"
                  value={formData.email || ''}
                  onChange={onInputChange}
                  placeholder="juan@example.com"
                  required
                />
                <span className="as-field-hint">Official staff contact and notification email</span>
              </div>
              <div className="as-form-group">
                <label htmlFor="phone">Phone <span className="required">*</span></label>
                <input
                  id="phone"
                  type="tel"
                  name="phone"
                  value={formData.phone || ''}
                  onChange={onInputChange}
                  placeholder="0912 345 6789"
                  required
                />
                <span className="as-field-hint">Mobile contact number for operations</span>
              </div>
            </div>
          </div>

          <div className="as-modal-actions">
            <button type="button" className="as-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="as-submit-btn" disabled={loading}>
              {loading ? (
                <span className="as-spinner-container">
                  <span className="as-spinner"></span>
                  Creating...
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

// Export components individually
export {
  CreateBillModal,
  CreateViolationModal,
  CreateReportViolationModal,
  CreateHomeownerModal,
  CreateStaffModal
};

// Default unified component
export default function UnifiedCreateModal({ type = 'bill', ...props }) {
  switch (type) {
    case 'bill':
      return <CreateBillModal {...props} />;
    case 'violation':
      return <CreateViolationModal {...props} />;
    case 'report_violation':
      return <CreateReportViolationModal {...props} />;
    case 'homeowner':
      return <CreateHomeownerModal {...props} />;
    case 'staff':
      return <CreateStaffModal {...props} />;
    default:
      return null;
  }
}
