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
  const [countdown, setCountdown] = useState(30);
  const statusRef = useRef(status);
  const pollTimerRef = useRef(null);
  const timeoutTimerRef = useRef(null);
  const countdownTimerRef = useRef(null);

  const redirectToPayment = useCallback(() => {
    if (pollTimerRef.current) clearInterval(pollTimerRef.current);
    if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    sessionStorage.setItem('lastPath', '/payment');
    navigate('/payment');
  }, [navigate]);

  useEffect(() => {
    if (status === 'success') {
      setCountdown(30);
      countdownTimerRef.current = setInterval(() => {
        setCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(countdownTimerRef.current);
            redirectToPayment();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [status, redirectToPayment]);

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
          let paymentInfo = {};
          if (dbResponse.ok) {
            paymentInfo = await dbResponse.json();
          }

          // Try fetching expanded list to get accurate billReference and item info
          try {
            const listRes = await fetch('/api/payments?limit=200');
            if (listRes.ok) {
              const listData = await listRes.json();
              const expandedList = Array.isArray(listData?.data) ? listData.data : [];
              const matchedItem = expandedList.find(p => String(p.paymentId || p.id) === String(paymentId));
              if (matchedItem) {
                paymentInfo = {
                  ...paymentInfo,
                  ...matchedItem,
                  billReference: matchedItem.itemReference || matchedItem.billReference,
                  billType: matchedItem.billType || paymentInfo.billType,
                  amount: matchedItem.totalAmount || matchedItem.grossAmount || paymentInfo.grossAmount || paymentInfo.amount,
                  residentName: matchedItem.residentName || paymentInfo.residentName,
                  block: matchedItem.block || paymentInfo.block,
                  lotNumber: matchedItem.lotNumber || paymentInfo.lotNumber,
                  paymongoPaymentId: matchedItem.paymongoPaymentId || paymentInfo.paymongoPaymentId,
                  paymongoCheckoutSessionId: matchedItem.paymongoCheckoutSessionId || paymentInfo.paymongoCheckoutSessionId
                };
              }
            }
          } catch (e) {
            console.error('Error fetching expanded payment item:', e);
          }

          setPaymentDetails({ ...paymentInfo, itemCount: data.itemCount });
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
    <div 
      className="pv-page" 
      onClick={() => {
        if (status === 'success') {
          redirectToPayment();
        }
      }}
      style={{ cursor: status === 'success' ? 'pointer' : 'default' }}
    >
      <div className="pv-card" onClick={(e) => e.stopPropagation()} style={{ cursor: 'default' }}>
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
            <div className="vpm-header" style={{ marginBottom: '16px' }}>
              <div className="vpm-icon-circle" style={{ backgroundColor: '#16a34a', width: '56px', height: '56px', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '50%' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="#ffffff" strokeWidth="3" width="28" height="28">
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h2 className="vpm-title" style={{ fontSize: '20px', fontWeight: '800', color: '#0f172a', margin: '0 0 6px' }}>Payment Successful!</h2>
              <p className="vpm-subtitle" style={{ fontSize: '13px', color: '#64748b', margin: 0, lineHeight: 1.5 }}>
                Your payment has been received and your bills have been updated.
              </p>
            </div>

            <div className="vpm-receipt-box" style={{ textAlign: 'left', background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <div className="vpm-row vpm-row-stack">
                <span className="vpm-label" style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>Payment Reference</span>
                <span className="vpm-value vpm-mono" style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: '700', color: '#0f172a', background: '#e2e8f0', padding: '3px 8px', borderRadius: '4px' }}>
                  {(() => {
                    const raw = paymentDetails.paymongoReferenceNumber || paymentDetails.paymentReference || paymentDetails.id || paymentId;
                    const cleaned = String(raw).replace(/^P\s*-\s*/i, '').replace(/-[BV]-.*$/i, '').trim();
                    return `P - ${cleaned.padStart(2, '0')}`;
                  })()}
                </span>
              </div>

              {(paymentDetails.billReference || paymentDetails.itemReference) && (
                <div className="vpm-row vpm-row-stack">
                  <span className="vpm-label" style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>Bill / Notice Reference</span>
                  <span className="vpm-value vpm-mono" style={{ fontFamily: 'monospace', fontSize: '12px', fontWeight: '700', color: '#0284c7', background: '#e0f2fe', padding: '3px 8px', borderRadius: '4px' }}>
                    {paymentDetails.billReference || paymentDetails.itemReference}
                  </span>
                </div>
              )}

              {(paymentDetails.paymongoPaymentId || paymentDetails.paymongoCheckoutSessionId) && (
                <div className="vpm-row vpm-row-stack">
                  <span className="vpm-label" style={{ fontSize: '11px', color: '#64748b', fontWeight: '600' }}>PayMongo Transaction ID</span>
                  <span className="vpm-value vpm-mono" style={{ fontFamily: 'monospace', fontSize: '11px', fontWeight: '600', color: '#0f172a', background: '#f1f5f9', padding: '3px 8px', borderRadius: '4px', wordBreak: 'break-all' }}>
                    {paymentDetails.paymongoPaymentId || paymentDetails.paymongoCheckoutSessionId}
                  </span>
                </div>
              )}

              <div className="vpm-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="vpm-label" style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Amount Paid</span>
                <span className="vpm-value vpm-amount" style={{ fontSize: '15px', fontWeight: '800', color: '#16a34a' }}>
                  {formatCurrency(paymentDetails.amount)}
                </span>
              </div>

              <div className="vpm-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="vpm-label" style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Payment Method</span>
                <span className="vpm-value" style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                  {paymentDetails.paymentMethod || 'GCash (PayMongo)'}
                </span>
              </div>

              <div className="vpm-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="vpm-label" style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Payment Date</span>
                <span className="vpm-value" style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                  {formatDate(paymentDetails.approvedDate || paymentDetails.paymentDate || new Date())}
                </span>
              </div>

              <div className="vpm-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="vpm-label" style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Status</span>
                <span className="vpm-value vpm-status-text" style={{ fontSize: '11px', fontWeight: '800', color: '#16a34a', background: '#dcfce7', padding: '2px 8px', borderRadius: '12px', border: '1px solid #bbf7d0' }}>
                  {(paymentDetails.status || 'PAID').toUpperCase()}
                </span>
              </div>

              {/* Payer Information */}
              <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />
              <div style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                Payer Information
              </div>

              <div className="vpm-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="vpm-label" style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Resident Name</span>
                <span className="vpm-value" style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                  {paymentDetails.residentName || user?.fullName || 'Resident'}
                </span>
              </div>

              <div className="vpm-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span className="vpm-label" style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Block / Lot</span>
                <span className="vpm-value" style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                  {paymentDetails.block && paymentDetails.lotNumber
                    ? `Block ${paymentDetails.block}, Lot ${paymentDetails.lotNumber}`
                    : (paymentDetails.lotNumber ? `Lot ${paymentDetails.lotNumber}` : (user?.lotNumber ? `Lot ${user.lotNumber}` : '-'))}
                </span>
              </div>

              {paymentDetails.billType && (
                <>
                  <div style={{ height: '1px', background: '#e2e8f0', margin: '4px 0' }} />
                  <div style={{ fontSize: '10px', fontWeight: '700', color: '#94a3b8', textTransform: 'uppercase', letterSpacing: '0.6px' }}>
                    Bill Details
                  </div>
                  <div className="vpm-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <span className="vpm-label" style={{ fontSize: '12px', color: '#64748b', fontWeight: '500' }}>Bill Type</span>
                    <span className="vpm-value" style={{ fontSize: '12px', fontWeight: '600', color: '#0f172a' }}>
                      {paymentDetails.billType} {paymentDetails.billingPeriod ? `(${paymentDetails.billingPeriod})` : ''}
                    </span>
                  </div>
                </>
              )}
            </div>

            <div style={{ marginTop: '16px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}>
              <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#e2e8f0', color: '#0f172a', padding: '6px 14px', borderRadius: '20px', fontSize: '12px', fontWeight: '700' }}>
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="14" height="14">
                  <circle cx="12" cy="12" r="10" />
                  <polyline points="12 6 12 12 16 14" />
                </svg>
                <span>Returning to Payment page in {countdown}s</span>
              </div>
              <span style={{ fontSize: '11px', color: '#94a3b8' }}>
                (or click anywhere outside to return immediately)
              </span>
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
              <button 
                className="pv-btn-outline" 
                onClick={() => {
                  if (pollTimerRef.current) clearInterval(pollTimerRef.current);
                  if (timeoutTimerRef.current) clearTimeout(timeoutTimerRef.current);
                  sessionStorage.setItem('lastPath', '/payment-history');
                  navigate('/payment-history');
                }}
              >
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
