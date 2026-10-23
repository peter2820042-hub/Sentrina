import React, { useState, useEffect, useCallback } from 'react';
import './ChangeProfileModal.css';

function ChangeProfileModal({
  show,
  formData = {},
  onClose,
  onSubmit,
  onFieldChange,
  saving = false,
  fields = [],
  modalTitle = 'Change Profile',
  errors = {}
}) {
  const [isDirty, setIsDirty] = useState(false);

  useEffect(() => {
    if (show) {
      setIsDirty(false);
    }
  }, [show]);

  const handleChange = useCallback((e) => {
    setIsDirty(true);
    onFieldChange(e);
  }, [onFieldChange]);

  const handleOverlayClick = useCallback(() => {
    if (isDirty) {
      const confirmed = window.confirm('You have unsaved changes. Are you sure you want to close?');
      if (!confirmed) return;
    }
    onClose();
  }, [isDirty, onClose]);

  const handleEscape = useCallback(() => {
    handleOverlayClick();
  }, [handleOverlayClick]);

  useEffect(() => {
    if (!show) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') handleEscape();
    };
    document.addEventListener('keydown', handleKeyDown);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [show, handleEscape]);

  if (!show) return null;

  const renderField = (field) => {
    const commonProps = {
      id: field.name,
      name: field.name,
      value: formData[field.name] || '',
      onChange: handleChange,
      placeholder: field.placeholder,
      required: field.required,
    };

    if (field.type === 'select' && field.options) {
      return (
        <select {...commonProps}>
          <option value="">{field.placeholder || 'Select...'}</option>
          {field.options.map((opt) => (
            <option key={opt.value || opt} value={opt.value || opt}>
              {opt.label || opt}
            </option>
          ))}
        </select>
      );
    }

    if (field.type === 'textarea') {
      return <textarea {...commonProps} rows={field.rows || 3} />;
    }

    return <input type={field.type || 'text'} {...commonProps} />;
  };

  return (
    <div className="ap-modal-overlay" onClick={handleOverlayClick} role="presentation">
      <div
        className="ap-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="ap-modal-title"
      >
        <div className="ap-modal-header">
          <div className="ap-header-title-wrap">
            <h3 className="ap-modal-title" id="ap-modal-title">{modalTitle}</h3>
            <span className="ap-header-subtitle">Update your personal and contact details</span>
          </div>
          <button
            type="button"
            className="ap-close-btn"
            onClick={onClose}
            aria-label="Close modal"
          >
            <svg viewBox="0 0 24 24" width="16" height="16" stroke="currentColor" strokeWidth="2.5" fill="none">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        <form className="ap-modal-form" onSubmit={onSubmit}>
          <div className="ap-form-body">
            <div className="ap-form-row">
            {fields.map((field) => (
              <div className="ap-form-group" key={field.name}>
                <label htmlFor={field.name}>
                  {field.label}
                  {field.required && <span className="required">*</span>}
                </label>
                {renderField(field)}
                
                {errors[field.name] && (
                  <span className="ap-field-error">{errors[field.name]}</span>
                )}
              </div>
            ))}
            </div>
          </div>

          <div className="ap-modal-actions">
            <button type="button" className="ap-cancel-btn" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="ap-submit-btn" disabled={saving}>
              {saving ? (
                <span className="ap-spinner-container">
                  <span className="ap-spinner"></span>
                  Saving...
                </span>
              ) : (
                'Save Changes'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// =============================================================
// ChangeStaffModal
// =============================================================

export default ChangeProfileModal;
export { ChangeProfileModal };
