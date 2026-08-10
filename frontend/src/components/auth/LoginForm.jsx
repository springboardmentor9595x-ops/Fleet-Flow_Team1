import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { LogIn, Mail, Lock, AlertCircle, ShieldCheck } from 'lucide-react';
import ResetPasswordModal from './ResetPasswordModal';
import OTPModal from './OTPModal';

const LoginForm = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  const { login, requestOtp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await login(email, password);
      if (user && !user.is_verified) {
        // Unverified user prompt
        const otpRes = await requestOtp(email, 'signup');
        if (otpRes?.dev_otp) setDevOtp(otpRes.dev_otp);
        setShowOtpModal(true);
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to login. Please check credentials.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualOtpRequest = async () => {
    if (!email) {
      setError('Please enter your email address first.');
      return;
    }
    setError('');
    try {
      const otpRes = await requestOtp(email, 'signup');
      if (otpRes?.dev_otp) setDevOtp(otpRes.dev_otp);
      setShowOtpModal(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to request OTP code.');
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="auth-form">
        {error && (
          <div className="alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="login-email">Email Address</label>
          <div style={{ position: 'relative' }}>
            <Mail size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="login-email"
              type="email"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="admin@fleetflow.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="login-password">Password</label>
          <div style={{ position: 'relative' }}>
            <Lock size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="login-password"
              type="password"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '-4px', marginBottom: '16px' }}>
          <button
            type="button"
            onClick={() => setShowResetModal(true)}
            style={{
              background: 'none',
              border: 'none',
              color: '#f59e0b',
              fontSize: '0.85rem',
              fontWeight: 600,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            Forgot Password?
          </button>

          <button
            type="button"
            onClick={handleManualOtpRequest}
            style={{
              background: 'none',
              border: 'none',
              color: '#38bdf8',
              fontSize: '0.85rem',
              fontWeight: 500,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px'
            }}
          >
            <ShieldCheck size={14} /> Verify Email via OTP
          </button>
        </div>

        <button type="submit" className="btn-primary" disabled={loading}>
          <LogIn size={18} />
          {loading ? 'Authenticating...' : 'Sign In'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '20px', color: '#94a3b8', fontSize: '0.9rem' }}>
          Don't have an account?{' '}
          <Link to="/signup" style={{ color: '#6366f1', fontWeight: 600, textDecoration: 'none' }}>
            Register Account
          </Link>
        </p>
      </form>

      <OTPModal
        email={email}
        purpose="signup"
        isOpen={showOtpModal}
        devOtp={devOtp}
        onClose={() => setShowOtpModal(false)}
        onVerified={() => {
          setShowOtpModal(false);
          navigate('/dashboard');
        }}
      />

      <ResetPasswordModal
        isOpen={showResetModal}
        initialEmail={email}
        onClose={() => setShowResetModal(false)}
      />
    </>
  );
};

export default LoginForm;
