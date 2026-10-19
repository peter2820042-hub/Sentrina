import React from 'react';
import './CreateBillModal.css';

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
            <span className="cbm-target-subtitle">
              {editingBill ? 'Update existing homeowner invoice details' : (mode === 'batch' ? 'Batch create assessment invoices across all active homeowners' : 'Issue a new bill or assessment statement')}
            </span>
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
                      <label htmlFor="dueDate">Due Date <span className="required">*</span></label>
                      <input
                        id="dueDate"
                        type="date"
                        name="dueDate"
                        value={formData.dueDate || ''}
                        onChange={onInputChange}
                        required
                      />
                      <span className="cbm-field-hint">Payment deadline before penalty applies</span>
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

export default CreateBillModal;