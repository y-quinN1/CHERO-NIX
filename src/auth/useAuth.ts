import { createContext, useContext } from 'react';
import type { Dispatch, SetStateAction } from 'react';
import type { PublicAccountUser, RegisterPayload } from '../types/domain';

export interface AuthContextValue {
  user: PublicAccountUser | null;
  ready: boolean;
  notice: string;
  setNotice: Dispatch<SetStateAction<string>>;
  refresh: () => Promise<PublicAccountUser | null>;
  login: (identifier: string, password: string) => Promise<PublicAccountUser>;
  register: (payload: RegisterPayload) => Promise<PublicAccountUser>;
  enterDemo: () => Promise<PublicAccountUser>;
  logout: () => Promise<void>;
  setUser: Dispatch<SetStateAction<PublicAccountUser | null>>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth requiere AuthProvider');
  return ctx;
}
