import React, { createContext, useContext, useState, useEffect } from 'react';
import axiosInstance from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('fleetflow_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });
  const [token, setToken] = useState(() => localStorage.getItem('fleetflow_token') || null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCurrentUser = async () => {
      if (token) {
        try {
          const res = await axiosInstance.get('/auth/me');
          setUser(res.data);
          localStorage.setItem('fleetflow_user', JSON.stringify(res.data));
        } catch (err) {
          console.error('Failed to verify session', err);
          logout();
        }
      }
      setLoading(false);
    };

    fetchCurrentUser();
  }, [token]);

  const login = async (email, password) => {
    const response = await axiosInstance.post('/auth/login', { email, password });
    const { access_token, user: userData } = response.data;
    
    setToken(access_token);
    setUser(userData);
    localStorage.setItem('fleetflow_token', access_token);
    localStorage.setItem('fleetflow_user', JSON.stringify(userData));
    return userData;
  };

  const signup = async (full_name, email, password, role = 'Driver', phone = '', access_code = '') => {
    const response = await axiosInstance.post('/auth/signup', {
      full_name,
      email,
      password,
      role,
      phone: phone || '',
      access_code: access_code || ''
    });
    const { access_token, user: userData } = response.data;

    setToken(access_token);
    setUser(userData);
    localStorage.setItem('fleetflow_token', access_token);
    localStorage.setItem('fleetflow_user', JSON.stringify(userData));
    return response.data;
  };

  const requestOtp = async (email, purpose = 'signup') => {
    const response = await axiosInstance.post('/auth/request-otp', { email, purpose });
    return response.data;
  };

  const verifyOtp = async (email, otp_code, purpose = 'signup') => {
    const response = await axiosInstance.post('/auth/verify-otp', { email, otp_code, purpose });
    if (user && user.email === email) {
      const updatedUser = { ...user, is_verified: true };
      setUser(updatedUser);
      localStorage.setItem('fleetflow_user', JSON.stringify(updatedUser));
    }
    return response.data;
  };

  const approveRole = async (pending_user_email, approved_role, otp_code) => {
    const response = await axiosInstance.post('/auth/approve-role', {
      pending_user_email, approved_role, otp_code
    });
    return response.data;
  };

  const getPendingUsers = async () => {
    const response = await axiosInstance.get('/auth/pending-users');
    return response.data;
  };

  const deleteAccount = async () => {
    await axiosInstance.delete('/auth/me');
    logout();
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('fleetflow_token');
    localStorage.removeItem('fleetflow_user');
  };

  const resetPassword = async (email, otp_code, new_password) => {
    const response = await axiosInstance.post('/auth/reset-password', { email, otp_code, new_password });
    return response.data;
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, signup, requestOtp, verifyOtp, resetPassword, approveRole, getPendingUsers, deleteAccount, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
