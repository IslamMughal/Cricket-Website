"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  Ban,
  Building2,
  CheckCircle2,
  Loader2,
  Lock,
  PauseCircle,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Trophy,
} from "lucide-react";
import { useAuth } from "@/components/auth/AuthContext";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { OrganizationFormModal } from "@/components/dashboard/organizations/OrganizationFormModal";
import { StatusConfirmModal } from "@/components/dashboard/organizations/StatusConfirmModal";
import { ApiError } from "@/lib/api";
import { listOrganizations } from "@/lib/organizations";
import {
  ORGANIZATION_STATUSES,
  type OrganizationApiRecord,
  type OrganizationStatus,
} from "@/types/organization";

function getOrgInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "OG";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}

function getStatusTone(
  status: OrganizationStatus,
): "emerald" | "amber" | "rose" {
  if (status === "active") return "emerald";
  if (status === "inactive") return "amber";
  return "rose";
}

export default function OrganizationsPage() {
  const { role } = useAuth();
  const isSuperAdmin = role === "SUPER_ADMIN";
  const canViewOrganizations =
    role === "SUPER_ADMIN" || role === "ORGANIZATION_ADMIN";

  const [organizations, setOrganizations] = useState<OrganizationApiRecord[]>(
    [],
  );
  const [loading, setLoading] = useState(canViewOrganizations);
  const [error, setError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    message: string;
  } | null>(null);

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | OrganizationStatus>(
    "all",
  );

  const [formState, setFormState] = useState<{
    mode: "create" | "edit";
    organization?: OrganizationApiRecord;
  } | null>(null);

  const [statusChange, setStatusChange] = useState<{
    organization: OrganizationApiRecord;
    nextStatus: OrganizationStatus;
  } | null>(null);

  const fetchOrganizations = useCallback(async () => {
    if (!canViewOrganizations) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const data = await listOrganizations();
      setOrganizations(data);
    } catch (err) {
      setOrganizations([]);
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError("Failed to load organizations. Please check the API server.");
      }
    } finally {
      setLoading(false);
    }
  }, [canViewOrganizations]);

  useEffect(() => {
    void fetchOrganizations();
  }, [fetchOrganizations]);

  const filteredOrganizations = useMemo(() => {
    const q = query.trim().toLowerCase();
    return organizations.filter((org) => {
      const matchesStatus =
        statusFilter === "all" || org.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        org.name.toLowerCase().includes(q) ||
        org.slug.toLowerCase().includes(q) ||
        (org.contactEmail ?? "").toLowerCase().includes(q) ||
        (org.contactPhone ?? "").toLowerCase().includes(q)
      );
    });
  }, [organizations, query, statusFilter]);

  const stats = useMemo(() => {
    const active = organizations.filter((o) => o.status === "active").length;
    const inactive = organizations.filter(
      (o) => o.status === "inactive",
    ).length;
    const suspended = organizations.filter(
      (o) => o.status === "suspended",
    ).length;
    const totalTournaments = organizations.reduce(
      (sum, o) => sum + o.counts.tournaments,
      0,
    );
    return { active, inactive, suspended, totalTournaments };
  }, [organizations]);

  if (!canViewOrganizations) {
    return (
      <div className="mx-auto max-w-3xl py-12">
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center shadow-xs sm:p-8">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-lg font-bold text-slate-900">
            Access Restricted
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Organization management is restricted to Super Admins and
            Organization Admins. Your current role ({role}) does not have
            permission to view or manage organizations.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Organizations"
        description={
          isSuperAdmin
            ? "Manage cricket boards, regional associations, and tournament organizers."
            : "View and update profile details for your authorized organization."
        }
        action={
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void fetchOrganizations()}
              disabled={loading}
              aria-label="Refresh organizations"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw
                className={`h-4 w-4 ${loading ? "animate-spin" : ""}`}
              />
              <span className="hidden sm:inline">Refresh</span>
            </button>
            {isSuperAdmin && (
              <button
                type="button"
                onClick={() => {
                  setFeedback(null);
                  setFormState({ mode: "create" });
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pitch-800"
              >
                <Plus className="h-4 w-4" />
                Add Organization
              </button>
            )}
          </div>
        }
      />

      {feedback && (
        <div
          role="status"
          className={`mb-6 flex items-center justify-between gap-3 rounded-xl border px-4 py-3 text-sm ${
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-900"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <span className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
            )}
            {feedback.message}
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-semibold underline hover:opacity-80"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* KPI cards */}
      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Organizations"
          value={organizations.length}
          detail="Loaded from PostgreSQL"
          icon={Building2}
        />
        <StatCard
          label="Active"
          value={stats.active}
          detail="Enabled on platform"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label={stats.suspended > 0 ? "Inactive / Suspended" : "Inactive"}
          value={
            stats.suspended > 0
              ? stats.inactive + stats.suspended
              : stats.inactive
          }
          detail={
            stats.suspended > 0
              ? `${stats.inactive} inactive · ${stats.suspended} suspended`
              : "Currently deactivated"
          }
          icon={stats.suspended > 0 ? Ban : PauseCircle}
          tone={stats.suspended > 0 ? "rose" : "amber"}
        />
        <StatCard
          label="Hosted Tournaments"
          value={stats.totalTournaments}
          detail="Across visible organizations"
          icon={Trophy}
          tone="slate"
        />
      </div>

      {/* Search and status filters */}
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="org-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name, slug, email, or phone..."
            aria-label="Search organizations"
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-700 placeholder:text-slate-400 focus:border-pitch-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {(["all", ...ORGANIZATION_STATUSES] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold uppercase transition-colors ${
                statusFilter === status
                  ? "bg-pitch-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {status === "all" ? "All" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Content states */}
      {loading ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white py-16 text-slate-600 shadow-xs">
          <Loader2 className="h-6 w-6 animate-spin text-pitch-600" />
          <p className="text-sm font-medium">Loading organizations...</p>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-6 py-12 text-center shadow-xs"
        >
          <AlertCircle className="h-7 w-7 text-rose-600" />
          <div>
            <p className="text-sm font-bold text-rose-900">
              Could not load organizations
            </p>
            <p className="mt-1 text-xs text-rose-700">{error}</p>
          </div>
          <button
            type="button"
            onClick={() => void fetchOrganizations()}
            className="mt-1 inline-flex items-center gap-2 rounded-xl bg-rose-700 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-800"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Retry
          </button>
        </div>
      ) : organizations.length === 0 ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white px-6 py-16 text-center shadow-xs">
          <Building2 className="h-8 w-8 text-slate-400" />
          <div>
            <p className="text-sm font-bold text-slate-900">
              No organizations found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {isSuperAdmin
                ? "Create your first organization to start hosting tournaments."
                : "You do not have active admin membership in any organization."}
            </p>
          </div>
          {isSuperAdmin && (
            <button
              type="button"
              onClick={() => setFormState({ mode: "create" })}
              className="mt-1 inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2 text-xs font-semibold text-white hover:bg-pitch-800"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Organization
            </button>
          )}
        </div>
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3.5">Organization</th>
                  <th className="px-5 py-3.5">Contact</th>
                  <th className="px-5 py-3.5 text-center">Tournaments</th>
                  <th className="px-5 py-3.5 text-center">Teams</th>
                  <th className="px-5 py-3.5 text-center">Members</th>
                  <th className="px-5 py-3.5">Status</th>
                  <th className="px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredOrganizations.map((org) => (
                  <tr
                    key={org.id}
                    className="transition-colors hover:bg-slate-50/70"
                  >
                    <td className="px-5 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pitch-900 text-xs font-bold text-emerald-300">
                          {getOrgInitials(org.name)}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-slate-900">
                            {org.name}
                          </p>
                          <p className="truncate font-mono text-xs text-slate-500">
                            {org.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-5 py-4">
                      <p className="text-sm text-slate-800">
                        {org.contactEmail ?? "—"}
                      </p>
                      <p className="text-xs text-slate-500">
                        {org.contactPhone ?? "—"}
                      </p>
                    </td>
                    <td className="px-5 py-4 text-center font-semibold tabular-nums text-slate-800">
                      {org.counts.tournaments}
                    </td>
                    <td className="px-5 py-4 text-center font-semibold tabular-nums text-slate-800">
                      {org.counts.teams}
                    </td>
                    <td className="px-5 py-4 text-center font-semibold tabular-nums text-slate-800">
                      {org.counts.members}
                    </td>
                    <td className="px-5 py-4">
                      <StatusBadge
                        label={org.status.toUpperCase()}
                        tone={getStatusTone(org.status)}
                        dot
                      />
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setFeedback(null);
                            setFormState({ mode: "edit", organization: org });
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit
                        </button>
                        {isSuperAdmin && (
                          <select
                            aria-label={`Change status for ${org.name}`}
                            value={org.status}
                            onChange={(e) => {
                              const nextStatus = e.target
                                .value as OrganizationStatus;
                              if (nextStatus !== org.status) {
                                setFeedback(null);
                                setStatusChange({
                                  organization: org,
                                  nextStatus,
                                });
                              }
                            }}
                            className="cursor-pointer rounded-lg border border-slate-200 bg-slate-50 px-2 py-1.5 text-xs font-medium text-slate-700 focus:border-pitch-600 focus:outline-none"
                          >
                            {ORGANIZATION_STATUSES.map((s) => (
                              <option key={s} value={s}>
                                {s.charAt(0).toUpperCase() + s.slice(1)}
                              </option>
                            ))}
                          </select>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
                {filteredOrganizations.length === 0 && (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-sm text-slate-500"
                    >
                      No organizations matched your search or status filter.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {formState && (
        <OrganizationFormModal
          mode={formState.mode}
          organization={formState.organization}
          onClose={() => setFormState(null)}
          onSaved={async (saved) => {
            const action = formState.mode === "create" ? "created" : "updated";
            setFormState(null);
            setFeedback({
              type: "success",
              message: `Organization "${saved.name}" ${action} successfully.`,
            });
            await fetchOrganizations();
          }}
        />
      )}

      {statusChange && (
        <StatusConfirmModal
          organization={statusChange.organization}
          nextStatus={statusChange.nextStatus}
          onClose={() => setStatusChange(null)}
          onUpdated={async (updated) => {
            setStatusChange(null);
            setFeedback({
              type: "success",
              message: `Status for "${updated.name}" updated to ${updated.status}.`,
            });
            await fetchOrganizations();
          }}
        />
      )}
    </div>
  );
}
