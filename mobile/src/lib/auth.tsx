import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api, ApiError } from './api';
import { storage } from './storage';
import type { User } from './types';

interface AuthState {
  user: User | null;
  token: string | null;
  signIn: (path: 'login' | 'register', body: Record<string, unknown>) => Promise<void>;
  signOut: () => Promise<void>;
  setBalance: (balance: number) => void;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthState | null>(null);
const KEY = 'pacific.token';

export function AuthProvider({ children }: { children: ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const clear = useCallback(async () => {
    setToken(null);
    setUser(null);
    await storage.set(KEY, null);
  }, []);

  useEffect(() => {
    (async () => {
      const saved = await storage.get(KEY);
      if (!saved) return;
      try {
        const { user } = await api<{ user: User }>('/me', { token: saved });
        setToken(saved);
        setUser(user);
      } catch (error) {
        // Keep the token if the server is merely unreachable.
        if (error instanceof ApiError && error.status === 401) await clear();
        else setToken(saved);
      }
    })();
  }, [clear]);

  const refresh = useCallback(async () => {
    if (!token) return;
    try {
      setUser((await api<{ user: User }>('/me', { token })).user);
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) await clear();
    }
  }, [token, clear]);

  // Settlement happens on the server, so poll for balance changes.
  useEffect(() => {
    const id = setInterval(refresh, 5000);
    return () => clearInterval(id);
  }, [refresh]);

  const value = useMemo<AuthState>(() => ({
    user, token, refresh,
    async signIn(path, body) {
      const result = await api<{ token: string; user: User }>(`/auth/${path}`, { body });
      await storage.set(KEY, result.token);
      setToken(result.token);
      setUser(result.user);
    },
    async signOut() {
      await api('/auth/logout', { method: 'POST', token }).catch(() => {});
      await clear();
    },
    setBalance: (balance) => setUser((current) => (current ? { ...current, balance } : current)),
  }), [user, token, refresh, clear]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext)!;
