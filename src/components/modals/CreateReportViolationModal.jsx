import { useToast } from '../../contexts/ToastContext';
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import './CreateReportViolationModal.css';
import { getRegisteredBlocks, getRegisteredResidentsForBlock, getResidentLot } from '../../utils/registeredResidences';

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
  const [registeredResidents, setRegisteredResidents] = useState([]);
  const [residentsLoading, setResidentsLoading] = useState(false);
  const [residentsError, setResidentsError] = useState('');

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

  useEffect(() => {
    if (!show) return undefined;

    let cancelled = false;
    const loadResidents = async () => {
      setResidentsLoading(true);
      setResidentsError('');
      try {
        const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('token') || sessionStorage.getItem('token');
        const headers = token ? { Authorization: `Bearer ${token}` } : {};
        const response = await fetch('/api/homeowners/blocks-lots', { headers });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.error || 'Failed to load registered residences.');
        }

        const residents = Array.isArray(data?.data) ? data.data : (Array.isArray(data) ? data : null);
        if (!residents) throw new Error('Registered residences returned an invalid response.');
        if (!cancelled) setRegisteredResidents(residents);
      } catch (error) {
        console.error('Error loading registered residences from database:', error);
        if (!cancelled) setResidentsError(error.message || 'Failed to load registered residences.');
      } finally {
        if (!cancelled) setResidentsLoading(false);
      }
    };

    loadResidents();
    return () => { cancelled = true; };
  }, [show]);

  // Strictly ONLY registered blocks in the database
  const registeredBlocks = useMemo(() => {
    return getRegisteredBlocks(registeredResidents);
  }, [registeredResidents]);

  // Strictly ONLY registered lots for that block in the database
  const availableLots = useMemo(() => {
    if (!formData.block) return [];
    return getRegisteredResidentsForBlock(registeredResidents, formData.block)
      .map(getResidentLot)
      .filter(Boolean)
      .sort((a, b) => Number(a) - Number(b));
  }, [registeredResidents, formData.block]);

  if (!show) return null;

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === 'block') {
      setFormData((prev) => ({ ...prev, block: value, lotNumber: '' }));
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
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

    // Prevent self-reporting
    const userBlock = String(user?.block || '').trim();
    const userLot = String(user?.lotNumber || '').trim();
    if (
      userBlock &&
      userLot &&
      String(formData.block).trim() === userBlock &&
      String(formData.lotNumber).trim() === userLot
    ) {
      showToast('error', 'Integrity Policy: You cannot file a violation report against your own registered residence.');
      return;
    }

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
      const submitted = await onSubmit(formData);
      if (!submitted) return;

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
            <h3 className="crvm-modal-title">Report a Community Infraction</h3>
            <span style={{ fontSize: '0.78rem', color: '#64748b' }}>
              Reports are verified by security patrol. Reporter identity is strictly privacy-shielded.
            </span>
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
            {/* Target Location - Strictly Database Blocks & Lots */}
            <div className="crvm-form-row">
              <div className="crvm-form-group">
                <label htmlFor="block">Block <span className="required">*</span></label>
                <select
                  id="block"
                  name="block"
                  value={formData.block}
                  onChange={handleChange}
                  required
                  disabled={residentsLoading || Boolean(residentsError)}
                >
                  <option value="">{residentsLoading ? 'Loading blocks...' : 'Select Block'}</option>
                  {registeredBlocks.map((registeredBlock) => (
                    <option key={registeredBlock} value={registeredBlock}>
                      Block {registeredBlock}
                    </option>
                  ))}
                </select>
              </div>

              <div className="crvm-form-group">
                <label htmlFor="lotNumber">Lot <span className="required">*</span></label>
                <select
                  id="lotNumber"
                  name="lotNumber"
                  value={formData.lotNumber}
                  onChange={handleChange}
                  required
                  disabled={!formData.block || residentsLoading || Boolean(residentsError) || availableLots.length === 0}
                >
                  <option value="">
                    {!formData.block
                      ? 'Select Block first'
                      : residentsLoading
                      ? 'Loading lots...'
                      : residentsError
                      ? 'Unable to load lots'
                      : availableLots.length === 0
                      ? 'No registered lots available'
                      : 'Select Lot'}
                  </option>
                  {availableLots.map((lot) => (
                    <option key={lot} value={lot}>
                      Lot {lot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            {residentsError && (
              <div
                className="crvm-residents-error"
                role="alert"
                style={{ color: '#b91c1c', fontSize: '12px', padding: '8px 10px', background: '#fef2f2', borderRadius: '4px' }}
              >
                {residentsError}
              </div>
            )}

            {/* Violation Details */}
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
              </div>

              <div className="crvm-form-group">
                <label htmlFor="incidentDate">Date of Incident <span className="required">*</span></label>
                <input
                  id="incidentDate"
                  name="incidentDate"
                  type="date"
                  value={formData.incidentDate}
                  onChange={handleChange}
                  max={new Date().toISOString().split('T')[0]}
                  required
                />
              </div>
            </div>

            {/* Picture Attachment */}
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
            </div>

            {/* Description Textarea */}
            <div className="crvm-form-group">
              <label htmlFor="description">Description <span className="required">*</span></label>
              <textarea
                id="description"
                name="description"
                value={formData.description}
                onChange={handleChange}
                rows="3"
                placeholder="Enter objective details (e.g. description of incident, exact location)..."
                required
              />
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
export { CreateReportViolationModal };
