import { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Loader2, Upload, FileCheck2, X } from 'lucide-react';
import './Signup.css';
import { useToast } from '../../contexts/ToastContext';
import AuthWrapper from './AuthWrapper';
import { SENTRINA_BLOCKS, getLotsForBlock } from '../../constants/subdivisionLots';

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

  const availableLotsForSelectedBlock = useMemo(() => {
    return getLotsForBlock(block);
  }, [block]);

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
          <h2>Resident Sign Up</h2>
          <p className="auth-subtitle">Apply as a resident. The admin will verify your Block and Lot.</p>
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
              <div className="auth-input-wrapper">
                <select
                  id="block"
                  value={block}
                  onChange={(e) => {
                    setBlock(e.target.value);
                    setLotNumber('');
                    setBlockLotError('');
                  }}
                  required
                  disabled={loading}
                >
                  <option value="">Select Block (1–16)</option>
                  {SENTRINA_BLOCKS.map((b) => (
                    <option key={b.block} value={b.block} disabled={b.isAmenity}>
                      {b.isAmenity ? `Block ${b.block} — Amenities Area` : `Block ${b.block} (1–${b.maxLots} Lots)`}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="auth-field-group">
              <label htmlFor="lotNumber">Lot</label>
              <div className="auth-input-wrapper">
                <select
                  id="lotNumber"
                  value={lotNumber}
                  onChange={(e) => {
                    setLotNumber(e.target.value);
                    setBlockLotError('');
                  }}
                  required
                  disabled={loading || !block || availableLotsForSelectedBlock.length === 0}
                >
                  <option value="">{block ? 'Select Lot Number' : 'Select Block first'}</option>
                  {availableLotsForSelectedBlock.map((lot) => (
                    <option key={lot} value={lot}>
                      Lot {lot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {blockLotError && <p role="alert" style={{ color: '#b91c1c', fontSize: '0.8125rem', margin: '-4px 0 0' }}>{blockLotError}</p>}

          <div className="signin-form-row">
            <div className="auth-field-group">
              <label htmlFor="propertyOwnershipType">Residency Type</label>
              <div className="auth-input-wrapper">
                <select
                  id="propertyOwnershipType"
                  value={propertyOwnershipType}
                  onChange={(e) => setPropertyOwnershipType(e.target.value)}
                  disabled={loading}
                >
                  <option value="Homeowner">Homeowner (Property Owner)</option>
                  <option value="Tenant">Tenant / Lessee</option>
                  <option value="Family Member">Authorized Family Member</option>
                  <option value="Caretaker">Designated Caretaker</option>
                </select>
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
