import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Upload, FileCheck2, X } from 'lucide-react';
import './Signup.css';
import { useToast } from '../../contexts/ToastContext';
import AuthWrapper from './AuthWrapper';
import { RESIDENTIAL_BLOCKS, getLotsForBlock } from '../../constants/subdivisionLots';

function Signup() {
  const navigate = useNavigate();
  const { showToast, dismissToast } = useToast();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [lotNumber, setLotNumber] = useState('');
  const [block, setBlock] = useState('');
  const [email, setEmail] = useState('');
  const [propertyOwnershipType, setPropertyOwnershipType] = useState('Homeowner');
  const [proofDocument, setProofDocument] = useState('');
  const [proofFileName, setProofFileName] = useState('');
  const [loading, setLoading] = useState(false);
  const [blockLotError, setBlockLotError] = useState('');
  const [isLotAvailable, setIsLotAvailable] = useState(false);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [occupiedLots, setOccupiedLots] = useState(new Set());
  const [loadingOccupiedLots, setLoadingOccupiedLots] = useState(false);
  const [occupiedLotsError, setOccupiedLotsError] = useState('');
  const [emailError, setEmailError] = useState('');
  const [checkingEmail, setCheckingEmail] = useState(false);

  const availableLotsForSelectedBlock = useMemo(() => {
    const allLots = getLotsForBlock(block);
    return allLots.filter((lot) => !occupiedLots.has(lot));
  }, [block, occupiedLots]);

  const checkEmailAvailability = useCallback(async (emailToCheck) => {
    if (!emailToCheck || !emailToCheck.includes('@')) {
      setEmailError('');
      return;
    }
    setCheckingEmail(true);
    setEmailError('');
    try {
      const response = await fetch(`/api/check-email?email=${encodeURIComponent(emailToCheck)}`);
      const data = await response.json();
      if (!response.ok || data.taken) {
        setEmailError('Email is already registered');
        showToast('error', 'Email is already registered', { key: 'email-taken' });
      } else {
        dismissToast('email-taken');
      }
    } catch {
      // Ignore network errors for async check
    } finally {
      setCheckingEmail(false);
    }
  }, [showToast, dismissToast]);

  useEffect(() => {
    const timer = setTimeout(() => {
      checkEmailAvailability(email);
    }, 500);
    return () => clearTimeout(timer);
  }, [email, checkEmailAvailability]);

  const handleProofFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      showToast('error', 'Proof document must be smaller than 4MB.');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = () => {
      setProofDocument(String(reader.result || ''));
      setProofFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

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
      showToast('error', blockLotError, { key: 'signin-error' });
      return;
    }

    if (emailError || checkingEmail) {
      showToast('error', emailError || 'Please wait for email verification.', { key: 'signin-error' });
      return;
    }

    if (occupiedLotsError || loadingOccupiedLots || checkingAvailability || !isLotAvailable) {
      showToast('error', 'Please wait until the selected Block and Lot availability is confirmed.', {
        key: 'signin-error',
      });
      return;
    }

    const fullName = `${firstName.trim()} ${lastName.trim()}`;
    const generatedUsername = `${firstName.trim().replace(/\s+/g, '')}${lastName.trim().replace(/\s+/g, '')}`;

    try {
      setLoading(true);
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
          property_ownership_type: propertyOwnershipType,
          proof_document: proofDocument || null,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        showToast(
          'success',
          'Application received! We will email you once the admin approves your account, including your login details.',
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
        setPropertyOwnershipType('Homeowner');
        setProofDocument('');
        setProofFileName('');
        setBlockLotError('');
        setIsLotAvailable(false);
        setTimeout(() => navigate('/login'), 3500);
      } else {
        showToast(
          'error',
          data.error || 'Registration failed. Please try again.',
          { key: 'signin-error' }
        );
      }
    } catch (err) {
      showToast(
        'error',
        'We could not connect right now. Please check your internet and try again.',
        { key: 'signin-error' }
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (blockLotError) {
      showToast('error', blockLotError, { key: 'block-lot' });
    } else {
      dismissToast('block-lot');
    }
  }, [blockLotError, showToast, dismissToast]);

  useEffect(() => {
    if (!block) {
      setOccupiedLots(new Set());
      setLoadingOccupiedLots(false);
      setOccupiedLotsError('');
      return;
    }

    const controller = new AbortController();
    setLoadingOccupiedLots(true);
    setOccupiedLots(new Set());
    setOccupiedLotsError('');

    const fetchOccupiedLots = async () => {
      try {
        const res = await fetch(
          `/api/check-block-lot/occupied?block=${encodeURIComponent(block)}`,
          { signal: controller.signal }
        );
        if (!res.ok) {
          const error = new Error('Unable to load occupied lots.');
          error.status = res.status;
          throw error;
        }

        const data = await res.json();
        if (!Array.isArray(data.occupied)) {
          throw new Error('Invalid occupied lots response.');
        }
        setOccupiedLots(new Set(data.occupied.map(String)));
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Could not load occupied lots:', error);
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
  }, [block]);

  useEffect(() => {
    if (lotNumber && occupiedLots.has(lotNumber)) {
      setLotNumber('');
      setBlockLotError(`Block ${block}, Lot ${lotNumber} is already registered`);
    }
  }, [occupiedLots, block, lotNumber]);

  useEffect(() => {
    let active = true;
    const checkAvailability = async () => {
      if (!block || !lotNumber) {
        setBlockLotError('');
        setIsLotAvailable(false);
        setCheckingAvailability(false);
        return;
      }

      setCheckingAvailability(true);
      try {
        const response = await fetch(
          `/api/check-block-lot?block=${encodeURIComponent(
            block
          )}&lot_number=${encodeURIComponent(lotNumber)}`
        );
        if (!response.ok) {
          throw new Error('Unable to verify this Block and Lot.');
        }
        const data = await response.json();
        if (!active) return;
        if (!data.available) {
          setBlockLotError(data.message || 'This Block and Lot is unavailable.');
          setIsLotAvailable(false);
} else {
          setBlockLotError('');
          setIsLotAvailable(true);
        }
      } catch (error) {
        if (active) {
          console.error('Could not verify block and lot:', error);
          setBlockLotError('Unable to verify this Block and Lot right now. Please try again.');
          setIsLotAvailable(false);
        }
      } finally {
        if (active) setCheckingAvailability(false);
      }
    };

    const timer = setTimeout(checkAvailability, 500);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [block, lotNumber]);

  const displayedBlockLotError = occupiedLotsError || blockLotError;

  return (
    <AuthWrapper className="signup-page">
      <div className="auth-card">
        <div className="auth-header">
          <h2>SIGNUP</h2>
          <p className="auth-subtitle">Apply as a resident. The admin will verify your Block and Lot.</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          <div className="auth-field-group">
            <label htmlFor="email">Email</label>
            <p style={{ color: '#64748b', fontSize: '0.75rem', margin: 0 }}>Your login details will be sent here once approved.</p>
            <div className="auth-input-wrapper">
              <input
                type="email"
                id="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                }}
                placeholder="name@example.com"
                required
                disabled={loading}
              />
            </div>
          </div>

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
              <div className="auth-input-wrapper select-wrapper">
                <select
                  id="block"
                  value={block}
                  onChange={(e) => {
                    setBlock(e.target.value);
                    setLotNumber('');
                    setBlockLotError('');
                    setIsLotAvailable(false);
                  }}
                  required
                  disabled={loading}
                  className={displayedBlockLotError && block ? 'error-select' : ''}
                >
                  <option value="" disabled>
                    Select Block
                  </option>
                  {RESIDENTIAL_BLOCKS.map((b) => (
                    <option key={b.block} value={b.block}>
                      Block {b.block}
                    </option>
                  ))}
                </select>
                <span className="select-arrow">▾</span>
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="lotNumber">Lot</label>
              <div className="auth-input-wrapper select-wrapper">
                <select
                  id="lotNumber"
                  value={lotNumber}
                  onChange={(e) => {
                    setLotNumber(e.target.value);
                    setBlockLotError('');
                    setIsLotAvailable(false);
                  }}
                  required
                  disabled={loading || !block || loadingOccupiedLots || !!occupiedLotsError || availableLotsForSelectedBlock.length === 0}
                >
                  <option value="" disabled>
                    {!block
                      ? 'Select Block first'
                      : loadingOccupiedLots
                        ? 'Loading lots...'
                        : occupiedLotsError
                          ? 'Lots unavailable'
                          : 'Select Lot'}
                  </option>
                  {availableLotsForSelectedBlock.map((lot) => (
                    <option key={lot} value={lot}>
                      Lot {lot}
                    </option>
                  ))}
                </select>
                <span className="select-arrow">▾</span>
              </div>
            </div>
          </div>

          {displayedBlockLotError && <p role="alert" style={{ color: '#b91c1c', fontSize: '0.8125rem', margin: '-4px 0 0' }}>{displayedBlockLotError}</p>}

          <div className="signin-form-row">
            <div className="auth-field-group">
              <label htmlFor="propertyOwnershipType">Residency Type</label>
              <div className="auth-input-wrapper select-wrapper">
                <select
                  id="propertyOwnershipType"
                  value={propertyOwnershipType}
                  onChange={(e) => setPropertyOwnershipType(e.target.value)}
                  disabled={loading}
                >
                  <option value="Homeowner">Homeowner</option>
                  <option value="Tenant">Tenant</option>
                  <option value="Family Member">Family Member</option>
                  <option value="Caretaker">Caretaker</option>
                </select>
                <span className="select-arrow">▾</span>
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="proofDocument">Proof of Residency (Optional)</label>
              <div className="auth-input-wrapper" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <label
                  htmlFor="proofDocument"
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: '6px',
                    width: '100%',
                    padding: '11px 12px',
                    border: proofDocument ? '1.5px solid #16a34a' : '1.5px dashed #cbd5e1',
                    borderRadius: '10px',
                    background: proofDocument ? '#f0fdf4' : '#f8fafc',
                    color: proofDocument ? '#15803d' : '#475569',
                    fontSize: '0.8125rem',
                    fontWeight: 600,
                    cursor: loading ? 'not-allowed' : 'pointer',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                    margin: 0
                  }}
                >
                  {proofDocument ? <FileCheck2 size={15} /> : <Upload size={15} />}
                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {proofFileName || 'Upload ID / Lease / SOA'}
                  </span>
                </label>
                <input
                  type="file"
                  id="proofDocument"
                  accept="image/*,.pdf"
                  onChange={handleProofFileChange}
                  disabled={loading}
                  style={{ display: 'none' }}
                />
                {proofDocument && (
                  <button
                    type="button"
                    onClick={() => {
                      setProofDocument('');
                      setProofFileName('');
                    }}
                    title="Remove file"
                    style={{
                      border: 'none',
                      background: '#fee2e2',
                      color: '#dc2626',
                      borderRadius: '8px',
                      padding: '8px',
                      cursor: 'pointer',
                      display: 'inline-flex',
                      alignItems: 'center'
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            type="submit"
            className="auth-submit-btn"
            disabled={loading || !!displayedBlockLotError || checkingAvailability || !isLotAvailable}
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
