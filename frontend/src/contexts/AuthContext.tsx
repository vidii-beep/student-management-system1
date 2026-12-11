import React, { createContext, useContext, useEffect, useState } from "react";
import {
  apiClient,
  clearSession,
  getStoredUser,
  isDemoModeEnabled,
  setDemoModeEnabled,
} from "../services/apiClient";
import { UserAccount, UserRole } from "../types/models";

interface AuthContextValue {
  user: UserAccount | null;
  loading: boolean;
  demoMode: boolean;
  login: (username: string, password: string) => Promise<void>;
  loginDemoRole: (role: UserRole) => void;
  toggleDemoMode: (enabled: boolean) => void;
  logout: () => void;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserAccount | null>(() => getStoredUser());
  const [loading, setLoading] = useState<boolean>(true);
  const [demoMode, setDemoMode] = useState<boolean>(() => isDemoModeEnabled());

  const refreshUser = async () => {
    const stored = getStoredUser();
    if (!stored) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const fresh = await apiClient.fetchMe();
      setUser(fresh);
    } catch {
      clearSession();
      setUser(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    refreshUser();
    const onExpired = () => {
      clearSession();
      setUser(null);
    };
    window.addEventListener("campuscore:session-expired", onExpired);
    return () => window.removeEventListener("campuscore:session-expired", onExpired);
  }, []);

  const login = async (username: string, password: string) => {
    const loggedIn = await apiClient.login(username, password);
    setUser(loggedIn);
  };

  const loginDemoRole = (role: UserRole) => {
    setDemoMode(true);
    const demoUser = apiClient.demoQuickLogin(role);
    setUser(demoUser);
  };

  const toggleDemoMode = (enabled: boolean) => {
    setDemoModeEnabled(enabled);
    setDemoMode(enabled);
    clearSession();
    setUser(null);
  };

  const logout = () => {
    clearSession();
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{ user, loading, demoMode, login, loginDemoRole, toggleDemoMode, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}
