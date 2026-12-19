"use client";

import { Lock } from "lucide-react";
import { ROLE_META, canAccessRoute } from "@/lib/roles";
import type { UserRole } from "@/types/dashboard";
import { useRole } from "./RoleContext";

interface RoleGuardBannerProps {
  allowedRoles: UserRole[];
  sectionName: string;
}

/**
 * Non-blocking preview notice showing how future RBAC permissions will scope
 * this page. Keeps all pages browsable while authentication is not wired yet.
 */
export function RoleGuardBanner({
  allowedRoles,
  sectionName,
}: RoleGuardBannerProps) {
  const { role } = useRole();

  if (canAccessRoute(role, allowedRoles)) {
    return null;
  }

  const allowedLabels = allowedRoles.map((r) => ROLE_META[r].label).join(" or ");

  return (
    <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
      <p>
        <strong className="font-semibold">
          Preview Notice ({ROLE_META[role].label}):
        </strong>{" "}
        {sectionName} is typically restricted to{" "}
        <span className="font-medium">{allowedLabels}</span>. Once NestJS
        authentication and RBAC guards are connected, unauthorized roles will be
        scoped or redirected here.
      </p>
    </div>
  );
}
