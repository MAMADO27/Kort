import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getCurrentAccount,
  loginAccount,
  logoutAccount,
  refreshAccountSession,
  registerAccount,
} from "../api/auth_api.js";
import {
  configureAuthHandlers,
  refreshSessionOnce,
  setApiAccessToken,
} from "../api/client.js";

const AuthContext = createContext(null);
const RECENT_LINKS_KEY = "bitly.recentLinks";

export function AuthProvider({ children }) {
  const [accessToken, setAccessToken] = useState(null);
  const [user, setUser] = useState(null);
  const [apiKey, setApiKey] = useState("");
  const [checkingSession, setCheckingSession] = useState(true);
  const queryClient = useQueryClient();

  const clearAccessToken = useCallback(() => {
  setAccessToken(null);
  setApiAccessToken(null);
  setUser(null);
}, []);
  const clearApiKey = useCallback(() => setApiKey(""), []);

  const clearSessionState = useCallback(() => {
  setAccessToken(null);
  setApiAccessToken(null);
  setUser(null);
  setApiKey("");
  queryClient.clear();
}, [queryClient]);

  const postLogoutMessage = useCallback(() => {
    if ("BroadcastChannel" in window) {
      const channel = new BroadcastChannel("bitly-auth");
      channel.postMessage({ type: "logout" });
      channel.close();
    }
  }, []);

  const fullLogout = useCallback(async () => {
    try {
      await logoutAccount();
    } catch {
      // Clear local state even if the server logout request fails.
    } finally {
      clearSessionState();
      postLogoutMessage();
      if (!["/login", "/register"].includes(window.location.pathname)) {
        window.location.assign("/login");
      }
    }
  }, [clearSessionState, postLogoutMessage]);

  const refresh = useCallback(async () => {
    const session = await refreshAccountSession();
    return session.token;
  }, []);

  useEffect(() => {
    configureAuthHandlers({
      getAccessToken: () => accessToken,
      setAccessToken,
      clearAccessToken,
      refresh,
      fullLogout,
    });
  }, [accessToken, clearAccessToken, refresh, fullLogout]);

  useEffect(() => {
    if (!("BroadcastChannel" in window)) return undefined;
    const channel = new BroadcastChannel("bitly-auth");
    channel.onmessage = (event) => {
      if (event.data?.type !== "logout") return;
      clearSessionState();
      if (!["/login", "/register"].includes(window.location.pathname)) {
        window.location.assign("/login");
      }
    };
    return () => channel.close();
  }, [clearSessionState]);

  useEffect(() => {
    let active = true;
    refreshSessionOnce()
      .then((token) => {
        setApiAccessToken(token);
        if (active) setAccessToken(token);
        return getCurrentAccount();
      })
      .then((account) => {
        if (active) setUser(account);
      })
      .catch(() => {
        if (active) clearAccessToken();
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });
    return () => {
      active = false;
    };
  }, [clearAccessToken]);

  const login = useCallback(async (input) => {
  const session = await loginAccount(input);

  setApiAccessToken(session.token);
  setAccessToken(session.token);
  setUser(session.user);
  setApiKey("");

  localStorage.removeItem(RECENT_LINKS_KEY);
  queryClient.clear();
}, [queryClient]);

  const register = useCallback(async (input) => {
  const session = await registerAccount(input);
  setApiAccessToken(session.token);
  setAccessToken(session.token);
  setUser(session.user);
  setApiKey("");
  localStorage.removeItem(RECENT_LINKS_KEY);
  queryClient.clear();
}, [queryClient]);

  const logout = useCallback(async () => {
    try {
      await logoutAccount();
    } finally {
      clearSessionState();
      postLogoutMessage();
    }
  }, [clearSessionState, postLogoutMessage]);

  const value = useMemo(() => ({
    accessToken,
    user,
    isAuthenticated: Boolean(accessToken),
    checkingSession,
    login,
    register,
    logout,
    apiKey,
    setApiKey,
    clearApiKey,
  }), [accessToken, user, checkingSession, login, register, logout, apiKey, setApiKey, clearApiKey]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
