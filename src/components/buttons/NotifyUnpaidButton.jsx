import React, { useState } from 'react';
import { useToast } from '../../contexts/ToastContext';
import ConfirmDialog from '../shared/ConfirmDialog';
import './NotifyUnpaidButton.css';

export default function NotifyUnpaidButton({ onCompleted, className = '' }) {
  const [isNotifying, setIsNotifying] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const { showToast } = useToast();

  const handleConfirmSend = async () => {
    try {
      setIsNotifying(true);
      const token = sessionStorage.getItem('jwt_token') || localStorage.getItem('token') || sessionStorage.getItem('token');

      const response = await fetch('/api/bills/notify-all-unpaid', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {})
        }
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Server error while sending notifications.');
      }

      showToast('success', data.message || `Notified ${data.notifiedCount} resident(s).`);
      setShowConfirm(false);
      if (onCompleted) onCompleted(data);
    } catch (err) {
      console.error('Notify Error:', err);
      showToast('error', err.message || 'Failed to dispatch payment reminders.');
    } finally {
      setIsNotifying(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setShowConfirm(true)}
        disabled={isNotifying}
        className={`btn-notify-unpaid ${className}`}
        title="Broadcast payment reminder notice to all homeowners with unpaid dues"
      >
        {isNotifying ? (
          <>
            <span className="notify-spinner"></span>
            <span>Broadcasting...</span>
          </>
        ) : (
          <span>Notify All Unpaid</span>
        )}
      </button>

      <ConfirmDialog
        show={showConfirm}
        title="Broadcast Reminders"
        message="Notify all homeowners with unpaid dues?"
        confirmText="Confirm"
        cancelText="Cancel"
        confirmVariant="primary"
        loading={isNotifying}
        onConfirm={handleConfirmSend}
        onCancel={() => {
          if (!isNotifying) setShowConfirm(false);
        }}
      />
    </>
  );
}

