import { createContext, useContext, useState, useCallback } from 'react';
import api, { clearStoredAuth } from '../services/api';

const AuthContext = createContext(null);

const readStoredUser = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  return {
    token,
    role: (localStorage.getItem('userRole') || '').toUpperCase(),
    fullName: localStorage.getItem('username') || '',
    email: localStorage.getItem('email') || '',
  };
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(readStoredUser);

  const login = useCallback((data) => {
    const role = (data.role || '').toUpperCase();
    localStorage.setItem('token', data.token);
    localStorage.setItem('userRole', role);
    localStorage.setItem('username', data.fullName || '');
    localStorage.setItem('email', data.email || '');
    setUser({
      token: data.token,
      role,
      fullName: data.fullName || '',
      email: data.email || '',
    });
  }, []);

  const updateUserName = useCallback((fullName) => {
    localStorage.setItem('username', fullName || '');
    setUser((prev) => (prev ? { ...prev, fullName: fullName || '' } : prev));
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // Ignore network/token errors during logout
    } finally {
      clearStoredAuth();
      setUser(null);
    }
  }, []);

  const value = {
    user,
    isLoggedIn: Boolean(user?.token),
    isAdmin: user?.role === 'ADMIN',
    login,
    logout,
    updateUserName,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
};
