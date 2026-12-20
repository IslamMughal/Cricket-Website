"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Building2,
  Trophy,
  Shield,
  Users,
  Radio,
  MapPin,
  BarChart3,
  Settings,
  X,
  ArrowLeft,
  Lock,
  LogOut,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import {
  DASHBOARD_NAV_ITEMS,
  ROLE_META,
  canAccessRoute,
} from "@/lib/roles";
import type { DashboardNavItem } from "@/types/dashboard";

const ICON_MAP: Record<DashboardNavItem["icon"], typeof LayoutDashboard> = {
  layoutDashboard: LayoutDashboard,
  building2: Building2,
  trophy: Trophy,
  shield: Shield,
  users: Users,
  radio: Radio,
  mapPin: MapPin,
  barChart3: BarChart3,
  settings: Settings,
};

function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

interface SidebarProps {
  mobileOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ mobileOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, role, logout } = useAuth();
  const meta = ROLE_META[role];

  const displayName = user?.fullName ?? meta.sampleUser;
  const displayEmail = user?.email ?? meta.sampleEmail;
  const initials = user ? getInitials(user.fullName) : meta.initials;
  const scopeSummary =
    role === "SUPER_ADMIN"
      ? "All organizations & global settings"
      : user && user.organizations.length > 0
        ? user.organizations.map((o) => o.organizationName).join(", ")
        : user && user.managedTeams.length > 0
          ? user.managedTeams.map((t) => t.teamName).join(", ")
          : meta.scopeSummary;

  const isActive = (href: string) => {
    if (href === "/dashboard") {
      return pathname === "/dashboard";
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  async function handleLogout() {
    onClose();
    await logout();
    router.replace("/login");
  }

  const navContent = (
    <div className="flex h-full flex-col bg-pitch-950 text-slate-200">
      {/* Brand header */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-white/10 px-5">
        <Link href="/" onClick={onClose} className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 ring-1 ring-inset ring-emerald-400/25">
            <Trophy className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold tracking-tight text-white">
            Crease<span className="text-emerald-400">Hub</span>
          </span>
        </Link>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white lg:hidden"
          aria-label="Close sidebar"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Role scope strip */}
      <div className="border-b border-white/10 px-5 py-3.5">
        <p className="text-[11px] font-semibold tracking-wider text-emerald-400/90 uppercase">
          {meta.label}
        </p>
        <p className="mt-0.5 truncate text-xs text-slate-400">{scopeSummary}</p>
      </div>

      {/* Navigation links */}
      <nav
        className="flex-1 space-y-1 overflow-y-auto px-3 py-4"
        aria-label="Dashboard"
      >
        {DASHBOARD_NAV_ITEMS.map((item) => {
          const Icon = ICON_MAP[item.icon];
          const active = isActive(item.href);
          const permitted = canAccessRoute(role, item.allowedRoles);

          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onClose}
              className={`group flex items-center justify-between rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-inset ring-emerald-400/25"
                  : permitted
                    ? "text-slate-300 hover:bg-white/5 hover:text-white"
                    : "text-slate-500 hover:bg-white/5 hover:text-slate-300"
              }`}
            >
              <span className="flex items-center gap-3">
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    active
                      ? "text-emerald-400"
                      : permitted
                        ? "text-slate-400 group-hover:text-emerald-300"
                        : "text-slate-600"
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </span>

              {item.badge && (
                <span className="rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold tracking-wide text-rose-300">
                  {item.badge}
                </span>
              )}
              {!item.badge && !permitted && (
                <Lock className="h-3.5 w-3.5 shrink-0 text-slate-600" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer user card + back to site + sign out */}
      <div className="border-t border-white/10 p-3">
        <Link
          href="/"
          className="mb-1 flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back to Public Site
        </Link>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="mb-2 flex w-full items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-slate-400 transition-colors hover:bg-white/5 hover:text-rose-300"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign out
        </button>
        <div className="flex items-center gap-3 rounded-xl bg-white/5 px-3 py-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-500 text-xs font-bold text-pitch-950">
            {initials}
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">
              {displayName}
            </p>
            <p className="truncate text-[11px] text-slate-400">
              {displayEmail}
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sticky sidebar */}
      <aside className="hidden w-64 shrink-0 lg:sticky lg:top-0 lg:block lg:h-screen">
        {navContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
        >
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative flex w-72 max-w-[85vw] flex-col shadow-2xl">
            {navContent}
          </aside>
        </div>
      )}
    </>
  );
}
