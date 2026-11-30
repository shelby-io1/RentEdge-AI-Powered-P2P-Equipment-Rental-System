import React, { createContext, useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

const FORCED_LOGOUT_CODES = new Set(['ACCOUNT_SUSPENDED', 'ACCOUNT_DELETED', 'SESSION_EXPIRED']);

export const AuthProvider = ({ children }) => {
  const isLoggingOutRef = useRef(false);

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('rentedge_user');
    return savedUser ? JSON.parse(savedUser) : null;
  });

  const [token, setToken] = useState(() => {
    const savedToken = localStorage.getItem('rentedge_token') || null;
    if (savedToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${savedToken}`;
    }
    return savedToken;
  });

  useEffect(() => {
    if (token) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
      delete axios.defaults.headers.common['Authorization'];
    }
  }, [token]);

  const forceLogout = useCallback((reasonMessage) => {
    isLoggingOutRef.current = false;
    if (reasonMessage) {
      sessionStorage.setItem('rentedge_auth_notice', reasonMessage);
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem('rentedge_user');
    localStorage.removeItem('rentedge_token');
    delete axios.defaults.headers.common['Authorization'];
  }, []);

  const login = (userData, userToken) => {
    isLoggingOutRef.current = false;
    sessionStorage.removeItem('rentedge_auth_notice');
    setUser(userData);
    setToken(userToken);
    localStorage.setItem('rentedge_user', JSON.stringify(userData));
    localStorage.setItem('rentedge_token', userToken);
    if (userToken) {
      axios.defaults.headers.common['Authorization'] = `Bearer ${userToken}`;
    }
  };

  const logout = () => {
    isLoggingOutRef.current = true;
    sessionStorage.removeItem('rentedge_auth_notice');
    setUser(null);
    setToken(null);
    localStorage.removeItem('rentedge_user');
    localStorage.removeItem('rentedge_token');
    delete axios.defaults.headers.common['Authorization'];
  };

  const clearLoggingOut = () => {
    isLoggingOutRef.current = false;
  };

  // Global Axios interceptor: immediately log out if backend reports account suspended/deleted
  useEffect(() => {
    const interceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const errCode = error?.response?.data?.code;
        if (errCode && FORCED_LOGOUT_CODES.has(errCode) && localStorage.getItem('rentedge_token')) {
          forceLogout(
            error.response?.data?.message || 'Your session has ended. Please sign in again.'
          );
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.response.eject(interceptorId);
    };
  }, [forceLogout]);

  // Live session check for non-admin users: catches suspension/deletion within seconds
  const userId = user?.id || user?._id;
  const userRole = user?.role;
  useEffect(() => {
    if (!userId || !token || userRole === 'admin') return;

    let cancelled = false;
    const verifySession = async () => {
      try {
        const res = await axios.get('/api/auth/session', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (!cancelled && res.data?.active) {
          setUser((prev) => {
            if (!prev) return prev;
            const nextVerified = Boolean(res.data.isVerified);
            if (Boolean(prev.isVerified) !== nextVerified) {
              const updated = { ...prev, isVerified: nextVerified };
              localStorage.setItem('rentedge_user', JSON.stringify(updated));
              return updated;
            }
            return prev;
          });
        }
      } catch (err) {
        const errCode = err?.response?.data?.code;
        if (!cancelled && errCode && FORCED_LOGOUT_CODES.has(errCode)) {
          forceLogout(err.response?.data?.message || 'Your session has ended.');
        }
      }
    };

    verifySession();
    const interval = setInterval(verifySession, 4000);
    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        verifySession();
      }
    };
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    return () => {
      cancelled = true;
      clearInterval(interval);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
    };
  }, [userId, userRole, token, forceLogout]);

  return (
    <AuthContext.Provider value={{ user, token, login, logout, forceLogout, isLoggingOutRef, clearLoggingOut }}>
      {children}
    </AuthContext.Provider>
  );
};
