import React, { createContext, useContext, useState, useEffect } from 'react';
import { authApi } from '../api/auth';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(() => localStorage.getItem('modellab_token'));
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('modellab_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handleUnauthorized = () => {
      setToken(null);
      setUser(null);
      localStorage.removeItem('modellab_token');
      localStorage.removeItem('modellab_user');
    };

    window.addEventListener('auth:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('auth:unauthorized', handleUnauthorized);
  }, []);

  const login = async (email, password) => {
    setLoading(true);
    localStorage.removeItem('modellab_token');
    localStorage.removeItem('modellab_user');
    try {
      const data = await authApi.login(email, password);
      const accessToken = data.access_token;
      const userData = { email, username: email.split('@')[0] };

      setToken(accessToken);
      setUser(userData);

      localStorage.setItem('modellab_token', accessToken);
      localStorage.setItem('modellab_user', JSON.stringify(userData));
      return { success: true };
    } finally {
      setLoading(false);
    }
  };

  const loginDemo = () => {
    const demoToken = 'demo-preview-jwt-token';
    const demoUser = { email: 'sehaj@modellab.ai', username: 'Sehaj' };
    setToken(demoToken);
    setUser(demoUser);
    localStorage.setItem('modellab_token', demoToken);
    localStorage.setItem('modellab_user', JSON.stringify(demoUser));
    return { success: true };
  };

  const register = async (email, password) => {
    setLoading(true);
    localStorage.removeItem('modellab_token');
    localStorage.removeItem('modellab_user');
    try {
      const data = await authApi.register(email, password);
      return data;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    localStorage.removeItem('modellab_token');
    localStorage.removeItem('modellab_user');
  };

  const value = {
    user,
    token,
    isDemo: token === 'demo-preview-jwt-token',
    isAuthenticated: Boolean(token),
    loading,
    login,
    loginDemo,
    register,
    logout,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
