import React, { useState, useEffect } from 'react';
import './ChangePaymentModal.css';

function ChangePaymentModal({
  show,
  payment,
  onClose,
  onSave,
  loading = false
}) {
  if (!show || !payment) return null;

  const [formData, setFormData] = React.useState({
    status: payment.status || '',
    paymentMethod: payment.paymentMethod || '',
    paymentDate: payment.paymentDate || payment.date || '',
    amount: payment.amount || ''
  });

  React.useEffect(() => {
    setFormData({
      status: payment.status || '',
      paymentMethod: payment.paymentMethod || '',
      paymentDate: payment.paymentDate || payment.date || '',
      amount: payment.amount || ''
    });
  }, [payment]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({ ...payment, ...formData });
  };

  return (
    <div className="apm-modal-overlay" onClick={onClose}>
      <div className="apm-modal" onClick={(e) => e.stopPropagation()}>
        <div className="apm-modal-header">
          <h3 className="apm-modal-title">Change Payment</h3>
        </div>

        <form className="apm-modal-form" onSubmit={handleSubmit}>
          <div className="apm-form-body">
            <div className="apm-form-group">
              <label htmlFor="status">Status</label>
              <select
                id="status"
                name="status"
                value={formData.status}
                onChange={handleChange}
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
                <option value="Approved">Approved</option>
                <option value="Rejected">Rejected</option>
              </select>
            </div>

            <div className="apm-form-group">
              <label htmlFor="paymentMethod">Payment Method</label>
              <input
                id="paymentMethod"
                type="text"
                name="paymentMethod"
                value={formData.paymentMethod}
                onChange={handleChange}
              />
            </div>

            <div className="apm-form-group">
              <label htmlFor="paymentDate">Payment Date</label>
              <input
                id="paymentDate"
                type="date"
                name="paymentDate"
                value={formData.paymentDate}
                onChange={handleChange}
              />
            </div>

            <div className="apm-form-group">
              <label htmlFor="amount">Amount (₱)</label>
              <input
                id="amount"
                type="number"
                name="amount"
                value={formData.amount}
                onChange={handleChange}
                step="0.01"
              />
            </div>
          </div>

          <div className="apm-modal-actions">
            <button type="button" className="apm-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="apm-submit-btn" disabled={loading}>
              'Save Changes'
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export default ChangePaymentModal;
export { ChangePaymentModal };

