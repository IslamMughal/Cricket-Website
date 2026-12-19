"use client";

import { useState } from "react";
import { Calendar, MapPin, Plus, Trophy, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { TOURNAMENTS } from "@/data/dashboard";
import type { TournamentRecord } from "@/types/dashboard";

const FILTER_OPTIONS: Array<"ALL" | TournamentRecord["status"]> = [
  "ALL",
  "LIVE",
  "UPCOMING",
  "REGISTRATION",
  "COMPLETED",
];

export default function TournamentsPage() {
  const [filter, setFilter] =
    useState<"ALL" | TournamentRecord["status"]>("ALL");

  const visible =
    filter === "ALL"
      ? TOURNAMENTS
      : TOURNAMENTS.filter((t) => t.status === filter);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Tournaments"
        description="Browse, filter, and manage active, upcoming, and completed cricket competitions."
        action={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pitch-800"
          >
            <Plus className="h-4 w-4" />
            Create Tournament
          </button>
        }
      />

      {/* Status filter pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {FILTER_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => setFilter(option)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              filter === option
                ? "bg-pitch-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {option === "ALL" ? "All Tournaments" : option}
          </button>
        ))}
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {visible.map((t) => {
          const progress =
            t.matchesTotal > 0
              ? Math.round((t.matchesCompleted / t.matchesTotal) * 100)
              : 0;

          return (
            <article
              key={t.id}
              className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-pitch-600/40 hover:shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <StatusBadge label={t.format} tone="pitch" />
                <StatusBadge
                  label={t.status}
                  tone={
                    t.status === "LIVE"
                      ? "rose"
                      : t.status === "UPCOMING"
                        ? "amber"
                        : t.status === "REGISTRATION"
                          ? "emerald"
                          : "slate"
                  }
                  dot={t.status === "LIVE"}
                />
              </div>

              <h2 className="mt-4 text-lg font-bold text-slate-900">
                {t.name}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-slate-500">
                {t.organization}
              </p>

              <dl className="mt-4 space-y-2 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="h-3.5 w-3.5 text-pitch-600" />
                  <dd>{t.venue}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-3.5 w-3.5 text-pitch-600" />
                  <dd>
                    {t.startDate} – {t.endDate}
                  </dd>
                </div>
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-pitch-600" />
                    <dd>{t.teamsCount} Teams</dd>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Trophy className="h-3.5 w-3.5 text-amber-500" />
                    <dd>{t.prizePool}</dd>
                  </div>
                </div>
              </dl>

              <div className="mt-5 border-t border-slate-100 pt-4">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span>
                    {t.matchesCompleted} / {t.matchesTotal} matches
                  </span>
                  <span className="font-semibold tabular-nums text-slate-700">
                    {progress}%
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full rounded-full bg-pitch-600"
                    style={{ width: `${progress}%` }}
                  />
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
