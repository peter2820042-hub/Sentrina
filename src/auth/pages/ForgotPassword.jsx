import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import './Login.css';
import { useToast } from '../../contexts/ToastContext';
import AuthWrapper from './AuthWrapper';

function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);

    try {
      const response = await fetch('/api/password-reset/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      const data = await response.json();

      if (response.ok) {
        setSent(true);
        showToast(
          'success',
          data.message || 'If an account exists, a reset link was sent.'
        );
      } else {
        showToast('error', data.error || 'Something went wrong');
      }
    } catch {
      showToast('error', 'Cannot connect to server. Make sure the server is running.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthWrapper>
      <div className="auth-card">
        <div className="auth-header">
          <h2>{sent ? 'Check Email' : 'Forgot Password'}</h2>
          <p className="auth-subtitle">
            {sent
              ? `Reset link sent to ${email}`
              : 'Enter your email to receive a reset link'}
          </p>
        </div>

        {sent ? (
          <div className="auth-flow-completed">
            <div className="auth-success-card">
              <p>
                Please check your inbox or spam folder for the password reset link.
              </p>
            </div>

            <div className="auth-field-group">
              <Link to="/login" className="auth-submit-btn" style={{ textDecoration: 'none', textAlign: 'center' }}>
                Back to Login
              </Link>
            </div>

            <div className="auth-footer-action" style={{ marginTop: '14px' }}>
              <button
                type="button"
                onClick={() => setSent(false)}
                className="auth-secondary-btn"
                style={{ cursor: 'pointer' }}
              >
                Try another email
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            <div className="auth-field-group">
              <label htmlFor="email">Email</label>
              <div className="auth-input-wrapper">
                <input
                  type="email"
                  id="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@example.com"
                  required
                  autoComplete="email"
                  disabled={loading}
                />
              </div>
            </div>

            <button type="submit" className="auth-submit-btn" disabled={loading}>
              {loading ? (
                <>
                  <Loader2 size={16} className="auth-spinner" />
                  <span>Sending...</span>
                </>
              ) : (
                <span>Send</span>
              )}
            </button>

          </form>
        )}
      </div>
    </AuthWrapper>
  );
}

export default ForgotPassword;
