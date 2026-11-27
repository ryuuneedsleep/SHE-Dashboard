/**
 * SPLD SAFETY - AuthContext Instance
 * Separated to satisfy react-refresh/only-export-components
 */

import { createContext } from 'react';
import type { AdminUser, LoginCredentials } from '../types/auth.ts';

export type AuthRole = 'admin' | 'guest' | null;

export interface AuthContextType {
  user: AdminUser | null;
  role: AuthRole;
  isAuthenticated: boolean;
  isGuest: boolean;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<void>;
  logout: () => Promise<void>;
  enterGuestMode: () => void;
  exitGuestMode: () => void;
  checkSession: () => Promise<void>;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);
