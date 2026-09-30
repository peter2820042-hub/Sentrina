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

  const noBlockSelected = !formData.block;

  return (
    <div className="cbm-modal-overlay" onClick={onClose}>
      <div className="cbm-modal" onClick={(e) => e.stopPropagation()}>
        {/* Header Section */}
        <div className="cbm-modal-header">
          <h3 className="cbm-modal-title">{editingBill ? 'Edit Bill' : (mode === 'batch' ? 'Generate Monthly Dues' : 'Create New Bill')}</h3>
          </div>

         {/* Form Body */}
         <form className="cbm-modal-form" onSubmit={onSubmit}>
           <div className="cbm-form-body">
               {mode === 'batch' ? (
                 <>
                    <div className="cbm-info-banner">
                      <div className="cbm-info-banner-text">
                        <strong>Billing Notice:</strong> Bills will be generated for all homeowners who do not yet have this bill type for the selected period.
                      </div>
                    </div>

                    <div className="cbm-form-row">
                    <div className="cbm-form-group">
                      <label htmlFor="billType">Bill Type <span className="required">*</span></label>
                      <select id="billType" name="billType" value={formData.billType || ''} onChange={onInputChange} required>
                        <option value="" disabled>Select Bill Type</option>
                        {billTypes.map((type) => (
                          <option key={type} value={type}>{type}</option>
                        ))}
                      </select>
                    </div>

                    <div className="cbm-form-group">
                      <label htmlFor="amount">Amount (₱) <span className="required">*</span></label>
                      <div className="cbm-input-prefix-wrapper">
                        <span className="cbm-input-prefix">₱</span>
                        <input
                          id="amount"
                          type="number"
                          name="amount"
                          value={formData.amount || ''}
                          onChange={onInputChange}
                          placeholder="0.00"
                          step="0.01"
                          min="0"
                          className="cbm-input-prefixed"
                          required
                        />
                      </div>
                    </div>
                  </div>

                  <div className="cbm-form-row">
                    <div className="cbm-form-group">
                      <label htmlFor="billingPeriod">Billing Period <span className="required">*</span></label>
                      <input
                        id="billingPeriod"
                        type="month"
                        name="billingPeriod"
                        value={formData.billingPeriod || ''}
                        onChange={onInputChange}
                        required
                        readOnly
                        className="cbm-input ez-readonly"
                      />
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
                    </div>
                  </div>
                </>
              ) : (
               <>
            <div className="cbm-info-banner">
              <div className="cbm-info-banner-text">
                <strong>Billing Notice:</strong> Create a new bill for a specific homeowner. Bills are created individually for the selected lot and billing period.
              </div>
            </div>

            <div className="cbm-form-row">
              <div className="cbm-form-group">
                <label htmlFor="block">Block <span className="required">*</span></label>
                <select id="block" name="block" value={formData.block || ''} onChange={onBlockChange} required>
                  <option value="">Select Block</option>
                  {uniqueBlocks.map((block) => (
                    <option key={block} value={block}>{block}</option>
                  ))}
                </select>
              </div>

              <div className="cbm-form-group">
                <label htmlFor="lotNumber">Lot Number <span className="required">*</span></label>
                  <select id="lotNumber" name="lotNumber" value={formData.lotNumber || ''} onChange={onInputChange} required disabled={noBlockSelected}>
                    <option value="">Select Lot Number</option>
                    {filteredResidents.map((resident) => (
                      <option key={resident.id || resident.lotNumber} value={resident.lotNumber}>
                        {resident.lotNumber}
                      </option>
                    ))}
                  </select>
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
                  placeholder="Auto-filled based on selected lot"
                  className="cbm-input ez-readonly"
                />
              </div>

              <div className="cbm-form-group">
                <label htmlFor="billingPeriod">Billing Period <span className="required">*</span></label>
                <input
                  id="billingPeriod"
                  type="month"
                  name="billingPeriod"
                  value={formData.billingPeriod || ''}
                  onChange={onInputChange}
                  required
                  readOnly
                  className="cbm-input ez-readonly"
                />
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
              </div>

              <div className="cbm-form-group">
                <label htmlFor="amount">Amount <span className="required">*</span></label>
                <div className="cbm-input-prefix-wrapper">
                  <span className="cbm-input-prefix">₱</span>
                  <input 
                    id="amount"
                    type="number" 
                    name="amount" 
                    value={formData.amount || ''} 
                    onChange={onInputChange} 
                    placeholder="0.00" 
                    step="0.01" 
                    min="0" 
                    className="cbm-input-prefixed"
                    required 
                  />
                </div>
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