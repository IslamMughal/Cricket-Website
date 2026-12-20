import type { DashboardNavItem, UserRole } from "@/types/dashboard";

export interface RoleMeta {
  value: UserRole;
  label: string;
  shortLabel: string;
  description: string;
  sampleUser: string;
  sampleEmail: string;
  initials: string;
  scopeSummary: string;
}

export const ROLE_META: Record<UserRole, RoleMeta> = {
  SUPER_ADMIN: {
    value: "SUPER_ADMIN",
    label: "Super Admin",
    shortLabel: "Super Admin",
    description: "Platform-wide governance across all organizations, venues, and leagues.",
    sampleUser: "Ahsan Raza",
    sampleEmail: "superadmin@cricket.test",
    initials: "AR",
    scopeSummary: "All organizations & global settings",
  },
  ORGANIZATION_ADMIN: {
    value: "ORGANIZATION_ADMIN",
    label: "Organization Admin",
    shortLabel: "Org Admin",
    description: "Manages tournaments, fixtures, teams, and venues within their association.",
    sampleUser: "Bilal Ahmed",
    sampleEmail: "lahore.admin@cricket.test",
    initials: "BA",
    scopeSummary: "Lahore Cricket Association",
  },
  TEAM_MANAGER: {
    value: "TEAM_MANAGER",
    label: "Team Manager",
    shortLabel: "Team Manager",
    description: "Manages squad rosters, player availability, fixtures, and team statistics.",
    sampleUser: "Usman Tariq",
    sampleEmail: "manager.lions@cricket.test",
    initials: "UT",
    scopeSummary: "Lahore Strikers Squad",
  },
};

export const ALL_ROLES: UserRole[] = [
  "SUPER_ADMIN",
  "ORGANIZATION_ADMIN",
  "TEAM_MANAGER",
];

export const DASHBOARD_NAV_ITEMS: DashboardNavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: "layoutDashboard",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "TEAM_MANAGER"],
  },
  {
    label: "Organizations",
    href: "/dashboard/organizations",
    icon: "building2",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN"],
  },
  {
    label: "Tournaments",
    href: "/dashboard/tournaments",
    icon: "trophy",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "TEAM_MANAGER"],
  },
  {
    label: "Teams",
    href: "/dashboard/teams",
    icon: "shield",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "TEAM_MANAGER"],
  },
  {
    label: "Players",
    href: "/dashboard/players",
    icon: "users",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "TEAM_MANAGER"],
  },
  {
    label: "Match Center",
    href: "/dashboard/match-center",
    icon: "radio",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "TEAM_MANAGER"],
    badge: "LIVE",
  },
  {
    label: "Venues",
    href: "/dashboard/venues",
    icon: "mapPin",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN"],
  },
  {
    label: "Reports & Statistics",
    href: "/dashboard/reports",
    icon: "barChart3",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "TEAM_MANAGER"],
  },
  {
    label: "Settings",
    href: "/dashboard/settings",
    icon: "settings",
    allowedRoles: ["SUPER_ADMIN", "ORGANIZATION_ADMIN", "TEAM_MANAGER"],
  },
];

export function canAccessRoute(
  role: UserRole,
  allowedRoles: UserRole[],
): boolean {
  return allowedRoles.includes(role);
}

export interface PermissionMatrixRow {
  module: string;
  superAdmin: string;
  orgAdmin: string;
  teamManager: string;
}

export const PERMISSION_MATRIX: PermissionMatrixRow[] = [
  {
    module: "Organizations",
    superAdmin: "Full Access",
    orgAdmin: "View Own",
    teamManager: "None",
  },
  {
    module: "Tournaments & Fixtures",
    superAdmin: "Full Access",
    orgAdmin: "Create & Manage",
    teamManager: "View Assigned",
  },
  {
    module: "Teams & Squads",
    superAdmin: "Full Access",
    orgAdmin: "Approve & Manage",
    teamManager: "Manage Own Squad",
  },
  {
    module: "Players",
    superAdmin: "Full Access",
    orgAdmin: "Verify & Manage",
    teamManager: "Edit Roster",
  },
  {
    module: "Match Center & Scoring",
    superAdmin: "Full Access",
    orgAdmin: "Score & Finalize",
    teamManager: "View Live",
  },
  {
    module: "Venues",
    superAdmin: "Full Access",
    orgAdmin: "Schedule & Book",
    teamManager: "View Only",
  },
  {
    module: "Reports & Statistics",
    superAdmin: "Platform Reports",
    orgAdmin: "Org Reports",
    teamManager: "Team Stats",
  },
];
