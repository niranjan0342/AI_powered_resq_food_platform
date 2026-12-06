import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '../services/authService';

const AuthContext = createContext(null);

export const DEMO_CREDENTIALS = {
  DONOR: { email: 'donor@resq.org', password: 'donor123', label: 'Donor (Green Harvest)' },
  NGO: { email: 'ngo@resq.org', password: 'ngo123', label: 'NGO (Hope Foundation)' },
  VOLUNTEER: { email: 'volunteer@resq.org', password: 'volunteer123', label: 'Volunteer (Arun Kumar)' },
  ADMIN: { email: 'admin@resq.org', password: 'admin123', label: 'Admin (System HQ)' }
};

const formatAuthError = (err, fallback) => {
  const detail = err?.response?.data?.detail;
  if (typeof detail === 'string' && detail.trim()) {
    return detail;
  }
  if (Array.isArray(detail) && detail.length > 0) {
    const msgs = detail.map((item) => item?.msg).filter(Boolean);
    if (msgs.length > 0) return msgs.join(' ');
  }
  if (err?.message && !err.message.startsWith('Request failed')) {
    return err.message;
  }
  return fallback;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const savedUser = localStorage.getItem('resq_user');
      return savedUser ? JSON.parse(savedUser) : null;
    } catch {
      return null;
    }
  });

  const [token, setToken] = useState(() => localStorage.getItem('resq_token') || null);
  const [isLoading, setIsLoading] = useState(true);

  // Validate existing token on initial application load
  const verifySession = useCallback(async () => {
    const savedToken = localStorage.getItem('resq_token');
    if (!savedToken) {
      setIsLoading(false);
      return;
    }

    try {
      const profile = await authService.getMe();
      setUser(profile);
      localStorage.setItem('resq_user', JSON.stringify(profile));
    } catch (err) {
      const status = err?.response?.status;
      if (status === 401 || status === 403) {
        authService.logout();
        setToken(null);
        setUser(null);
      } else {
        const savedUser = localStorage.getItem('resq_user');
        if (savedUser) {
          try {
            setUser(JSON.parse(savedUser));
          } catch {
            // ignore parse error
          }
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    verifySession();
  }, [verifySession]);

  const login = async (email, password) => {
    setIsLoading(true);
    try {
      const data = await authService.login(email, password);
      const userProfile = data.user;
      const accessToken = data.accessToken || data.access_token;

      setToken(accessToken);
      setUser(userProfile);
      localStorage.setItem('resq_token', accessToken);
      localStorage.setItem('resq_user', JSON.stringify(userProfile));
      return { success: true, user: userProfile };
    } catch (err) {
      return { success: false, error: formatAuthError(err, 'Authentication failed. Please check credentials.') };
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (userData) => {
    setIsLoading(true);
    try {
      const data = await authService.register(userData);
      const userProfile = data.user;
      const accessToken = data.accessToken || data.access_token;

      setToken(accessToken);
      setUser(userProfile);
      localStorage.setItem('resq_token', accessToken);
      localStorage.setItem('resq_user', JSON.stringify(userProfile));
      return { success: true, user: userProfile };
    } catch (err) {
      return { success: false, error: formatAuthError(err, 'Registration failed. Please check inputs.') };
    } finally {
      setIsLoading(false);
    }
  };

  const logout = () => {
    authService.logout();
    setToken(null);
    setUser(null);
  };

  const quickDemoLogin = async (roleKey) => {
    const target = DEMO_CREDENTIALS[roleKey.toUpperCase()];
    if (!target) return { success: false, error: 'Unknown role' };
    return await login(target.email, target.password);
  };

  const value = {
    user,
    token,
    isAuthenticated: !!token && !!user,
    isLoading,
    login,
    register,
    logout,
    quickDemoLogin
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
