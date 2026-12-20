"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import {
  apiRequest,
  clearAccessToken,
  refreshSession,
  setAccessToken,
  setAuthFailureHandler,
} from "@/lib/api";
import type { AuthTokenResponse, PublicUserProfile } from "@/types/auth";
import type { UserRole } from "@/types/dashboard";

function derivePrimaryRole(user: PublicUserProfile | null): UserRole {
  if (!user) {
    return "TEAM_MANAGER";
  }
  if (user.roles.includes("SUPER_ADMIN")) {
    return "SUPER_ADMIN";
  }
  if (user.roles.includes("ORGANIZATION_ADMIN")) {
    return "ORGANIZATION_ADMIN";
  }
  return "TEAM_MANAGER";
}

interface AuthContextValue {
  user: PublicUserProfile | null;
  role: UserRole;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<PublicUserProfile>;
  logout: () => Promise<void>;
  refreshProfile: () => Promise<PublicUserProfile | null>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const clearAuthState = useCallback(() => {
    clearAccessToken();
    setUser(null);
  }, []);

  useEffect(() => {
    setAuthFailureHandler(clearAuthState);
    return () => {
      setAuthFailureHandler(null);
    };
  }, [clearAuthState]);

  const refreshProfile = useCallback(async (): Promise<PublicUserProfile | null> => {
    try {
      const profile = await apiRequest<PublicUserProfile>("/auth/me", {
        method: "GET",
      });
      setUser(profile);
      return profile;
    } catch {
      clearAuthState();
      return null;
    }
  }, [clearAuthState]);

  useEffect(() => {
    let active = true;

    async function hydrateSession() {
      const refreshed = await refreshSession();
      if (!active) return;

      if (!refreshed?.accessToken) {
        setUser(null);
        setIsLoading(false);
        return;
      }

      try {
        const profile = await apiRequest<PublicUserProfile>("/auth/me", {
          method: "GET",
          skipAuthRefresh: true,
        });
        if (!active) return;
        setUser(profile);
      } catch {
        if (!active) return;
        clearAuthState();
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    }

    void hydrateSession();

    return () => {
      active = false;
    };
  }, [clearAuthState]);

  const login = useCallback(
    async (email: string, password: string): Promise<PublicUserProfile> => {
      const data = await apiRequest<AuthTokenResponse>("/auth/login", {
        method: "POST",
        body: JSON.stringify({ email, password }),
        skipAuthRefresh: true,
      });

      setAccessToken(data.accessToken);
      setUser(data.user);
      return data.user;
    },
    [],
  );

  const logout = useCallback(async (): Promise<void> => {
    try {
      await apiRequest<{ message: string }>("/auth/logout", {
        method: "POST",
        skipAuthRefresh: true,
      });
    } catch {
      // Clear local state even if backend logout request fails.
    } finally {
      clearAuthState();
    }
  }, [clearAuthState]);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      role: derivePrimaryRole(user),
      isAuthenticated: user !== null,
      isLoading,
      login,
      logout,
      refreshProfile,
    }),
    [user, isLoading, login, logout, refreshProfile],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
