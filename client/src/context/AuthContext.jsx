import React, { createContext, useState, useEffect, useRef, useCallback } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

const FORCED_LOGOUT_CODES = new Set(['ACCOUNT_SUSPENDED', 'ACCOUNT_DELETED', 'SESSION_EXPIRED']);

const USER_KEY = 'rentedge_user';
const TOKEN_KEY = 'rentedge_token';
const ADMIN_USER_KEY = 'rentedge_admin_user';
const ADMIN_TOKEN_KEY = 'rentedge_admin_token';

const safeParse = (raw) => {
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
};

// One-time migration if a previous session saved an admin account into rentedge_user
const migrateLegacyAdminSession = () => {
  const savedUser = safeParse(localStorage.getItem(USER_KEY));
  if (savedUser?.role === 'admin') {
    const savedToken = localStorage.getItem(TOKEN_KEY);
    if (!localStorage.getItem(ADMIN_USER_KEY)) {
      localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(savedUser));
      if (savedToken) localStorage.setItem(ADMIN_TOKEN_KEY, savedToken);
    }
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }
};

export const AuthProvider = ({ children }) => {
  migrateLegacyAdminSession();

  const isLoggingOutRef = useRef(false);

  const [user, setUser] = useState(() => {
    const parsed = safeParse(localStorage.getItem(USER_KEY));
    return parsed && parsed.role !== 'admin' ? parsed : null;
  });

  const [token, setToken] = useState(() => {
    const parsed = safeParse(localStorage.getItem(USER_KEY));
    return parsed && parsed.role !== 'admin' ? (localStorage.getItem(TOKEN_KEY) || null) : null;
  });

  const [adminUser, setAdminUser] = useState(() => {
    const parsed = safeParse(localStorage.getItem(ADMIN_USER_KEY));
    return parsed?.role === 'admin' ? parsed : null;
  });

  const [adminToken, setAdminToken] = useState(() => {
    const parsed = safeParse(localStorage.getItem(ADMIN_USER_KEY));
    return parsed?.role === 'admin' ? (localStorage.getItem(ADMIN_TOKEN_KEY) || null) : null;
  });

  const tokenRef = useRef(token);
  const adminTokenRef = useRef(adminToken);

  useEffect(() => {
    tokenRef.current = token;
  }, [token]);

  useEffect(() => {
    adminTokenRef.current = adminToken;
  }, [adminToken]);

  const forceLogout = useCallback((reasonMessage) => {
    isLoggingOutRef.current = false;
    if (reasonMessage) {
      sessionStorage.setItem('rentedge_auth_notice', reasonMessage);
    }
    setUser(null);
    setToken(null);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }, []);

  const adminLogin = useCallback((adminData, adminJwt) => {
    isLoggingOutRef.current = false;
    setAdminUser(adminData);
    setAdminToken(adminJwt);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(adminData));
    if (adminJwt) {
      localStorage.setItem(ADMIN_TOKEN_KEY, adminJwt);
    }
  }, []);

  const adminLogout = useCallback(() => {
    isLoggingOutRef.current = true;
    setAdminUser(null);
    setAdminToken(null);
    localStorage.removeItem(ADMIN_USER_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
  }, []);

  const login = useCallback((userData, userToken) => {
    if (userData?.role === 'admin') {
      adminLogin(userData, userToken);
      return;
    }
    isLoggingOutRef.current = false;
    sessionStorage.removeItem('rentedge_auth_notice');
    setUser(userData);
    setToken(userToken);
    localStorage.setItem(USER_KEY, JSON.stringify(userData));
    if (userToken) {
      localStorage.setItem(TOKEN_KEY, userToken);
    }
  }, [adminLogin]);

  const logout = useCallback(() => {
    isLoggingOutRef.current = true;
    sessionStorage.removeItem('rentedge_auth_notice');
    setUser(null);
    setToken(null);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(TOKEN_KEY);
  }, []);

  const clearLoggingOut = useCallback(() => {
    isLoggingOutRef.current = false;
  }, []);

  // Route-aware Axios request interceptor: sends adminToken on /api/admin/* and user token everywhere else
  useEffect(() => {
    delete axios.defaults.headers.common['Authorization'];

    const reqInterceptorId = axios.interceptors.request.use((config) => {
      if (!config.headers) config.headers = {};
      if (!config.headers.Authorization) {
        const reqUrl = String(config.url || '');
        const isAdminReq = reqUrl.includes('/api/admin');
        const activeJwt = isAdminReq ? adminTokenRef.current : tokenRef.current;
        if (activeJwt) {
          config.headers.Authorization = `Bearer ${activeJwt}`;
        }
      }
      return config;
    });

    const resInterceptorId = axios.interceptors.response.use(
      (response) => response,
      (error) => {
        const reqUrl = String(error?.config?.url || '');
        const errCode = error?.response?.data?.code;
        if (
          !reqUrl.includes('/api/admin') &&
          errCode &&
          FORCED_LOGOUT_CODES.has(errCode) &&
          localStorage.getItem(TOKEN_KEY)
        ) {
          forceLogout(
            error.response?.data?.message || 'Your session has ended. Please sign in again.'
          );
        }
        return Promise.reject(error);
      }
    );

    return () => {
      axios.interceptors.request.eject(reqInterceptorId);
      axios.interceptors.response.eject(resInterceptorId);
    };
  }, [forceLogout]);

  // Live session check for normal users: catches suspension/deletion within seconds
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
              localStorage.setItem(USER_KEY, JSON.stringify(updated));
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
    <AuthContext.Provider
      value={{
        user,
        token,
        adminUser,
        adminToken,
        login,
        logout,
        adminLogin,
        adminLogout,
        forceLogout,
        isLoggingOutRef,
        clearLoggingOut
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
