import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { UserPlus, User, Mail, Lock, Phone, ShieldCheck, AlertCircle } from 'lucide-react';
import OTPModal from './OTPModal';

const SignupForm = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState('FleetManager');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [showOtpModal, setShowOtpModal] = useState(false);
  const [devOtp, setDevOtp] = useState('');

  const { signup, requestOtp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // 1. Register account (backend creates initial OTP and returns dev_otp if available)
      const resData = await signup(fullName, email, password, role, phone);
      if (resData?.dev_otp) {
        setDevOtp(resData.dev_otp);
      }

      // 2. Open OTP Verification Modal
      setShowOtpModal(true);
    } catch (err) {
      setError(err.response?.data?.detail || 'Registration failed. Please check inputs.');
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
          <div className="alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        <div className="form-group">
          <label className="form-label" htmlFor="signup-name">Full Name</label>
          <div style={{ position: 'relative' }}>
            <User size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-name"
              type="text"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="John Doe"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="signup-email">Email Address</label>
          <div style={{ position: 'relative' }}>
            <Mail size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-email"
              type="email"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="john@fleetflow.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="signup-password">Password</label>
          <div style={{ position: 'relative' }}>
            <Lock size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-password"
              type="password"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="Create password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="signup-phone">Phone Number (Optional)</label>
          <div style={{ position: 'relative' }}>
            <Phone size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <input
              id="signup-phone"
              type="tel"
              className="form-input"
              style={{ paddingLeft: '44px' }}
              placeholder="+1 (555) 019-2834"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </div>
        </div>

        <div className="form-group">
          <label className="form-label" htmlFor="signup-role">Role</label>
          <div style={{ position: 'relative' }}>
            <ShieldCheck size={18} style={{ position: 'absolute', left: '14px', top: '14px', color: '#94a3b8' }} />
            <select
              id="signup-role"
              className="form-select"
              style={{ paddingLeft: '44px' }}
              value={role}
              onChange={(e) => setRole(e.target.value)}
            >
              <option value="FleetManager">Fleet Manager</option>
              <option value="Admin">System Admin</option>
              <option value="Driver">Driver</option>
              <option value="Dispatcher">Dispatcher</option>
            </select>
          </div>
        </div>

        <button type="submit" className="btn-primary" disabled={loading} style={{ marginTop: '12px' }}>
          <UserPlus size={18} />
          {loading ? 'Creating Account...' : 'Create Account & Send OTP'}
        </button>

        <p style={{ textAlign: 'center', marginTop: '20px', color: '#94a3b8', fontSize: '0.9rem' }}>
          Already have an account?{' '}
          <Link to="/login" style={{ color: '#6366f1', fontWeight: 600, textDecoration: 'none' }}>
            Sign In
          </Link>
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
