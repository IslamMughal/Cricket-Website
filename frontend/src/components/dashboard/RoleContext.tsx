"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/components/auth/AuthContext";
import type { UserRole } from "@/types/dashboard";

interface RoleContextValue {
  role: UserRole;
}

/**
 * Provides the authenticated user's actual backend role to dashboard components.
 * The previous client-side SUPER_ADMIN preview toggle has been removed.
 */
export function RoleProvider({ children }: { children: ReactNode }) {
  return <>{children}</>;
}

export function useRole(): RoleContextValue {
  const { role } = useAuth();
  return { role };
}
