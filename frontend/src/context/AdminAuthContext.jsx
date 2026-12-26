import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { adminAPI, extractErrorMessage, setAdminAccessTokenProvider } from "../services/api";

const ADMIN_TOKEN_KEY = "velora_admin_jwt";
const AdminAuthContext = createContext(null);

function getStoredAdminToken() {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

function setStoredAdminToken(token) {
  try {
    if (!token) localStorage.removeItem(ADMIN_TOKEN_KEY);
    else localStorage.setItem(ADMIN_TOKEN_KEY, token);
  } catch {
    // Ignore storage error
  }
}

export function AdminAuthProvider({ children }) {
  const [adminUser, setAdminUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setAdminAccessTokenProvider(() => getStoredAdminToken());
    const handleExpired = () => {
      setStoredAdminToken(null);
      setAdminUser(null);
    };
    window.addEventListener("velora:admin-auth-expired", handleExpired);
    return () => {
      setAdminAccessTokenProvider(null);
      window.removeEventListener("velora:admin-auth-expired", handleExpired);
    };
  }, []);

  useEffect(() => {
    const token = getStoredAdminToken();
    if (!token) {
      setLoading(false);
      return;
    }

    let active = true;
    adminAPI
      .verifyMe(token)
      .then((res) => {
        if (active) setAdminUser(res.data.admin);
      })
      .catch(() => {
        setStoredAdminToken(null);
        if (active) setAdminUser(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const adminLogin = useCallback(async (email, password) => {
    try {
      const res = await adminAPI.login({ email: email.trim(), password });
      setStoredAdminToken(res.data.token);
      setAdminUser(res.data.admin);
      return res.data.admin;
    } catch (err) {
      setStoredAdminToken(null);
      setAdminUser(null);
      throw new Error(extractErrorMessage(err, "Invalid administrator email or password."));
    }
  }, []);

  const adminLogout = useCallback(async () => {
    try {
      if (getStoredAdminToken()) {
        await adminAPI.logout();
      }
    } catch {
      // Ignore network error during logout cleanup
    } finally {
      setStoredAdminToken(null);
      setAdminUser(null);
    }
  }, []);

  return (
    <AdminAuthContext.Provider
      value={{
        adminUser,
        loading,
        isAdminAuthenticated: Boolean(adminUser && getStoredAdminToken()),
        adminLogin,
        adminLogout,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
