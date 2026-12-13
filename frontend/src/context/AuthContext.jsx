import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import * as authService from '../services/authService';
import { setUnauthorizedHandler } from '../services/apiClient';
import { tokenStorage } from '../utils/tokenStorage';

export const AuthContext = createContext(null);

/**
 * Holds the logged-in user. On first load it restores the session from the
 * stored token by asking the API who the token belongs to.
 * status: 'loading' while restoring, then 'ready'.
 */
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState(() => (tokenStorage.get() ? 'loading' : 'ready'));

  const logout = useCallback(() => {
    tokenStorage.clear();
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
  }, [logout]);

  useEffect(() => {
    if (!tokenStorage.get()) return;
    let cancelled = false;
    authService
      .fetchCurrentUser()
      .then((currentUser) => !cancelled && setUser(currentUser))
      .catch(() => !cancelled && tokenStorage.clear())
      .finally(() => !cancelled && setStatus('ready'));
    return () => {
      cancelled = true;
    };
  }, []);

  const startSession = useCallback(({ token, user: sessionUser }) => {
    tokenStorage.set(token);
    setUser(sessionUser);
    return sessionUser;
  }, []);

  const login = useCallback(
    async (credentials) => startSession(await authService.login(credentials)),
    [startSession],
  );

  const register = useCallback(
    async (details) => startSession(await authService.register(details)),
    [startSession],
  );

  const value = useMemo(
    () => ({
      user,
      status,
      isAuthenticated: Boolean(user),
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
    }),
    [user, status, login, register, logout],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
