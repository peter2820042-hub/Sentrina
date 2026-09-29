import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import './Signup.css';
import { useToast } from '../../contexts/ToastContext';
import AuthWrapper from './AuthWrapper';

function Signup() {
  const navigate = useNavigate();
  const { showToast, dismissToast } = useToast();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [block, setBlock] = useState('');
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [blockLotError, setBlockLotError] = useState('');
  const [isLotAvailable, setIsLotAvailable] = useState(false);
  const [checkingAvailability, setCheckingAvailability] = useState(false);

  const generatePassword = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789';
    let pwd = '';
    for (let i = 0; i < 10; i++) {
      pwd += chars[Math.floor(Math.random() * chars.length)];
    }
    return pwd;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (blockLotError) {
      console.log('[Signin] blockLotError prevent submit', blockLotError);
      showToast('error', blockLotError, { key: 'signin-error' });
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const generatedUsername = `${firstName.trim().replace(/\s+/g, '')}${lastName.trim().replace(/\s+/g, '')}`;

    try {
      setLoading(true);
      console.log('[Signin] submitting', { fullName, generatedUsername, lotNumber, block, email });
      const response = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          username: generatedUsername,
          password: generatePassword(),
          role: 'homeowner',
          full_name: fullName.trim(),
          lot_number: lotNumber,
          block: block,
          email,
        }),
      });

      const data = await response.json();
      console.log('[Signin] response status/data', response.status, data);

      if (response.ok) {
        console.log('[Signin] success toast');
        showToast(
          'success',
          'Registration submitted. Please wait for admin approval before logging in.',
          {
            title: 'Request Sent',
            duration: 5000,
          }
        );
        setFirstName('');
        setLastName('');
        setLotNumber('');
        setBlock('');
        setEmail('');
        setBlockLotError('');
        setIsLotAvailable(false);
        setTimeout(() => navigate('/login'), 3500);
      } else {
        console.log('[Signin] error toast', data.error);
        showToast(
          'error',
          data.error || 'Registration failed. Please try again.',
          { key: 'signin-error' }
        );
      }
    } catch (err) {
      console.log('[Signin] catch error', err);
      showToast(
        'error',
        'Cannot connect to server. Make sure server is running.',
        { key: 'signin-error' }
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (blockLotError) {
      showToast('error', blockLotError, { key: 'block-lot' });
      dismissToast('block-lot-available');
    } else {
      dismissToast('block-lot');
    }
  }, [blockLotError, showToast, dismissToast]);

  useEffect(() => {
    const checkAvailability = async () => {
      if (!block || !lotNumber) {
        setBlockLotError('');
        setIsLotAvailable(false);
        return;
      }

      setCheckingAvailability(true);
      try {
        const response = await fetch(
          `/api/check-block-lot?block=${encodeURIComponent(
            block
          )}&lot_number=${encodeURIComponent(lotNumber)}`
        );
        const data = await response.json();
        if (!data.available) {
          setBlockLotError(data.message);
          setIsLotAvailable(false);
        } else {
          setBlockLotError('');
          setIsLotAvailable(true);
          showToast(
            'success',
            `Block ${block}, Lot ${lotNumber} is available`,
            { key: 'block-lot-available', duration: 3000 }
          );
        }
      } catch {
        setBlockLotError('');
        setIsLotAvailable(false);
      } finally {
        setCheckingAvailability(false);
      }
    };

    const timer = setTimeout(checkAvailability, 500);
    return () => clearTimeout(timer);
  }, [block, lotNumber]);

  return (
    <AuthWrapper className="signup-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>Sign Up</h2>
          <p className="auth-subtitle">Enter your resident details</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="signin-form-row">
            <div className="auth-field-group">
              <label htmlFor="firstName">First Name</label>
              <div className="auth-input-wrapper">
                <input
                  type="text"
                  id="firstName"
                  value={firstName}
                  onChange={(e) => {
                    setFirstName(e.target.value);
                    setBlockLotError('');
                  }}
                  placeholder="Juan"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="lastName">Last Name</label>
              <div className="auth-input-wrapper">
                <input
                  type="text"
                  id="lastName"
                  value={lastName}
                  onChange={(e) => {
                    setLastName(e.target.value);
                    setBlockLotError('');
                  }}
                  placeholder="Dela Cruz"
                  required
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          <div className="signin-form-row">
            <div className="auth-field-group">
              <label htmlFor="block">Block</label>
              <div className="auth-input-wrapper">
                <input
                  type="text"
                  id="block"
                  value={block}
                  onChange={(e) => {
                    setBlock(e.target.value);
                    setBlockLotError('');
                  }}
                  placeholder="01"
                  required
                  disabled={loading}
                />
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="lotNumber">Lot</label>
              <div className="auth-input-wrapper">
                <input
                  type="text"
                  id="lotNumber"
                  value={lotNumber}
                  onChange={(e) => {
                    setLotNumber(e.target.value);
                    setBlockLotError('');
                  }}
                  placeholder="12"
                  required
                  disabled={loading}
                />
              </div>
            </div>
          </div>

          <div className="auth-field-group">
            <label htmlFor="email">Email</label>
            <div className="auth-input-wrapper">
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setBlockLotError('');
                }}
                placeholder="name@example.com"
                required
                disabled={loading}
              />
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || !!blockLotError || checkingAvailability}
          >
            {loading ? (
              <>
                <Loader2 size={16} className="auth-spinner" />
                <span>Signing up...</span>
              </>
            ) : (
              <span>Sign Up</span>
            )}
          </button>
        </form>

        <div className="auth-divider">
          <span>Already have an account?</span>
        </div>

        <div className="auth-footer-action">
          <Link to="/login" className="auth-secondary-btn">
            Log In
          </Link>
        </div>
      </div>
    </AuthWrapper>
  );
}

export default Signup;
