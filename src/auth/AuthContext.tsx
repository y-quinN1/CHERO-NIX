import React, { useCallback, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import type { PublicAccountUser, RegisterPayload } from '../types/domain';
import { api } from './api';
import { AuthContext } from './useAuth';

interface AuthApiPayload {
  user: PublicAccountUser;
  message?: string;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicAccountUser | null>(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async (): Promise<PublicAccountUser | null> => {
    try {
      const data = await api<AuthApiPayload>('/api/auth/me');
      setUser(data.user);
      return data.user;
    } catch {
      setUser(null);
      return null;
    } finally {
      setReady(true);
    }
  }, []);

  useEffect(() => {
    let active = true;
    api<AuthApiPayload>('/api/auth/me')
      .then((data) => {
        if (active) setUser(data.user);
      })
      .catch(() => {
        if (active) setUser(null);
      })
      .finally(() => {
        if (active) setReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(
    async (identifier: string, password: string): Promise<PublicAccountUser> => {
      const data = await api<AuthApiPayload>('/api/auth/login', {
        method: 'POST',
        body: { identifier, password },
      });
      setUser(data.user);
      setNotice(data.message || '');
      return data.user;
    },
    [],
  );

  const register = useCallback(async (payload: RegisterPayload): Promise<PublicAccountUser> => {
    const data = await api<AuthApiPayload>('/api/auth/register', {
      method: 'POST',
      body: { ...payload },
    });
    setUser(data.user);
    setNotice(data.message || '');
    return data.user;
  }, []);

  const enterDemo = useCallback(async (): Promise<PublicAccountUser> => {
    const data = await api<AuthApiPayload>('/api/auth/demo', { method: 'POST' });
    setUser(data.user);
    setNotice(data.message || '');
    return data.user;
  }, []);

  const logout = useCallback(async (): Promise<void> => {
    await api('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setNotice('Sesión cerrada.');
  }, []);

  const value = useMemo(
    () => ({
      user,
      ready,
      notice,
      setNotice,
      refresh,
      login,
      register,
      enterDemo,
      logout,
      setUser,
    }),
    [user, ready, notice, refresh, login, register, enterDemo, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
