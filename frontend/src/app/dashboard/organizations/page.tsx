"use client";

import { Building2, CheckCircle2, Clock, Plus, Trophy } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RoleGuardBanner } from "@/components/dashboard/RoleGuardBanner";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { ORGANIZATIONS } from "@/data/dashboard";

export default function OrganizationsPage() {
  const verified = ORGANIZATIONS.filter((o) => o.status === "VERIFIED").length;
  const pending = ORGANIZATIONS.filter((o) => o.status === "PENDING").length;
  const totalTournaments = ORGANIZATIONS.reduce(
    (sum, o) => sum + o.tournamentsCount,
    0,
  );

  return (
    <div className="mx-auto max-w-7xl">
      <RoleGuardBanner
        allowedRoles={["SUPER_ADMIN"]}
        sectionName="Organizations management"
      />

      <PageHeader
        title="Organizations"
        description="Manage cricket boards, regional associations, and tournament organizers."
        action={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pitch-800"
          >
            <Plus className="h-4 w-4" />
            Add Organization
          </button>
        }
      />

      <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Total Organizations"
          value={ORGANIZATIONS.length}
          detail="Registered associations"
          icon={Building2}
        />
        <StatCard
          label="Verified"
          value={verified}
          detail="Approved to host leagues"
          icon={CheckCircle2}
          tone="emerald"
        />
        <StatCard
          label="Pending Review"
          value={pending}
          detail="Awaiting admin approval"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          label="Hosted Tournaments"
          value={totalTournaments}
          detail="Across all organizations"
          icon={Trophy}
          tone="slate"
        />
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Organization</th>
                <th className="px-5 py-3.5">Primary Admin</th>
                <th className="px-5 py-3.5">City</th>
                <th className="px-5 py-3.5 text-center">Tournaments</th>
                <th className="px-5 py-3.5 text-center">Teams</th>
                <th className="px-5 py-3.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {ORGANIZATIONS.map((org) => (
                <tr key={org.id} className="transition-colors hover:bg-slate-50/70">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-pitch-900 text-xs font-bold text-emerald-300">
                        {org.shortCode}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {org.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Est. {org.established}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4">
                    <p className="font-medium text-slate-900">{org.adminName}</p>
                    <p className="text-xs text-slate-500">{org.adminEmail}</p>
                  </td>
                  <td className="px-5 py-4 text-slate-600">{org.city}</td>
                  <td className="px-5 py-4 text-center font-semibold tabular-nums text-slate-800">
                    {org.tournamentsCount}
                  </td>
                  <td className="px-5 py-4 text-center font-semibold tabular-nums text-slate-800">
                    {org.teamsCount}
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge
                      label={org.status}
                      tone={
                        org.status === "VERIFIED"
                          ? "emerald"
                          : org.status === "PENDING"
                            ? "amber"
                            : "rose"
                      }
                      dot
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
