"use client";

import { MapPin, Plus, Shield, UserCheck, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { TEAMS } from "@/data/dashboard";

export default function TeamsPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Teams"
        description="Manage participating squads, captains, home grounds, and season win-loss records."
        action={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pitch-800"
          >
            <Plus className="h-4 w-4" />
            Register Team
          </button>
        }
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {TEAMS.map((team) => (
          <article
            key={team.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-pitch-600/40 hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pitch-900 text-sm font-bold text-emerald-300">
                  {team.shortCode}
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    {team.name}
                  </h2>
                  <p className="text-xs text-slate-500">{team.organization}</p>
                </div>
              </div>
              <StatusBadge
                label={team.status}
                tone={
                  team.status === "QUALIFIED"
                    ? "emerald"
                    : team.status === "PENDING"
                      ? "amber"
                      : "slate"
                }
              />
            </div>

            <dl className="mt-5 space-y-2 text-xs text-slate-600">
              <div className="flex items-center gap-2">
                <Shield className="h-3.5 w-3.5 text-pitch-600" />
                <dd>
                  Captain: <strong className="text-slate-800">{team.captain}</strong>
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <UserCheck className="h-3.5 w-3.5 text-pitch-600" />
                <dd>
                  Manager: <strong className="text-slate-800">{team.manager}</strong>
                </dd>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-3.5 w-3.5 text-pitch-600" />
                <dd>{team.homeVenue}</dd>
              </div>
              <div className="flex items-center gap-2">
                <Users className="h-3.5 w-3.5 text-pitch-600" />
                <dd>{team.squadSize} squad players</dd>
              </div>
            </dl>

            <div className="mt-5 grid grid-cols-3 divide-x divide-slate-100 rounded-xl bg-slate-50 py-3 text-center">
              <div>
                <p className="text-base font-bold tabular-nums text-slate-900">
                  {team.played}
                </p>
                <p className="text-[11px] text-slate-500">Played</p>
              </div>
              <div>
                <p className="text-base font-bold tabular-nums text-emerald-700">
                  {team.won}
                </p>
                <p className="text-[11px] text-slate-500">Won</p>
              </div>
              <div>
                <p className="text-base font-bold tabular-nums text-rose-600">
                  {team.lost}
                </p>
                <p className="text-[11px] text-slate-500">Lost</p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
