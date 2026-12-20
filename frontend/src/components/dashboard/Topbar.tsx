"use client";

import { usePathname, useRouter } from "next/navigation";
import { Bell, LogOut, Menu, Search, ShieldCheck } from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { DASHBOARD_NAV_ITEMS, ROLE_META } from "@/lib/roles";

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface TopbarProps {
  onOpenMenu: () => void;
}

export function Topbar({ onOpenMenu }: TopbarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, logout } = useAuth();
  const meta = ROLE_META[role];

  const currentNav =
    DASHBOARD_NAV_ITEMS.find((item) =>
      item.href === "/dashboard"
        ? pathname === "/dashboard"
        : pathname === item.href || pathname.startsWith(`${item.href}/`),
    ) ?? DASHBOARD_NAV_ITEMS[0];

  const displayName = user?.fullName ?? meta.sampleUser;
  const initials = user ? getInitials(user.fullName) : meta.initials;

  async function handleLogout() {
    await logout();
    router.replace("/login");
  }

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
            CreaseHub Console · Authenticated Session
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

        {/* Authenticated role badge (read-only, derived from backend session) */}
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-pitch-900">
          <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-pitch-600" />
          <span className="hidden sm:inline">{meta.label}</span>
          <span className="sm:hidden">{meta.shortLabel}</span>
        </span>

        <button
          type="button"
          aria-label="Notifications"
          className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition-colors hover:bg-slate-50 hover:text-slate-900"
        >
          <Bell className="h-4 w-4" />
          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-emerald-500" />
        </button>

        <button
          type="button"
          onClick={() => void handleLogout()}
          title="Sign out"
          aria-label="Sign out"
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-medium text-slate-700 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Sign out</span>
        </button>

        <div
          title={`${displayName} (${meta.label})`}
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pitch-900 text-xs font-bold text-emerald-300"
        >
          {initials}
        </div>
      </div>
    </header>
  );
}
