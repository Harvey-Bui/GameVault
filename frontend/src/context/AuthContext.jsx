// Holds the logged-in user. The JWT lives in localStorage; on page load we
// call GET /api/auth/me to restore the session.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    if (!tokenStore.get()) { setUser(null); return null; }
    try {
      const me = await authApi.me();
      setUser(me);
      return me;
    } catch {
      tokenStore.clear();
      setUser(null);
      return null;
    }
  }, []);

  useEffect(() => { refreshUser().finally(() => setLoading(false)); }, [refreshUser]);

  // Any 401 from the API (expired token) logs the user out.
  useEffect(() => {
    const onUnauthorized = () => { tokenStore.clear(); setUser(null); };
    window.addEventListener('gamevault:unauthorized', onUnauthorized);
    return () => window.removeEventListener('gamevault:unauthorized', onUnauthorized);
  }, []);

  const login = useCallback(async (loginId, password) => {
    const { data, message } = await authApi.login(loginId, password);
    tokenStore.set(data.token);
    await refreshUser();
    return message;
  }, [refreshUser]);

  const register = useCallback(async (body) => {
    const { data, message } = await authApi.register(body);
    tokenStore.set(data.token);
    await refreshUser();
    return message;
  }, [refreshUser]);

  const logout = useCallback(() => {
    tokenStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(() => ({
    user, loading, isAdmin: user?.role === 'admin', login, register, logout, refreshUser,
  }), [user, loading, login, register, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
