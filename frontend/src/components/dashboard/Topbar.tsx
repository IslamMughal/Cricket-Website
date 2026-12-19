"use client";

import { usePathname } from "next/navigation";
import { Bell, Menu, Search, ShieldCheck } from "lucide-react";
import { ALL_ROLES, DASHBOARD_NAV_ITEMS, ROLE_META } from "@/lib/roles";
import type { UserRole } from "@/types/dashboard";
import { useRole } from "./RoleContext";

interface TopbarProps {
  onOpenMenu: () => void;
}

export function Topbar({ onOpenMenu }: TopbarProps) {
  const pathname = usePathname();
  const { role, setRole } = useRole();
  const meta = ROLE_META[role];

  const currentNav =
    DASHBOARD_NAV_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    ) ?? DASHBOARD_NAV_ITEMS[0];

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMenu}
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-slate-900 sm:text-base">
            {currentNav.label}
          </p>
          <p className="hidden truncate text-xs text-slate-500 sm:block">
            CreaseHub Console · Sample Data Preview
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Lightweight global search visual */}
        <div className="relative hidden md:block">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="dashboard-search"
            name="search"
            type="search"
            placeholder="Search teams, matches..."
            aria-label="Search dashboard"
            className="h-9 w-52 rounded-lg border border-slate-200 bg-slate-50 pr-3 pl-9 text-sm text-slate-700 placeholder:text-slate-400 focus:border-pitch-600 focus:bg-white focus:outline-none lg:w-64"
          />
        </div>

        {/* Role preview switcher */}
        <label className="flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-medium text-pitch-900">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-pitch-600" />
          <span className="hidden sm:inline text-slate-600">Role:</span>
          <select
            id="role-preview-select"
            name="role"
            value={role}
            onChange={(e) => setRole(e.target.value as UserRole)}
            aria-label="Preview user role"
            className="cursor-pointer bg-transparent font-semibold text-pitch-900 focus:outline-none"
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {ROLE_META[r].shortLabel}
              </option>
            ))}
          </select>
        </label>

        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500" />
        </button>

        <div
          title={`${meta.sampleUser} (${meta.label})`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pitch-900 text-xs font-bold text-emerald-300"
        >
          {meta.initials}
        </div>
      </div>
    </header>
  );
}
