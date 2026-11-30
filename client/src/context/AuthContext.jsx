import React, { createContext, useState, useEffect, useRef } from 'react';
import axios from 'axios';

export const AuthContext = createContext();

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

  const login = (userData, userToken) => {
    isLoggingOutRef.current = false;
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
    setUser(null);
    setToken(null);
    localStorage.removeItem('rentedge_user');
    localStorage.removeItem('rentedge_token');
    delete axios.defaults.headers.common['Authorization'];
  };

  const clearLoggingOut = () => {
    isLoggingOutRef.current = false;
  };

  return (
    <AuthContext.Provider value={{ user, token, login, logout, isLoggingOutRef, clearLoggingOut }}>
      {children}
    </AuthContext.Provider>
  );
};
