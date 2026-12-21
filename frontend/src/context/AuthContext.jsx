import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import adminAuthService from '../services/adminAuthService';
import authService from '../services/authService';
import { ADMIN_TOKEN_KEY, TOKEN_KEY } from '../services/api';
import { useToast } from './ToastContext';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [admin, setAdmin] = useState(null);
  const [loading, setLoading] = useState(!!(localStorage.getItem(TOKEN_KEY) || localStorage.getItem(ADMIN_TOKEN_KEY)));

  useEffect(() => {
    const checks = [];
    if (localStorage.getItem(TOKEN_KEY)) {
      checks.push(authService.me()
        .then(setUser)
        .catch(() => localStorage.removeItem(TOKEN_KEY)));
    }
    if (localStorage.getItem(ADMIN_TOKEN_KEY)) {
      checks.push(adminAuthService.me()
        .then(setAdmin)
        .catch(() => localStorage.removeItem(ADMIN_TOKEN_KEY)));
    }
    Promise.all(checks).finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (creds) => {
    const { token, user: u } = await authService.login(creds);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdmin(null);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    return u;
  }, []);

  const register = useCallback(async (data) => {
    const { token, user: u } = await authService.register(data);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setAdmin(null);
    localStorage.setItem(TOKEN_KEY, token);
    setUser(u);
    return u;
  }, []);

  const logout = useCallback(() => {
    const request = authService.logout();
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    setUser(null);
    setAdmin(null);
    return request.catch((error) => {
      toast(`Déconnexion locale effectuée, mais la session serveur n’a pas pu être révoquée : ${error.message}`, 'error');
    });
  }, [toast]);

  const adminLogin = useCallback(async (credentials) => {
    const { token, user: administrator } = await adminAuthService.login(credentials);
    localStorage.removeItem(TOKEN_KEY);
    setUser(null);
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    setAdmin(administrator);
    return administrator;
  }, []);

  const adminLogout = useCallback(async () => {
    try {
      await adminAuthService.logout();
    } finally {
      localStorage.removeItem(ADMIN_TOKEN_KEY);
      setAdmin(null);
    }
  }, []);

  const isAdmin = !!admin && !user;
  const value = useMemo(
    () => ({ user, setUser, admin, loading, login, register, logout, adminLogin, adminLogout, isAdmin }),
    [user, admin, loading, login, register, logout, adminLogin, adminLogout, isAdmin]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
