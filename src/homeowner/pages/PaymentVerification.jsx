import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import './PaymentVerification.css';

function PaymentVerification({ user }) {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const [status, setStatus] = useState('verifying');
  const [message, setMessage] = useState('');
  const [paymentDetails, setPaymentDetails] = useState(null);
  const [retryCount, setRetryCount] = useState(0);
  const statusRef = useRef(status);
  const pollTimerRef = useRef(null);
  const timeoutTimerRef = useRef(null);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  const checkPaymentStatus = useCallback(async () => {
    try {
      console.log('[PaymentVerification] Checking payment status for:', paymentId);
      const response = await fetch(`/api/payments/${paymentId}/verify-paymongo`, { method: 'POST' });
      const data = await response.json();
      console.log('[PaymentVerification] Payment verification response:', response.status, data);

      if (response.ok) {
        if (data.status === 'paid') {
          setStatus('success');
          setMessage('Payment received! Your transaction has been recorded successfully.');

          const dbResponse = await fetch(`/api/payments/${paymentId}`);
          if (dbResponse.ok) {
            const paymentInfo = await dbResponse.json();
            setPaymentDetails({ ...paymentInfo, itemCount: data.itemCount });
          }
        } else if (data.status === 'rejected') {
          setStatus('error');
          setMessage('Payment was rejected. Please contact the admin office.');
        } else {
          setStatus('verifying');
          setMessage('Verifying your payment with PayMongo...');
        }
      } else {
        setStatus('error');
        setMessage(data.error || 'Failed to verify payment.');
      }
    } catch (error) {
      console.error('Error checking payment status:', error);
      setStatus('error');
      setMessage('Unable to connect to server. Please try again.');
    }
  }, [paymentId]);

  useEffect(() => {
    if (!paymentId) {
      setStatus('error');
      setMessage('No payment ID provided.');
      return;
    }

    checkPaymentStatus();
    pollTimerRef.current = setInterval(checkPaymentStatus, 3000);

    timeoutTimerRef.current = setTimeout(() => {
      if (statusRef.current !== 'success') {
        setStatus('error');
        setMessage('Verification timeout. Please check your payment history or try again.');
      }
    }, 30000);

    return () => {
      clearInterval(pollTimerRef.current);
      clearTimeout(timeoutTimerRef.current);
    };
  }, [paymentId, checkPaymentStatus, retryCount]);

  const handleRetry = () => {
    setStatus('verifying');
    setMessage('Retrying verification...');
    setRetryCount(prev => prev + 1);
  };

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-PH', {
      style: 'currency',
      currency: 'PHP'
    }).format(amount || 0);
  };

  const formatDate = (dateString) => {
    if (!dateString) return '-';
    return new Date(dateString).toLocaleDateString('en-PH', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div className="pv-page">
      <div className="pv-card">
        {status === 'verifying' && (
          <>
            <div className="pv-icon-wrap">
              <div className="pv-spinner"></div>
            </div>
            <h2 className="pv-title">Verifying Payment</h2>
            <p className="pv-message">{message}</p>
            <p className="pv-hint">Please wait while we confirm your payment with PayMongo. This may take a few moments.</p>
          </>
        )}

        {status === 'success' && paymentDetails && (
          <>
            <div className="pv-icon-wrap pv-icon-success">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <h2 className="pv-title">Payment Successful!</h2>
            <p className="pv-message">Payment received! Your transaction has been recorded successfully.</p>

            <div className="pv-details-card">
              <div className="pv-detail-row">
                <span className="pv-label">Transaction / Payment ID</span>
                <span className="pv-value">#{paymentId}</span>
              </div>
              <div className="pv-detail-row">
                <span className="pv-label">Amount Paid</span>
                <span className="pv-value pv-highlight">{formatCurrency(paymentDetails.amount)}</span>
              </div>
              <div className="pv-detail-row">
                <span className="pv-label">Payment Method</span>
                <span className="pv-value">GCash (PayMongo)</span>
              </div>
              <div className="pv-detail-row">
                <span className="pv-label">Verified Date</span>
                <span className="pv-value">{formatDate(paymentDetails.approvedDate || paymentDetails.paymentDate)}</span>
              </div>
              {paymentDetails.itemCount !== undefined && (
                <div className="pv-detail-row">
                  <span className="pv-label">Bills Paid</span>
                  <span className="pv-value pv-highlight">{paymentDetails.itemCount} bill{paymentDetails.itemCount !== 1 ? 's' : ''}</span>
                </div>
              )}
            </div>

            <div className="pv-actions">
              <button className="pv-btn-primary" onClick={() => navigate('/history')}>
                View Payment History
              </button>
              <button className="pv-btn-outline" onClick={() => navigate('/payment')}>
                Back to Pay Bills
              </button>
            </div>
          </>
        )}

        {status === 'error' && (
          <>
            <div className="pv-icon-wrap pv-icon-error">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <circle cx="12" cy="12" r="10" />
                <line x1="15" y1="9" x2="9" y2="15" />
                <line x1="9" y1="9" x2="15" y2="15" />
              </svg>
            </div>
            <h2 className="pv-title">Payment Verification Failed</h2>
            <p className="pv-message">{message}</p>
            <div className="pv-actions">
              <button className="pv-btn-primary" onClick={handleRetry}>
                Retry Verification
              </button>
              <button className="pv-btn-outline" onClick={() => navigate('/history')}>
                View Payment History
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default PaymentVerification;
