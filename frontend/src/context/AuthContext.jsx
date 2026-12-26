import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { authAPI, getStoredToken, setStoredToken } from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const loadSession = useCallback(async () => {
    const token = getStoredToken();
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const res = await authAPI.getProfile();
      setUser(res.data);
    } catch {
      setStoredToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSession();
    const handleExpired = () => setUser(null);
    window.addEventListener("velora:auth-expired", handleExpired);
    return () => window.removeEventListener("velora:auth-expired", handleExpired);
  }, [loadSession]);

  const login = useCallback(async (email, password, requireAdmin = false) => {
    const res = await authAPI.login({ email, password, require_admin: requireAdmin });
    setStoredToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authAPI.register(payload);
    setStoredToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  }, []);

  const logout = useCallback(async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore network error on logout cleanup
    } finally {
      setStoredToken(null);
      setUser(null);
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    const res = await authAPI.getProfile();
    setUser(res.data);
    return res.data;
  }, []);

  const updateUser = useCallback((nextUser) => {
    setUser(nextUser);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: Boolean(user?.is_admin || user?.role === "admin"),
        login,
        register,
        logout,
        refreshProfile,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
