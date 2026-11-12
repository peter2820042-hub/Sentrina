import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2, CheckCircle2 } from 'lucide-react';
import './Login.css';
import './Reset.css';
import { useToast } from '../../contexts/ToastContext';
import AuthWrapper from './AuthWrapper';

function Reset() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState('');

  const hasRun = useRef(false);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    const token = new URLSearchParams(window.location.search).get('token');

    if (!token) {
      navigate('/forgot-password');
      return;
    }

    const resetPassword = async () => {
      setLoading(true);
      try {
        const response = await fetch('/api/password-reset/reset-password', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ token }),
        });

        const data = await response.json();

        if (response.ok) {
          setSuccess(true);
          showToast(
            'success',
            data.message || 'Password has been reset. A new password was sent to your email.'
          );
        } else {
          setError(data.error || 'The reset link is invalid or expired.');
          showToast('error', data.error || 'Invalid or expired link');
        }
      } catch {
        setError('Cannot connect to server. Make sure server is running.');
      } finally {
        setLoading(false);
      }
    };

    resetPassword();
  }, [navigate, showToast]);

  return (
    <AuthWrapper>
      <div className="auth-card">
        {!success && !error && (
          <div className="reset-flow">
            <div className="auth-header">
              <h2>Verifying...</h2>
              <p className="auth-subtitle">Verifying token...</p>
            </div>
            <div style={{ textAlign: 'center', padding: '20px 0' }}>
              <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
                Processing reset request...
              </p>
            </div>
          </div>
        )}

        {success && (
          <div className="reset-flow">
            <div className="reset-icon">
              <CheckCircle2 size={32} />
            </div>
            <div className="auth-header">
              <h2>Password Reset</h2>
              <p className="auth-subtitle">Your password has been updated</p>
            </div>
            <p style={{ color: '#475569', fontSize: '0.85rem', margin: 0 }}>
              Check your registered email for your new password.
            </p>

            <div className="reset-actions">
              <Link to="/login" className="auth-secondary-btn">Back</Link>
              <button
                type="button"
                className="auth-submit-btn"
                onClick={() => navigate('/login')}
              >
                Proceed to Login
              </button>
            </div>
          </div>
        )}

        {error && !success && (
          <div className="reset-flow">
            <div className="auth-header">
              <h2 style={{ color: '#dc2626' }}>Reset Failed</h2>
              <p className="auth-subtitle">{error}</p>
            </div>

            <div className="reset-actions">
              <Link
                to="/forgot-password"
                className="auth-submit-btn"
                style={{ textDecoration: 'none', textAlign: 'center', background: '#ffffff', color: '#dc2626', border: '1px solid #fecaca' }}
              >
                Request New Link
              </Link>
            </div>

            <div style={{ marginTop: '14px' }}>
              <Link to="/login" className="auth-secondary-btn">Back to Login</Link>
            </div>
          </div>
        )}
      </div>
    </AuthWrapper>
  );
}

export default Reset;
