/**
 * SPLD SAFETY - Authentication Context Provider Component
 * Clearly separates Administrator Authenticated, Guest Mode, and Unauthenticated states
 */

import React, { useState, useEffect, useCallback } from 'react';
import type { AdminUser, LoginCredentials } from '../types/auth.ts';
import { authService } from '../services/authService.ts';
import { AuthContext, type AuthRole } from './authContextInstance.ts';

const GUEST_STORAGE_KEY = 'spld_guest_mode';

function readGuestFlag(): boolean {
  try {
    return typeof sessionStorage !== 'undefined' && sessionStorage.getItem(GUEST_STORAGE_KEY) === 'true';
  } catch {
    return false;
  }
}

function writeGuestFlag(enabled: boolean): void {
  try {
    if (typeof sessionStorage === 'undefined') return;
    if (enabled) {
      sessionStorage.setItem(GUEST_STORAGE_KEY, 'true');
    } else {
      sessionStorage.removeItem(GUEST_STORAGE_KEY);
    }
  } catch {
    // Ignore storage access errors
  }
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<AdminUser | null>(null);
  const [isGuest, setIsGuest] = useState<boolean>(() => readGuestFlag());
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const checkSession = useCallback(async () => {
    try {
      const activeUser = await authService.getMe();
      setUser(activeUser);
      if (activeUser) {
        writeGuestFlag(false);
        setIsGuest(false);
      }
    } catch {
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    let isMounted = true;
    authService
      .getMe()
      .then((activeUser) => {
        if (isMounted) {
          setUser(activeUser);
          if (activeUser) {
            writeGuestFlag(false);
            setIsGuest(false);
          }
          setIsLoading(false);
        }
      })
      .catch(() => {
        if (isMounted) {
          setUser(null);
          setIsLoading(false);
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const login = async (credentials: LoginCredentials) => {
    const activeUser = await authService.login(credentials);
    writeGuestFlag(false);
    setIsGuest(false);
    setUser(activeUser);
  };

  const logout = async () => {
    await authService.logout();
    writeGuestFlag(false);
    setIsGuest(false);
    setUser(null);
  };

  const enterGuestMode = () => {
    writeGuestFlag(true);
    setUser(null);
    setIsGuest(true);
    setIsLoading(false);
  };

  const exitGuestMode = () => {
    writeGuestFlag(false);
    setIsGuest(false);
    setUser(null);
  };

  const isAuthenticated = Boolean(user);
  const effectiveGuest = !isAuthenticated && isGuest;
  const role: AuthRole = isAuthenticated ? 'admin' : effectiveGuest ? 'guest' : null;

  return (
    <AuthContext.Provider
      value={{
        user,
        role,
        isAuthenticated,
        isGuest: effectiveGuest,
        isLoading,
        login,
        logout,
        enterGuestMode,
        exitGuestMode,
        checkSession,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export default AuthProvider;
