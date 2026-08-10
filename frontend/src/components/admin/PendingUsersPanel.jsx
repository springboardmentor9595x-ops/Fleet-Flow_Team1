import React, { useState, useEffect } from 'react';
import {
  UserCheck, ShieldCheck, AlertCircle, CheckCircle2, RefreshCw,
  Clock, User, Mail, ChevronDown, X
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';

const ROLES = ['Driver', 'Dispatcher', 'FleetManager', 'Admin'];
const ROLE_COLORS = {
  Driver: '#06b6d4', Dispatcher: '#818cf8',
  FleetManager: '#10b981', Admin: '#f59e0b',
};

const PendingUsersPanel = () => {
  const { getPendingUsers, approveRole } = useAuth();

  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  // Per-user approval form state
  const [approvingId, setApprovingId]     = useState(null); // user_id of user being approved
  const [selectedRole, setSelectedRole]   = useState({});   // { user_id: role }
  const [otpInput, setOtpInput]           = useState({});   // { user_id: otp_string }
  const [approving, setApproving]         = useState({});   // { user_id: bool }
  const [feedback, setFeedback]           = useState({});   // { user_id: { msg, type } }

  const fetch = async () => {
    setLoading(true);
    try {
      const users = await getPendingUsers();
      setPendingUsers(users);
    } catch (_) {
      setPendingUsers([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetch(); }, []);

  const handleApprove = async (userEmail, userId) => {
    const role = selectedRole[userId];
    const otp  = otpInput[userId]?.trim();

    if (!role) {
      setFeedback(f => ({ ...f, [userId]: { msg: 'Select a role first.', type: 'error' } }));
      return;
    }
    if (!otp || otp.length !== 6) {
      setFeedback(f => ({ ...f, [userId]: { msg: 'Enter the 6-digit approval OTP from your email.', type: 'error' } }));
      return;
    }

    setApproving(a => ({ ...a, [userId]: true }));
    setFeedback(f => ({ ...f, [userId]: null }));

    try {
      await approveRole(userEmail, role, otp);
      setFeedback(f => ({ ...f, [userId]: { msg: `✅ ${userEmail} approved as ${role}.`, type: 'success' } }));
      setTimeout(() => {
        setApprovingId(null);
        fetch();
      }, 1500);
    } catch (err) {
      const detail = err.response?.data?.detail;
      setFeedback(f => ({ ...f, [userId]: { msg: detail || 'Approval failed. Check your OTP.', type: 'error' } }));
    } finally {
      setApproving(a => ({ ...a, [userId]: false }));
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: '10px', color: '#64748b', fontSize: '0.88rem', padding: '16px 0' }}>
        <RefreshCw size={16} className="spin" /> Loading pending users...
      </div>
    );
  }

  if (pendingUsers.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '32px 0', color: '#475569', fontSize: '0.88rem' }}>
        <CheckCircle2 size={32} color="#10b981" style={{ marginBottom: '10px' }} />
        <div>No pending users. All accounts have been approved.</div>
      </div>
    );
  }

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
        <div style={{ fontSize: '0.85rem', color: '#64748b' }}>
          {pendingUsers.length} user{pendingUsers.length !== 1 ? 's' : ''} awaiting role assignment
        </div>
        <button
          onClick={fetch}
          style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: '#94a3b8', padding: '5px 12px', borderRadius: '8px', cursor: 'pointer', fontSize: '0.78rem', display: 'flex', alignItems: 'center', gap: '5px' }}
        >
          <RefreshCw size={12} /> Refresh
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        {pendingUsers.map(u => {
          const isExpanded = approvingId === u.user_id;
          const fb = feedback[u.user_id];

          return (
            <div
              key={u.user_id}
              style={{
                background: 'rgba(15,23,42,0.6)',
                border: isExpanded ? '1px solid rgba(99,102,241,0.4)' : '1px solid var(--border-color)',
                borderRadius: '14px',
                overflow: 'hidden',
                transition: 'border 0.2s',
              }}
            >
              {/* User row */}
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '14px 16px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                  {/* Avatar */}
                  <div style={{ width: '38px', height: '38px', borderRadius: '50%', background: 'linear-gradient(135deg,#6366f1,#06b6d4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, color: '#fff', fontSize: '1rem', flexShrink: 0 }}>
                    {u.full_name?.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem', color: '#f1f5f9' }}>{u.full_name}</div>
                    <div style={{ fontSize: '0.75rem', color: '#64748b', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <Mail size={10} /> {u.email}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '4px', background: 'rgba(245,158,11,0.12)', border: '1px solid rgba(245,158,11,0.25)', color: '#fbbf24', padding: '3px 10px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 700 }}>
                    <Clock size={10} /> Pending
                  </div>
                  <button
                    onClick={() => setApprovingId(isExpanded ? null : u.user_id)}
                    style={{
                      background: isExpanded ? 'rgba(99,102,241,0.15)' : 'rgba(16,185,129,0.12)',
                      border: isExpanded ? '1px solid rgba(99,102,241,0.35)' : '1px solid rgba(16,185,129,0.3)',
                      color: isExpanded ? '#818cf8' : '#34d399',
                      padding: '6px 14px', borderRadius: '8px', cursor: 'pointer',
                      fontSize: '0.78rem', fontWeight: 700,
                      display: 'flex', alignItems: 'center', gap: '5px',
                      transition: 'all 0.2s',
                    }}
                  >
                    {isExpanded ? <><X size={13} /> Cancel</> : <><UserCheck size={13} /> Approve</>}
                  </button>
                </div>
              </div>

              {/* Expandable approval form */}
              {isExpanded && (
                <div style={{ borderTop: '1px solid rgba(99,102,241,0.2)', padding: '16px', background: 'rgba(99,102,241,0.04)' }}>
                  {fb && (
                    <div style={{
                      marginBottom: '12px', padding: '9px 12px', borderRadius: '8px',
                      background: fb.type === 'error' ? 'rgba(239,68,68,0.1)' : 'rgba(16,185,129,0.1)',
                      border: `1px solid ${fb.type === 'error' ? 'rgba(239,68,68,0.3)' : 'rgba(16,185,129,0.3)'}`,
                      color: fb.type === 'error' ? '#f87171' : '#34d399',
                      fontSize: '0.8rem', display: 'flex', alignItems: 'center', gap: '7px',
                    }}>
                      {fb.type === 'error' ? <AlertCircle size={14} /> : <CheckCircle2 size={14} />}
                      {fb.msg}
                    </div>
                  )}

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '14px' }}>
                    {/* Role select */}
                    <div>
                      <label style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
                        Assign Role
                      </label>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {ROLES.map(r => {
                          const isActive = selectedRole[u.user_id] === r;
                          const c = ROLE_COLORS[r];
                          return (
                            <button
                              key={r}
                              type="button"
                              onClick={() => setSelectedRole(s => ({ ...s, [u.user_id]: r }))}
                              style={{
                                background: isActive ? `${c}22` : 'rgba(255,255,255,0.04)',
                                border: isActive ? `1.5px solid ${c}` : '1px solid rgba(255,255,255,0.1)',
                                color: isActive ? c : '#64748b',
                                padding: '5px 12px', borderRadius: '8px', cursor: 'pointer',
                                fontSize: '0.76rem', fontWeight: 700, transition: 'all 0.15s',
                              }}
                            >
                              {r}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* OTP input */}
                    <div>
                      <label style={{ fontSize: '0.72rem', color: '#64748b', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', display: 'block', marginBottom: '6px' }}>
                        Your Approval OTP <span style={{ color: '#38bdf8' }}>(from email)</span>
                      </label>
                      <input
                        type="text"
                        maxLength={6}
                        placeholder="6-digit OTP"
                        value={otpInput[u.user_id] || ''}
                        onChange={e => setOtpInput(s => ({ ...s, [u.user_id]: e.target.value.replace(/\D/g, '') }))}
                        style={{
                          background: 'rgba(15,23,42,0.6)', border: '1px solid #334155',
                          borderRadius: '9px', padding: '8px 14px', color: '#f1f5f9',
                          fontSize: '1rem', fontWeight: 700, letterSpacing: '6px',
                          width: '100%', outline: 'none', fontFamily: 'monospace',
                        }}
                      />
                    </div>
                  </div>

                  <button
                    onClick={() => handleApprove(u.email, u.user_id)}
                    disabled={approving[u.user_id]}
                    style={{
                      background: 'linear-gradient(135deg,#6366f1,#06b6d4)',
                      border: 'none', color: '#fff', padding: '9px 20px',
                      borderRadius: '9px', cursor: approving[u.user_id] ? 'not-allowed' : 'pointer',
                      fontWeight: 700, fontSize: '0.84rem',
                      display: 'flex', alignItems: 'center', gap: '7px',
                      opacity: approving[u.user_id] ? 0.7 : 1,
                    }}
                  >
                    {approving[u.user_id]
                      ? <><RefreshCw size={14} className="spin" /> Approving...</>
                      : <><ShieldCheck size={14} /> Confirm Approval</>
                    }
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default PendingUsersPanel;
