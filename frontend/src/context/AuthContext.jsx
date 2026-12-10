import { useEffect, useState, useCallback, useMemo } from "react";
import toast from "react-hot-toast";
import { authApi } from "../api/wmsApi";
import { AuthContext } from "./authContextInstance";

function readStoredUser() {
  try {
    const raw = localStorage.getItem("wms_user");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem("wms_token"));
  const [user, setUser] = useState(() => readStoredUser());
  const [initializing, setInitializing] = useState(Boolean(localStorage.getItem("wms_token")));

  const clearSession = useCallback(() => {
    localStorage.removeItem("wms_token");
    localStorage.removeItem("wms_user");
    setToken(null);
    setUser(null);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => {
      clearSession();
      toast.error("Session expired. Please sign in again.");
    };
    window.addEventListener("wms:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("wms:unauthorized", handleUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      if (!token) {
        if (active) setInitializing(false);
        return;
      }
      try {
        const res = await authApi.getMe();
        if (active) {
          setUser(res.data);
          localStorage.setItem("wms_user", JSON.stringify(res.data));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setInitializing(false);
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = useCallback(async (email, password) => {
    const res = await authApi.login({ email, password });
    const { accessToken, user: loggedUser } = res.data;
    localStorage.setItem("wms_token", accessToken);
    localStorage.setItem("wms_user", JSON.stringify(loggedUser));
    setToken(accessToken);
    setUser(loggedUser);
    return loggedUser;
  }, []);

  const logout = useCallback(() => {
    clearSession();
    toast.success("Logged out");
  }, [clearSession]);

  const value = useMemo(
    () => ({
      token,
      user,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === "ADMIN",
      initializing,
      login,
      logout,
    }),
    [token, user, initializing, login, logout]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
