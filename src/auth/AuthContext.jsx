import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from './api';
import { AuthContext } from './useAuth';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);
  const [notice, setNotice] = useState('');

  const refresh = useCallback(async () => {
    try {
      const data = await api('/api/auth/me');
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
    api('/api/auth/me')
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

  const login = useCallback(async (identifier, password) => {
    const data = await api('/api/auth/login', { method: 'POST', body: { identifier, password } });
    setUser(data.user);
    setNotice(data.message);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await api('/api/auth/register', { method: 'POST', body: payload });
    setUser(data.user);
    setNotice(data.message);
    return data.user;
  }, []);

  const enterDemo = useCallback(async () => {
    const data = await api('/api/auth/demo', { method: 'POST' });
    setUser(data.user);
    setNotice(data.message);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await api('/api/auth/logout', { method: 'POST' });
    setUser(null);
    setNotice('Sesión cerrada.');
  }, []);

  const value = useMemo(
    () => ({ user, ready, notice, setNotice, refresh, login, register, enterDemo, logout, setUser }),
    [user, ready, notice, refresh, login, register, enterDemo, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
