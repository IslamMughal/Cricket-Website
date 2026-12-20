"use client";

import { Server, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { useAuth } from "@/components/auth/AuthContext";
import { API_BASE_URL } from "@/lib/api";
import { PERMISSION_MATRIX, ROLE_META } from "@/lib/roles";

export default function SettingsPage() {
  const { user, role, isAuthenticated } = useAuth();
  const meta = ROLE_META[role];
  const displayName = user?.fullName ?? meta.sampleUser;
  const displayEmail = user?.email ?? meta.sampleEmail;
  const scopeSummary =
    role === "SUPER_ADMIN"
      ? meta.scopeSummary
      : user && user.organizations.length > 0
        ? user.organizations.map((o) => o.organizationName).join(", ")
        : user && user.managedTeams.length > 0
          ? user.managedTeams.map((t) => t.teamName).join(", ")
          : meta.scopeSummary;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Settings"
        description="Configure platform defaults, review future API endpoints, and preview role-based permissions."
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Profile summary */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            Authenticated Account
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Loaded from the NestJS backend session via <code>/auth/me</code>.
          </p>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Role</dt>
              <dd>
                <StatusBadge label={meta.label} tone="emerald" />
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <dt className="text-slate-500">User</dt>
              <dd className="font-semibold text-slate-900">
                {displayName}
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Email</dt>
              <dd className="text-slate-700">{displayEmail}</dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Data Scope</dt>
              <dd className="font-medium text-pitch-800">
                {scopeSummary}
              </dd>
            </div>
          </dl>
        </section>

        {/* Backend API configuration */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                API Integration Status
              </h2>
              <p className="mt-1 text-xs text-slate-500">
                Configured for future NestJS backend connection
              </p>
            </div>
            <Server className="h-5 w-5 text-pitch-600" />
          </div>

          <dl className="mt-5 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <dt className="text-slate-500">API Base URL</dt>
              <dd>
                <code className="rounded bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-800">
                  {API_BASE_URL}
                </code>
              </dd>
            </div>
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <dt className="text-slate-500">Authentication</dt>
              <dd>
                <StatusBadge
                  label={isAuthenticated ? "Connected" : "Not Connected"}
                  tone={isAuthenticated ? "emerald" : "amber"}
                />
              </dd>
            </div>
            <div className="flex items-center justify-between">
              <dt className="text-slate-500">Dashboard Data</dt>
              <dd>
                <StatusBadge label="Sample Data" tone="slate" />
              </dd>
            </div>
          </dl>
        </section>
      </div>

      {/* Role-based permission matrix */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Planned Role-Based Permission Matrix
            </h2>
            <p className="text-xs text-slate-500">
              Architecture blueprint for Super Admin, Organization Admin, and
              Team Manager
            </p>
          </div>
          <ShieldCheck className="h-5 w-5 text-pitch-600" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">Module</th>
                <th className="px-5 py-3">Super Admin</th>
                <th className="px-5 py-3">Organization Admin</th>
                <th className="px-5 py-3">Team Manager</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PERMISSION_MATRIX.map((row) => (
                <tr key={row.module} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">
                    {row.module}
                  </td>
                  <td className="px-5 py-3.5 text-emerald-700 font-medium">
                    {row.superAdmin}
                  </td>
                  <td className="px-5 py-3.5 text-slate-700">
                    {row.orgAdmin}
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">
                    {row.teamManager}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
