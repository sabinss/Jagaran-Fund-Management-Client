"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  type ReactNode,
} from "react";
import { api, setAccessToken, refreshAccessToken, onSessionExpired } from "./api";

interface User {
  id: string;
  name: string;
  email: string;
  roles: string[];
  permissions?: string[];
}

interface AuthState {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  hasPermission: (perm: string) => boolean;
}

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const refreshToken = useCallback(async () => {
    try {
      await refreshAccessToken();
      const me = await api.get<User>("/auth/me");
      setUser(me);
    } catch {
      setAccessToken(null);
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshToken();
  }, [refreshToken]);

  // A silent refresh failed mid-session: drop to the login screen rather than
  // leaving pages showing empty data.
  useEffect(() => {
    onSessionExpired(() => setUser(null));
    return () => onSessionExpired(null);
  }, []);

  const login = async (email: string, password: string) => {
    const data = await api.post<{ accessToken: string; user: User }>(
      "/auth/login",
      { email, password },
    );
    setAccessToken(data.accessToken);
    const me = await api.get<User>("/auth/me");
    setUser(me);
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout");
    } catch {
      // ignore
    }
    setAccessToken(null);
    setUser(null);
  };

  const hasPermission = (perm: string) =>
    user?.permissions?.includes(perm) ?? false;

  return (
    <AuthContext value={{ user, loading, login, logout, hasPermission }}>
      {children}
    </AuthContext>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
