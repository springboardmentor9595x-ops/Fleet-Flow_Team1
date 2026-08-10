import React, { useState, useEffect, useRef } from 'react';
import { Mail, CheckCircle2, AlertCircle, RefreshCw, X, ShieldCheck } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const OTPModal = ({ email, purpose = 'signup', isOpen, onClose, onVerified }) => {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [timer, setTimer] = useState(60);
  const [canResend, setCanResend] = useState(false);

  const inputRefs = useRef([]);
  const { verifyOtp, requestOtp } = useAuth();

  // Countdown timer for resend OTP
  useEffect(() => {
    let interval = null;
    if (isOpen && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setCanResend(true);
    }
    return () => clearInterval(interval);
  }, [isOpen, timer]);

  // Focus first input on mount
  useEffect(() => {
    if (isOpen && inputRefs.current[0]) {
      setTimeout(() => inputRefs.current[0]?.focus(), 100);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleChange = (index, value) => {
    if (!/^\d*$/.test(value)) return;

    const newOtp = [...otp];
    newOtp[index] = value.slice(-1);
    setOtp(newOtp);
    setError('');

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index, e) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();
    if (/^\d{6}$/.test(pastedData)) {
      const digits = pastedData.split('');
      setOtp(digits);
      inputRefs.current[5]?.focus();
    }
  };

  const handleVerify = async (e) => {
    if (e) e.preventDefault();
    const fullOtp = otp.join('');
    if (fullOtp.length !== 6) {
      setError('Please enter the complete 6-digit verification code.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      const res = await verifyOtp(email, fullOtp, purpose);
      setSuccessMsg(res.message || 'Email verified successfully!');
      setTimeout(() => {
        if (onVerified) onVerified();
      }, 1000);
    } catch (err) {
      setError(err.response?.data?.detail || 'Invalid verification code. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!canResend || resending) return;
    setResending(true);
    setError('');
    setSuccessMsg('');

    try {
      await requestOtp(email, purpose);
      setSuccessMsg('A new OTP code has been sent to your email!');
      setTimer(60);
      setCanResend(false);
      setOtp(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err.response?.data?.detail || 'Failed to resend OTP. Please try again later.');
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      onClick={onClose}
      style={{
        position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(15, 23, 42, 0.85)', backdropFilter: 'blur(8px)',
        display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px'
      }}
    >
      <div
        className="glass-card"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%', maxWidth: '460px', padding: '32px', position: 'relative',
          boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)', border: '1px solid rgba(99, 102, 241, 0.3)'
        }}
      >
        {onClose && (
          <button 
            onClick={onClose}
            style={{
              position: 'absolute', top: '16px', right: '16px', background: 'transparent',
              border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '6px', borderRadius: '8px'
            }}
          >
            <X size={20} />
          </button>
        )}

        <div style={{ textAlign: 'center', marginBottom: '24px' }}>
          <div style={{
            width: '60px', height: '60px', borderRadius: '20px',
            background: 'linear-gradient(135deg, rgba(99, 102, 241, 0.2), rgba(6, 182, 212, 0.2))',
            border: '1px solid rgba(99, 102, 241, 0.4)', display: 'inline-flex',
            alignItems: 'center', justifyContent: 'center', marginBottom: '16px',
            boxShadow: '0 0 20px rgba(99, 102, 241, 0.25)'
          }}>
            <ShieldCheck size={32} color="#6366f1" />
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#f8fafc', margin: '0 0 6px 0' }}>
            Verify Your Email
          </h2>
          <p style={{ color: '#94a3b8', fontSize: '0.875rem', margin: 0, lineHeight: '1.5' }}>
            We've sent a 6-digit verification code to<br />
            <span style={{ color: '#38bdf8', fontWeight: 600 }}>{email}</span>
          </p>
        </div>

        {error && (
          <div className="alert-error" style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '16px' }}>
            <AlertCircle size={18} />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div style={{
            background: 'rgba(16, 185, 129, 0.15)', border: '1px solid rgba(16, 185, 129, 0.4)',
            color: '#34d399', padding: '10px 14px', borderRadius: '8px', fontSize: '0.875rem',
            marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px'
          }}>
            <CheckCircle2 size={18} />
            <span>{successMsg}</span>
          </div>
        )}

        <form onSubmit={handleVerify}>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: '8px', marginBottom: '24px' }}>
            {otp.map((digit, index) => (
              <input
                key={index}
                ref={(el) => (inputRefs.current[index] = el)}
                type="text"
                maxLength={1}
                value={digit}
                onChange={(e) => handleChange(index, e.target.value)}
                onKeyDown={(e) => handleKeyDown(index, e)}
                onPaste={index === 0 ? handlePaste : undefined}
                style={{
                  width: '52px', height: '58px', textAlign: 'center', fontSize: '1.5rem',
                  fontWeight: '700', borderRadius: '12px', background: 'rgba(15, 23, 42, 0.6)',
                  border: digit ? '2px solid #6366f1' : '1px solid #334155', color: '#f8fafc',
                  boxShadow: digit ? '0 0 12px rgba(99, 102, 241, 0.3)' : 'none', outline: 'none', transition: 'all 0.2s ease'
                }}
              />
            ))}
          </div>

          <button
            type="submit"
            className="btn-primary"
            disabled={loading || otp.join('').length !== 6}
            style={{ width: '100%', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}
          >
            {loading ? (
              <>
                <RefreshCw className="spin" size={18} />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <CheckCircle2 size={18} />
                <span>Verify Code</span>
              </>
            )}
          </button>
        </form>

        <div style={{ textAlign: 'center', marginTop: '20px', fontSize: '0.875rem', color: '#94a3b8' }}>
          <span>Didn't receive the code? </span>
          {canResend ? (
            <button
              onClick={handleResend}
              disabled={resending}
              style={{
                background: 'none', border: 'none', color: '#6366f1', fontWeight: '600',
                cursor: 'pointer', textDecoration: 'underline', padding: 0
              }}
            >
              {resending ? 'Sending...' : 'Resend Code'}
            </button>
          ) : (
            <span style={{ color: '#64748b' }}>
              Resend in <strong style={{ color: '#94a3b8' }}>{timer}s</strong>
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default OTPModal;
