import { useState, useEffect, lazy, Suspense } from 'react'
import { Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import Landing from './landing/Landing'
import { PrivacyPolicy, TermsOfService, ContactSupport } from './landing/LegalPages'
import Login from './auth/pages/Login'
import Signup from './auth/pages/Signup'
import ForgotPassword from './auth/pages/ForgotPassword'
import Reset from './auth/pages/Reset'
import './App.css'
import { ToastProvider } from './contexts/ToastContext'

// Lazy-loaded routes for code-splitting and faster initial page loads
const Admin = lazy(() => import('./admin/Admin'))
const User = lazy(() => import('./homeowner/Homeowner'))
const Staff = lazy(() => import('./staff/Staff'))

const LoadingFallback = () => (
  <div style={{
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#0b132b',
    color: '#94a3b8',
    gap: '16px'
  }}>
    <div style={{
      width: '42px',
      height: '42px',
      border: '3px solid rgba(255,255,255,0.15)',
      borderTopColor: '#3b82f6',
      borderRadius: '50%',
      animation: 'appSpin 0.8s linear infinite'
    }} />
    <span style={{ fontSize: '0.9rem', letterSpacing: '0.05em' }}>Loading...</span>
    <style>{`@keyframes appSpin { to { transform: rotate(360deg); } }`}</style>
  </div>
);

function App() {
  const [currentUser, setCurrentUser] = useState(() => {
    const stored = sessionStorage.getItem('user');
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch (error) {
      console.error('Error parsing user from sessionStorage:', error);
      sessionStorage.removeItem('user');
      return null;
    }
  });
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    if (currentUser) {
      const returningFromPayMongo = sessionStorage.getItem('paymongoReturn');
      const hasPaymentQuery = location.search.includes('payment_success') || location.search.includes('payment_cancelled') || location.search.includes('payment_error');
      if (returningFromPayMongo || hasPaymentQuery) {
        sessionStorage.removeItem('paymongoReturn');
        sessionStorage.setItem('lastPath', location.pathname);
        return;
      }
      const lastPath = sessionStorage.getItem('lastPath');
      if (
        lastPath &&
        lastPath !== location.pathname &&
        lastPath !== '/login' &&
        lastPath !== '/' &&
        !lastPath.includes('/verify/')
      ) {
        if (location.pathname.includes('/verify/')) {
          return;
        }
        navigate(lastPath, { replace: true });
      }
    }
  }, [currentUser]);

  useEffect(() => {
    if (currentUser) {
      const returningFromPayMongo = sessionStorage.getItem('paymongoReturn');
      if (
        !returningFromPayMongo &&
        !location.pathname.includes('/verify/')
      ) {
        sessionStorage.setItem('lastPath', location.pathname);
      }
    }
  }, [location.pathname, currentUser]);

  useEffect(() => {
    if (currentUser && location.pathname.includes('/verify/')) {
      const timer = setTimeout(() => {
        sessionStorage.removeItem('paymongoReturn');
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [location.pathname, currentUser]);

  useEffect(() => {
    const handleUnauthorized = () => {
      console.warn('Session expired or unauthorized. Logging out...');
      sessionStorage.removeItem('user');
      sessionStorage.removeItem('jwt_token');
      sessionStorage.removeItem('userProfileImage');
      sessionStorage.removeItem('lastPath');
      sessionStorage.removeItem('lastFullName');
      setCurrentUser(null);
      navigate('/login', { replace: true });
    };

    window.addEventListener('unauthorized_session', handleUnauthorized);
    return () => window.removeEventListener('unauthorized_session', handleUnauthorized);
  }, [navigate]);

  const handleLogin = (user, token) => {
    setCurrentUser(user)
    sessionStorage.setItem('user', JSON.stringify(user));
    if (token) {
      sessionStorage.setItem('jwt_token', token);
    }
    
    if (user.profileImage) {
      sessionStorage.setItem('userProfileImage', user.profileImage);
    }
    
    sessionStorage.setItem('lastFullName', user.username || '');
    
    const lastPath = sessionStorage.getItem('lastPath');
    if (lastPath && lastPath !== '/login' && lastPath !== '/') {
      sessionStorage.removeItem('lastPath');
      navigate(lastPath, { replace: true });
    } else if (user.role === 'admin') {
      navigate('/dashboard', { replace: true })
    } else if (user.role === 'staff') {
      navigate('/dashboard', { replace: true })
    } else {
      navigate('/', { replace: true })
    }
  }

  const handleLogout = async () => {
    try {
      const storedUser = JSON.parse(sessionStorage.getItem('user') || '{}');
      const fullName = sessionStorage.getItem('lastFullName') || storedUser.username;
      
      const response = await fetch('/api/logout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user: storedUser,
          profile_image: storedUser.profileImage || null
        })
      });
      
      await response.json();
    } catch (error) {
      console.error('Error logging logout:', error);
    }
    
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('jwt_token');
    sessionStorage.removeItem('userProfileImage');
    sessionStorage.removeItem('lastPath');
    sessionStorage.removeItem('lastFullName');
    setCurrentUser(null);
    navigate('/login', { replace: true });
  }

  return (
    <ToastProvider>
        <div className="app">
          <Suspense fallback={<LoadingFallback />}>
            {!currentUser ? (
              <Routes>
                <Route path="/" element={<Landing />} />
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/contact" element={<ContactSupport />} />
                <Route path="/login" element={<Login onLogin={handleLogin} />} />
                <Route path="/signup" element={<Signup onLogin={handleLogin} />} />
                <Route path="/forgot-password" element={<ForgotPassword />} />
                <Route path="/reset-password" element={<Reset />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            ) : currentUser.role === 'admin' ? (
              <Routes>
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/contact" element={<ContactSupport />} />
                <Route path="/*" element={<Admin user={currentUser} onLogout={handleLogout} />} />
              </Routes>
            ) : currentUser.role === 'staff' ? (
              <Routes>
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/contact" element={<ContactSupport />} />
                <Route path="/*" element={<Staff user={currentUser} onLogout={handleLogout} />} />
              </Routes>
            ) : (
              <Routes>
                <Route path="/privacy" element={<PrivacyPolicy />} />
                <Route path="/terms" element={<TermsOfService />} />
                <Route path="/contact" element={<ContactSupport />} />
                <Route path="/*" element={<User user={currentUser} onLogout={handleLogout} />} />
              </Routes>
            )}
          </Suspense>
        </div>
      </ToastProvider>
  )
}

export default App
