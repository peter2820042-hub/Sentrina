import React, { useState, useEffect, useCallback } from 'react';
import './CreateReportViolationModal.css';
import { useToast } from '../../contexts/ToastContext';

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
            <span className="crvm-target-subtitle">Submit community incident or policy infraction for review</span>
          </div>
          <button type="button" className="crvm-close-btn" onClick={onClose} aria-label="Close">
            <svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" strokeWidth="2" fill="none">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          </button>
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
                'Submit Report'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default CreateReportViolationModal;
