import { createContext, useContext, useEffect, useState, useCallback } from "react";
import api, { getToken, setToken, clearToken, sessionRole } from "@/lib/api";

const AuthContext = createContext(null);

/** The login used on one panel: that role's own login, or an admin. */
export function AuthProvider({ role, children }) {
  const [user, setUser] = useState(undefined); // undefined = loading, null = anon
  const [offline, setOffline] = useState(false); // saved login, but the server can't be reached yet

  const loadMe = useCallback(async () => {
    // A refused token is removed in lib/api.js, so an expired admin login falls back to the panel's own
    for (let token = getToken(sessionRole()), last = null; token && token !== last; last = token, token = getToken(sessionRole())) {
      try {
        const { data } = await api.get("/auth/me");
        setOffline(false);
        setUser(data.role === role || data.role === "admin" ? data : null);
        return;
      } catch (err) {
        // Server down or restarting: keep the saved login and try again, don't show the login form
        if (err?.response?.status !== 401) { setOffline(true); return; }
        /* refused: try the other login, if there is one */
      }
    }
    setOffline(false);
    setUser(null);
  }, [role]);

  useEffect(() => { loadMe(); }, [loadMe]);

  useEffect(() => {
    if (!offline) return undefined;
    const timer = setInterval(loadMe, 3000);
    return () => clearInterval(timer);
  }, [offline, loadMe]);

  const login = (data) => {
    setToken(data.user.role, data.token);
    setUser(data.user);
  };

  const logout = () => {
    clearToken(user.role);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, offline, login, logout, refresh: loadMe }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
