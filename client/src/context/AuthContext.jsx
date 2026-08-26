import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, tokenStore } from '../lib/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [usage, setUsage] = useState(null);
  // "loading" only covers the initial token check, so protected routes do not
  // flash the login screen on a hard refresh.
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  const loadSession = useCallback(async () => {
    if (!tokenStore.get()) {
      setUser(null);
      setUsage(null);
      return;
    }
    try {
      const { user: freshUser, usage: freshUsage } = await api.me();
      setUser(freshUser);
      setUsage(freshUsage);
    } catch {
      // An expired or tampered token is worth nothing; drop it.
      tokenStore.clear();
      setUser(null);
      setUsage(null);
    }
  }, []);

  useEffect(() => {
    loadSession().finally(() => setLoading(false));
  }, [loadSession]);

  const authenticate = useCallback(async (action, credentials) => {
    const { token, user: nextUser } = await api[action](credentials);
    tokenStore.set(token);
    setUser(nextUser);
    // Usage arrives with the first /me call right after sign-in.
    const { usage: freshUsage } = await api.me();
    setUsage(freshUsage);
    return nextUser;
  }, []);

  const value = useMemo(
    () => ({
      user,
      usage,
      loading,
      isAuthenticated: Boolean(user),
      isPro: user?.plan === 'pro',
      login: (credentials) => authenticate('login', credentials),
      register: (credentials) => authenticate('register', credentials),
      logout: () => {
        tokenStore.clear();
        setUser(null);
        setUsage(null);
      },
      refresh: loadSession,
    }),
    [user, usage, loading, authenticate, loadSession],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used inside an AuthProvider');
  return context;
}
