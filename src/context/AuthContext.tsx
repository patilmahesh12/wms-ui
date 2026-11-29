import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { User } from '@/types';
import {
  authApi,
  getStoredToken,
  setStoredToken,
  getStoredUser,
  setStoredUser,
  AUTH_UNAUTHORIZED_EVENT,
} from '@/api/client';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  sessionExpiredMessage: string | null;
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  clearSessionMessage: () => void;
  isAdmin: boolean;
  isAuditor: boolean;
  isTechnician: boolean;
  canAccessDashboard: boolean;
  canAccessUsers: boolean;
  canOperateStock: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [token, setToken] = useState<string | null>(getStoredToken());
  const [user, setUser] = useState<User | null>(getStoredUser());
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionExpiredMessage, setSessionExpiredMessage] = useState<string | null>(null);

  const clearSession = useCallback((message?: string) => {
    setStoredToken(null);
    setStoredUser(null);
    setToken(null);
    setUser(null);
    if (message) {
      setSessionExpiredMessage(message);
    }
  }, []);

  // Validate stored token on application startup
  useEffect(() => {
    let isMounted = true;
    const validateCurrentSession = async () => {
      const storedToken = getStoredToken();
      if (!storedToken) {
        if (isMounted) setIsLoading(false);
        return;
      }

      try {
        const currentUser = await authApi.me();
        if (isMounted) {
          setUser(currentUser);
          setStoredUser(currentUser);
          setIsLoading(false);
        }
      } catch (err) {
        if (isMounted) {
          clearSession('Your session has expired. Please sign in again.');
          setIsLoading(false);
        }
      }
    };

    validateCurrentSession();

    // Listen for 401 unauthorized events across any API calls
    const handleUnauthorized = () => {
      clearSession('Your session has expired. Please sign in again.');
    };

    window.addEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      isMounted = false;
      window.removeEventListener(AUTH_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [clearSession]);

  const login = async (username: string, password: string): Promise<User> => {
    setSessionExpiredMessage(null);
    const authData = await authApi.login(username, password);
    setStoredToken(authData.token);
    setStoredUser(authData.user);
    setToken(authData.token);
    setUser(authData.user);
    return authData.user;
  };

  const logout = async () => {
    try {
      if (token) {
        await authApi.logout();
      }
    } catch {
      // Ignore network errors on logout
    } finally {
      clearSession();
    }
  };

  const clearSessionMessage = () => {
    setSessionExpiredMessage(null);
  };

  const isAdmin = user?.role === 'admin';
  const isAuditor = user?.role === 'auditor';
  const isTechnician = user?.role === 'technician';
  const canAccessDashboard = isAdmin || isAuditor;
  const canAccessUsers = isAdmin;
  const canOperateStock = isAdmin || isTechnician;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isLoading,
        sessionExpiredMessage,
        login,
        logout,
        clearSessionMessage,
        isAdmin,
        isAuditor,
        isTechnician,
        canAccessDashboard,
        canAccessUsers,
        canOperateStock,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
