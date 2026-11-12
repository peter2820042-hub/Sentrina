import React, { useEffect, useMemo, useState } from 'react';
import './CreateHomeownerModal.css';
import { RESIDENTIAL_BLOCKS, getLotsForBlock } from '../../constants/subdivisionLots';

function CreateHomeownerModal({ 
  show, 
  formData, 
  onInputChange, 
  onSubmit, 
  onClose, 
  loading = false 
}) {
  const [occupiedLots, setOccupiedLots] = useState(new Set());
  const [loadingOccupiedLots, setLoadingOccupiedLots] = useState(false);
  const [occupiedLotsError, setOccupiedLotsError] = useState('');

  const availableLots = useMemo(() => {
    return getLotsForBlock(formData.block).filter((lot) => !occupiedLots.has(lot));
  }, [formData.block, occupiedLots]);

  useEffect(() => {
    if (!show || !formData.block) {
      setOccupiedLots(new Set());
      setLoadingOccupiedLots(false);
      setOccupiedLotsError('');
      return;
    }

    const controller = new AbortController();
    setOccupiedLots(new Set());
    setLoadingOccupiedLots(true);
    setOccupiedLotsError('');

    const fetchOccupiedLots = async () => {
      try {
        const response = await fetch(
          `/api/check-block-lot/occupied?block=${encodeURIComponent(formData.block)}`,
          { signal: controller.signal }
        );
        if (!response.ok) {
          const error = new Error('Unable to load occupied lots.');
          error.status = response.status;
          throw error;
        }

        const data = await response.json();
        if (!Array.isArray(data.occupied)) {
          throw new Error('Invalid occupied lots response.');
        }
        setOccupiedLots(new Set(data.occupied.map(String)));
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Could not load occupied lots for homeowner form:', error);
          setOccupiedLotsError(
            error.status === 401
              ? 'The lot lookup API needs a backend restart. Restart the server, then select this block again.'
              : 'Unable to load available lots. Select a different block, then select this block to retry.'
          );
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingOccupiedLots(false);
        }
      }
    };

    fetchOccupiedLots();
    return () => controller.abort();
  }, [show, formData.block]);

  useEffect(() => {
    if (show && formData.lot_number && occupiedLots.has(String(formData.lot_number))) {
      onInputChange({ target: { name: 'lot_number', value: '' } });
    }
  }, [show, formData.lot_number, occupiedLots, onInputChange]);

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
        <form
          className="ah-modal-form"
          onSubmit={(event) => {
            if (loadingOccupiedLots || occupiedLotsError) {
              event.preventDefault();
              return;
            }
            onSubmit(event);
          }}
        >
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
              </div>
            </div>

            {/* Property Location */}
            <div className="ah-form-row">
              <div className="ah-form-group">
                <label htmlFor="block">Block <span className="required">*</span></label>
                <select
                  id="block"
                  name="block"
                  value={formData.block || ''}
                  onChange={(e) => {
                    setOccupiedLots(new Set());
                    setLoadingOccupiedLots(true);
                    setOccupiedLotsError('');
                    onInputChange(e);
                    if (formData.lot_number) {
                      onInputChange({ target: { name: 'lot_number', value: '' } });
                    }
                  }}
                  required
                >
                  <option value="">Select Block</option>
                  {RESIDENTIAL_BLOCKS.map((b) => (
                    <option key={b.block} value={b.block}>
                      Block {b.block}
                    </option>
                  ))}
                </select>
              </div>
              <div className="ah-form-group">
                <label htmlFor="lot_number">Lot <span className="required">*</span></label>
                <select
                  id="lot_number"
                  name="lot_number"
                  value={formData.lot_number || ''}
                  onChange={onInputChange}
                  disabled={!formData.block || loadingOccupiedLots || !!occupiedLotsError || availableLots.length === 0}
                  required
                >
                  <option value="">
                    {!formData.block
                      ? 'Select Block first'
                      : loadingOccupiedLots
                        ? 'Loading lots...'
                        : occupiedLotsError
                          ? 'Lots unavailable'
                          : availableLots.length === 0
                            ? 'No available lots'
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
            {occupiedLotsError && (
              <p
                role="alert"
                style={{ gridColumn: '1 / -1', margin: '-4px 0 0', color: '#b91c1c', fontSize: '12px' }}
              >
                {occupiedLotsError}
              </p>
            )}

            {/* Ownership Type (#1/#7) */}
            <div className="ah-form-row">
              <div className="ah-form-group" style={{ gridColumn: 'span 2' }}>
                <label htmlFor="property_ownership_type">Residency / Ownership Type</label>
                <select
                  id="property_ownership_type"
                  name="property_ownership_type"
                  value={formData.property_ownership_type || 'Homeowner'}
                  onChange={onInputChange}
                >
                  <option value="Homeowner">Homeowner</option>
                  <option value="Tenant">Tenant / Lessee</option>
                  <option value="Family Member">Authorized Family Member</option>
                  <option value="Caretaker">Designated Caretaker</option>
                </select>
              </div>
            </div>

          </div>

          {/* Action Buttons */}
          <div className="ah-modal-actions">
            <button type="button" className="ah-cancel-btn" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button
              type="submit"
              className="ah-submit-btn"
              disabled={loading || loadingOccupiedLots || !!occupiedLotsError}
            >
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

export default CreateHomeownerModal;
export { CreateHomeownerModal };
