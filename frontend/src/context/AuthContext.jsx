import React, {
  createContext, useContext, useEffect, useState,
} from 'react';
import { apiClient } from '../api/client';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const stored = window.localStorage.getItem('auth');
    if (stored) {
      try {
        const parsed = JSON.parse(stored);
        if (parsed.token) {
          setToken(parsed.token);
          setUser(parsed.user || null);
          apiClient.defaults.headers.common.Authorization = `Bearer ${parsed.token}`;
        }
      } catch (e) {
        // ignore bad storage
      }
    }
    setLoading(false);
  }, []);

  const login = (payload) => {
    setToken(payload.token);
    setUser(payload.user);
    apiClient.defaults.headers.common.Authorization = `Bearer ${payload.token}`;
    window.localStorage.setItem('auth', JSON.stringify(payload));
  };

  const logout = () => {
    setToken(null);
    setUser(null);
    delete apiClient.defaults.headers.common.Authorization;
    window.localStorage.removeItem('auth');
  };

  const value = {
    user,
    token,
    loading,
    login,
    logout,
    isAuthenticated: !!token,
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}


