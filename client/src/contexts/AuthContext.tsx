import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User } from '../types';
import { getMeApi, loginApi, registerApi, logoutApi, updateProfileApi } from '../lib/api';

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  backendError: string | null;
  login: (emailOrUsername: string, password: string) => Promise<void>;
  register: (fullName: string, username: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateProfile: (data: { displayName?: string; bio?: string; avatarUrl?: string }) => Promise<void>;
  refreshUser: () => Promise<void>;
  retryAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [backendError, setBackendError] = useState<string | null>(null);

  const initAuth = useCallback(async () => {
    setIsLoading(true);
    setBackendError(null);
    try {
      const me = await getMeApi();
      setUser(me);
      if (me) {
        localStorage.setItem('zonic_user', JSON.stringify(me));
      } else {
        localStorage.removeItem('zonic_user');
      }
    } catch (err: unknown) {
      console.warn('[Auth] Backend unreachable or request failed:', err);
      const message = err instanceof Error ? err.message : 'Unable to connect to the authentication service';
      setBackendError(message);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    initAuth();
  }, [initAuth]);

  const refreshUser = useCallback(async () => {
    try {
      const me = await getMeApi();
      setUser(me);
      if (me) {
        localStorage.setItem('zonic_user', JSON.stringify(me));
      } else {
        localStorage.removeItem('zonic_user');
      }
    } catch (err) {
      console.warn('[Auth] Failed to refresh user:', err);
    }
  }, []);

  const login = async (emailOrUsername: string, password: string) => {
    const u = await loginApi(emailOrUsername, password);
    setUser(u);
    setBackendError(null);
    localStorage.setItem('zonic_user', JSON.stringify(u));
  };

  const register = async (fullName: string, username: string, email: string, password: string) => {
    const u = await registerApi(fullName, username, email, password);
    setUser(u);
    setBackendError(null);
    localStorage.setItem('zonic_user', JSON.stringify(u));
  };

  const logout = async () => {
    try {
      await logoutApi();
    } catch (err) {
      console.warn('[Auth] Logout API error (proceeding with local cleanup):', err);
    } finally {
      setUser(null);
      localStorage.removeItem('zonic_user');
    }
  };

  const updateProfile = async (data: { displayName?: string; bio?: string; avatarUrl?: string }) => {
    const u = await updateProfileApi(data);
    setUser(u);
    localStorage.setItem('zonic_user', JSON.stringify(u));
  };

  return (
    <AuthContext.Provider value={{
      user,
      isLoading,
      isAuthenticated: !!user,
      backendError,
      login,
      register,
      logout,
      updateProfile,
      refreshUser,
      retryAuth: initAuth,
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
