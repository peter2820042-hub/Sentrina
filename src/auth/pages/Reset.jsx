import { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import './Login.css';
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
        <div className="auth-header">
          <h2>
            {loading
              ? 'Verifying...'
              : success
              ? 'Password Reset'
              : 'Reset Failed'}
          </h2>
          <p className="auth-subtitle">
            {loading
              ? 'Verifying token...'
              : success
              ? 'Your password has been updated'
              : 'Link invalid or expired'}
          </p>
        </div>

        {loading && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <p style={{ color: '#64748b', fontSize: '0.85rem' }}>
              Processing reset request...
            </p>
          </div>
        )}

        {!loading && success && (
          <div className="auth-flow-completed">
            <div className="auth-success-card">
              <p style={{ margin: 0, fontSize: '0.85rem' }}>
                Check your registered email for your new password.
              </p>
            </div>

            <button
              type="button"
              className="auth-submit-btn"
              onClick={() => navigate('/login')}
            >
              Proceed to Login
            </button>
          </div>
        )}

        {!loading && error && (
          <div className="auth-flow-completed">
            <div className="auth-error-card">
              <p style={{ margin: 0, fontSize: '0.85rem' }}>{error}</p>
            </div>

            <Link
              to="/forgot-password"
              className="auth-submit-btn"
              style={{ textDecoration: 'none', textAlign: 'center' }}
            >
              Request New Link
            </Link>

            <div className="auth-footer-action" style={{ marginTop: '10px' }}>
              <Link to="/login" className="auth-secondary-btn">
                Back to Login
              </Link>
            </div>
          </div>
        )}
      </div>
    </AuthWrapper>
  );
}

export default Reset;
