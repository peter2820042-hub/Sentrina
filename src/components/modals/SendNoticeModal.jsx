import React, { useState } from 'react';
import './SendNoticeModal.css';
import { useToast } from '../../contexts/ToastContext';

export default function SendNoticeModal({
  show,
  onClose,
  uniqueBlocks = [],
  residents = [],
  onSuccess
}) {
  const { showToast } = useToast();
  const [sendToAll, setSendToAll] = useState(false);
  const [block, setBlock] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!show) return null;

  const filteredResidents = residents.filter(r => !block || String(r.block) === String(block));

  const handleBlockChange = (selectedBlock) => {
    setBlock(selectedBlock);
    setLotNumber('');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) {
      showToast('Please enter both title and message.', 'warning');
      return;
    }

    if (!sendToAll && (!block || !lotNumber)) {
      showToast('Please select a block and lot or choose "Broadcast to all homeowners".', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      const payload = {
        title: title.trim(),
        message: message.trim(),
        send_to_all: sendToAll,
        ...(sendToAll ? {} : { block: String(block), lot_number: String(lotNumber) })
      };

      const res = await fetch('/api/notifications/send-notice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to dispatch notice');

      showToast(data.message || 'Community notice dispatched successfully!', 'success');
      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="sn-modal-overlay" onClick={onClose}>
      <div className="sn-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="sn-modal-header">
          <span className="sn-header-eyebrow">Community Advisory</span>
          <h2 className="sn-modal-title">Broadcast / Send Notice</h2>
          <p className="sn-modal-subtitle">Dispatch announcements, urgent alerts, or direct memos to homeowners.</p>
          <button type="button" className="sn-close-btn" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="sn-modal-form">
            {/* Broadcast Checkbox Toggle */}
            <div
              className="sn-broadcast-box"
              onClick={() => setSendToAll(!sendToAll)}
            >
              <label className="sn-broadcast-label" onClick={(e) => e.stopPropagation()}>
                <input
                  type="checkbox"
                  className="sn-checkbox"
                  checked={sendToAll}
                  onChange={(e) => setSendToAll(e.target.checked)}
                />
                <div className="sn-broadcast-info">
                  <span className="sn-broadcast-title">Broadcast to all homeowners</span>
                  <span className="sn-broadcast-desc">Send simultaneously to the entire Sentrina subdivision</span>
                </div>
              </label>
            </div>

            {/* Specific Recipient Target */}
            {!sendToAll && (
              <div className="sn-form-row">
                <div className="sn-form-group">
                  <label className="sn-label">
                    Block <span className="req">*</span>
                  </label>
                  <select
                    className="sn-select"
                    value={block}
                    onChange={(e) => handleBlockChange(e.target.value)}
                    required={!sendToAll}
                  >
                    <option value="">Select Block</option>
                    {uniqueBlocks.map(b => (
                      <option key={b} value={b}>Block {b}</option>
                    ))}
                  </select>
                </div>

                <div className="sn-form-group">
                  <label className="sn-label">
                    Lot &amp; Resident <span className="req">*</span>
                  </label>
                  <select
                    className="sn-select"
                    value={lotNumber}
                    onChange={(e) => setLotNumber(e.target.value)}
                    disabled={!block}
                    required={!sendToAll}
                  >
                    <option value="">Select Lot</option>
                    {filteredResidents.map(r => (
                      <option key={r.id || `${r.block}-${r.lotNumber}`} value={r.lotNumber}>
                        Lot {r.lotNumber} - {r.residentName || `${r.firstName || ''} ${r.lastName || ''}`.trim()}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {/* Notice Title */}
            <div className="sn-form-group">
              <label className="sn-label">
                Notice Title <span className="req">*</span>
              </label>
              <input
                type="text"
                className="sn-input"
                placeholder="e.g. Scheduled Water Maintenance / Final Reminder"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </div>

            {/* Message Details */}
            <div className="sn-form-group">
              <label className="sn-label">
                Message Details <span className="req">*</span>
              </label>
              <textarea
                className="sn-textarea"
                rows={4}
                placeholder="Write the notice details or advisory for the resident(s)..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                required
              />
            </div>
          </div>

          {/* Footer Actions */}
          <div className="sn-modal-footer">
            <button
              type="button"
              className="sn-btn-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="sn-btn-submit"
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Sending...' : sendToAll ? 'Broadcast to All' : 'Send Notice'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
