import React, { useState, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, User, Mail, Lock, Phone, Eye, EyeOff, AlertCircle, CheckCircle2, XCircle, ShieldCheck, Key } from 'lucide-react';
import OTPModal from './OTPModal';

// ── Password strength rules ────────────────────────────────────────────────────
const RULES = [
  { id: 'length',    label: 'At least 8 characters',         test: (v) => v.length >= 8 },
  { id: 'upper',     label: 'At least one uppercase letter',  test: (v) => /[A-Z]/.test(v) },
  { id: 'lower',     label: 'At least one lowercase letter',  test: (v) => /[a-z]/.test(v) },
  { id: 'digit',     label: 'At least one digit (0–9)',       test: (v) => /\d/.test(v) },
  { id: 'special',   label: 'At least one special character', test: (v) => /[!@#$%^&*()\-_=+\[\]{}|;:,.<>?/\\'"~`]/.test(v) },
];

const strengthLabel = (score) => {
  if (score === 0) return { label: '', color: 'transparent' };
  if (score <= 1)  return { label: 'Very Weak',  color: '#ef4444' };
  if (score <= 2)  return { label: 'Weak',        color: '#f97316' };
  if (score <= 3)  return { label: 'Fair',        color: '#f59e0b' };
  if (score <= 4)  return { label: 'Good',        color: '#84cc16' };
  return              { label: 'Strong',      color: '#10b981' };
};

const SignupForm = () => {
  const [fullName,     setFullName]     = useState('');
  const [email,        setEmail]        = useState('');
  const [password,     setPassword]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [phone,        setPhone]        = useState('');
  const [role,         setRole]         = useState('Driver');
  const [accessCode,   setAccessCode]   = useState('');
  const [error,        setError]        = useState('');
  const [loading,      setLoading]      = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [devOtp,       setDevOtp]       = useState('');

  const { signup } = useAuth();
  const navigate = useNavigate();

  // Live password rule evaluation
  const ruleResults = useMemo(() => RULES.map(r => ({ ...r, passed: r.test(password) })), [password]);
  const score = ruleResults.filter(r => r.passed).length;
  const { label: strengthText, color: strengthColor } = strengthLabel(score);
  const allPassed = score === RULES.length;

  const isElevatedRole = role !== 'Driver';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!allPassed) {
      setError('Please meet all password requirements before continuing.');
      return;
    }

    if (isElevatedRole && !accessCode.trim()) {
      setError(`Access code is required to register as ${role}. Drivers do not require a code.`);
      return;
    }

    setLoading(true);
    try {
      const resData = await signup(fullName, email, password, role, phone, accessCode);
      if (resData?.dev_otp) setDevOtp(resData.dev_otp);
      setShowOtpModal(true);
    } catch (err) {
      const detail = err.response?.data?.detail;
      if (Array.isArray(detail)) {
        setError(detail.map(d => d.msg).join(' · '));
      } else {
        setError(detail || 'Registration failed. Please check your inputs.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleVerified = () => {
    setShowOtpModal(false);
    navigate('/dashboard');
  };

  return (
    <>
      <form onSubmit={handleSubmit} className="auth-form">
        {error && (
          <div className="alert-error" style={{ display: 'flex', alignItems: 'flex-start', gap: '8px', marginBottom: '16px' }}>
            <AlertCircle size={18} style={{ flexShrink: 0, marginTop: '1px' }} />
            <span>{error}</span>
          </div>
        )}

        {/* Full name */}
        <div className="form-group">
          <label className="form-label" htmlFor="signup-name">Full Name</label>
          <div style={{ position: 'relative' }}>
            <User size={17} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-name" type="text" className="form-input"
              style={{ paddingLeft: '44px' }} placeholder="John Doe"
              value={fullName} onChange={e => setFullName(e.target.value)} required
            />
          </div>
        </div>

        {/* Email */}
        <div className="form-group">
          <label className="form-label" htmlFor="signup-email">Email Address</label>
          <div style={{ position: 'relative' }}>
            <Mail size={17} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-email" type="email" className="form-input"
              style={{ paddingLeft: '44px' }} placeholder="john@fleetflow.com"
              value={email} onChange={e => setEmail(e.target.value)} required
            />
          </div>
        </div>

        {/* Password with strength meter */}
        <div className="form-group">
          <label className="form-label" htmlFor="signup-password">Password</label>
          <div style={{ position: 'relative' }}>
            <Lock size={17} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-password"
              type={showPassword ? 'text' : 'password'}
              className="form-input"
              style={{ paddingLeft: '44px', paddingRight: '44px' }}
              placeholder="Create a strong password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword(s => !s)}
              style={{ position: 'absolute', right: '12px', top: '12px', background: 'none', border: 'none', color: '#64748b', cursor: 'pointer', padding: '2px' }}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>

          {/* Strength bar */}
          {password.length > 0 && (
            <div style={{ marginTop: '10px' }}>
              <div style={{ display: 'flex', gap: '4px', marginBottom: '6px' }}>
                {[1,2,3,4,5].map(i => (
                  <div key={i} style={{
                    flex: 1, height: '4px', borderRadius: '4px',
                    background: i <= score ? strengthColor : 'rgba(255,255,255,0.08)',
                    transition: 'background 0.3s',
                  }} />
                ))}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.72rem', color: '#64748b' }}>Password strength</span>
                <span style={{ fontSize: '0.72rem', fontWeight: 700, color: strengthColor }}>{strengthText}</span>
              </div>
              {/* Individual rules */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                {ruleResults.map(r => (
                  <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.72rem', color: r.passed ? '#34d399' : '#64748b', transition: 'color 0.2s' }}>
                    {r.passed
                      ? <CheckCircle2 size={12} color="#10b981" />
                      : <XCircle size={12} color="#475569" />
                    }
                    {r.label}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Role selection */}
        <div className="form-group">
          <label className="form-label" htmlFor="signup-role">Account Role</label>
          <div style={{ position: 'relative' }}>
            <ShieldCheck size={17} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <select
              id="signup-role"
              className="form-select"
              style={{ paddingLeft: '44px' }}
              value={role}
              onChange={e => setRole(e.target.value)}
            >
              <option value="Driver">Driver (Free Registration)</option>
              <option value="Dispatcher">Dispatcher (Requires Access Code)</option>
              <option value="FleetManager">Fleet Manager (Requires Access Code)</option>
              <option value="Admin">System Admin (Requires Access Code)</option>
            </select>
          </div>
        </div>

        {/* Secret access code field (if elevated role selected) */}
        {isElevatedRole && (
          <div className="form-group" style={{ animation: 'fadeIn 0.2s ease-in-out' }}>
            <label className="form-label" htmlFor="signup-code" style={{ color: '#fbbf24' }}>
              Manager Access Code <span style={{ color: '#ef4444' }}>*</span>
            </label>
            <div style={{ position: 'relative' }}>
              <Key size={17} style={{ position: 'absolute', left: '14px', top: '14px', color: '#fbbf24' }} />
              <input
                id="signup-code"
                type="password"
                className="form-input"
                style={{ paddingLeft: '44px', border: '1px solid rgba(251, 191, 36, 0.4)', background: 'rgba(251, 191, 36, 0.04)' }}
                placeholder="Enter secret access code"
                value={accessCode}
                onChange={e => setAccessCode(e.target.value)}
                required={isElevatedRole}
              />
            </div>
            <span style={{ fontSize: '0.72rem', color: '#94a3b8', marginTop: '4px', display: 'block' }}>
              🔑 Required to register as {role}. (Default dev code: <strong style={{ color: '#fbbf24' }}>FLEET2026</strong>)
            </span>
          </div>
        )}

        {/* Phone (optional) */}
        <div className="form-group">
          <label className="form-label" htmlFor="signup-phone">Phone Number <span style={{ color: '#475569', fontWeight: 400 }}>(Optional)</span></label>
          <div style={{ position: 'relative' }}>
            <Phone size={17} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-phone" type="tel" className="form-input"
              style={{ paddingLeft: '44px' }} placeholder="+91 98765 43210"
              value={phone} onChange={e => setPhone(e.target.value)}
            />
          </div>
        </div>

        <button
          type="submit"
          className="btn-primary"
          disabled={loading || !allPassed || (isElevatedRole && !accessCode.trim())}
          style={{ marginTop: '16px', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px', opacity: (!allPassed || (isElevatedRole && !accessCode.trim())) ? 0.6 : 1, transition: 'opacity 0.2s' }}
        >
          <UserPlus size={18} />
          {loading ? 'Creating Account...' : `Register as ${role}`}
        </button>

        <p style={{ textAlign: 'center', marginTop: '18px', color: '#94a3b8', fontSize: '0.88rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#6366f1', fontWeight: 600, textDecoration: 'none' }}>Sign In</Link>
        </p>
      </form>

      <OTPModal
        email={email}
        purpose="signup"
        isOpen={showOtpModal}
        devOtp={devOtp}
        onClose={() => setShowOtpModal(false)}
        onVerified={handleVerified}
      />
    </>
  );
};

export default SignupForm;
