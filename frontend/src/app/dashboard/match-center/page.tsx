"use client";

import { useState } from "react";
import { Calendar, MapPin, Radio } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { MATCHES } from "@/data/dashboard";
import type { MatchFixture } from "@/types/dashboard";

const TABS: Array<"ALL" | MatchFixture["status"]> = [
  "ALL",
  "LIVE",
  "UPCOMING",
  "COMPLETED",
];

export default function MatchCenterPage() {
  const [tab, setTab] = useState<"ALL" | MatchFixture["status"]>("ALL");

  const visible =
    tab === "ALL" ? MATCHES : MATCHES.filter((m) => m.status === tab);

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Match Center"
        description="Follow live scores, recent over summaries, upcoming fixtures, and completed match results."
        action={
          <span className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700">
            <Radio className="h-3.5 w-3.5 animate-pulse" />
            {MATCHES.filter((m) => m.status === "LIVE").length} Live Matches
          </span>
        }
      />

      <div className="mb-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
              tab === t
                ? "bg-pitch-900 text-white"
                : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
            }`}
          >
            {t === "ALL" ? "All Matches" : t}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {visible.map((match) => (
          <article
            key={match.id}
            className={`rounded-2xl border p-5 shadow-xs ${
              match.status === "LIVE"
                ? "border-emerald-300/70 bg-white"
                : "border-slate-200 bg-white"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div>
                <p className="text-xs font-semibold text-pitch-700">
                  {match.tournament}
                </p>
                <p className="text-[11px] text-slate-500">{match.stage}</p>
              </div>
              <StatusBadge
                label={match.status}
                tone={
                  match.status === "LIVE"
                    ? "rose"
                    : match.status === "UPCOMING"
                      ? "amber"
                      : "slate"
                }
                dot={match.status === "LIVE"}
              />
            </div>

            <div className="mt-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-pitch-900 text-xs font-bold text-emerald-300">
                    {match.teamACode}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {match.teamA}
                  </span>
                </div>
                <span className="text-base font-bold tabular-nums text-slate-900">
                  {match.teamAScore ?? "—"}{" "}
                  {match.teamAOvers && (
                    <span className="text-xs font-normal text-slate-500">
                      ({match.teamAOvers})
                    </span>
                  )}
                </span>
              </div>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-100 text-xs font-bold text-amber-800">
                    {match.teamBCode}
                  </span>
                  <span className="text-sm font-bold text-slate-900">
                    {match.teamB}
                  </span>
                </div>
                <span className="text-base font-bold tabular-nums text-slate-900">
                  {match.teamBScore ?? "—"}{" "}
                  {match.teamBOvers && (
                    <span className="text-xs font-normal text-slate-500">
                      ({match.teamBOvers})
                    </span>
                  )}
                </span>
              </div>
            </div>

            <div className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs font-medium text-pitch-800">
              {match.summary}
            </div>

            {match.recentBalls && (
              <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                <span>This over</span>
                <div className="flex items-center gap-1.5">
                  {match.recentBalls.map((ball, i) => (
                    <span
                      key={i}
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        ball === "W"
                          ? "bg-rose-500 text-white"
                          : ball === "4" || ball === "6"
                            ? "bg-pitch-900 text-emerald-300"
                            : "bg-slate-200 text-slate-800"
                      }`}
                    >
                      {ball}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-pitch-600" />
                {match.venue}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-pitch-600" />
                {match.dateTime}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
