"use client";

import { Award, Download, Trophy } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import {
  POINTS_TABLE,
  TOP_RUN_SCORERS,
  TOP_WICKET_TAKERS,
} from "@/data/dashboard";

export default function ReportsPage() {
  const maxRuns = TOP_RUN_SCORERS[0]?.value ?? 1;
  const maxWickets = TOP_WICKET_TAKERS[0]?.value ?? 1;

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title="Reports & Statistics"
        description="Automated points table, Net Run Rate standings, and tournament player leaderboards."
        action={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            <Download className="h-4 w-4" />
            Export Summary
          </button>
        }
      />

      {/* Points Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 sm:px-6">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Lahore Premier T20 Cup — Points Table
            </h2>
            <p className="text-xs text-slate-500">
              Sorted by points and Net Run Rate (NRR)
            </p>
          </div>
          <Trophy className="h-5 w-5 text-amber-500" />
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3">#</th>
                <th className="px-5 py-3">Team</th>
                <th className="px-5 py-3 text-center">P</th>
                <th className="px-5 py-3 text-center">W</th>
                <th className="px-5 py-3 text-center">L</th>
                <th className="px-5 py-3 text-center">NRR</th>
                <th className="px-5 py-3 text-center">Pts</th>
                <th className="px-5 py-3">Form</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {POINTS_TABLE.map((row) => (
                <tr
                  key={row.shortCode}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-5 py-3.5 font-bold tabular-nums text-slate-700">
                    {row.position}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-pitch-900 text-xs font-bold text-emerald-300">
                        {row.shortCode}
                      </span>
                      <span className="font-semibold text-slate-900">
                        {row.team}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-center tabular-nums text-slate-700">
                    {row.played}
                  </td>
                  <td className="px-5 py-3.5 text-center font-semibold tabular-nums text-emerald-700">
                    {row.won}
                  </td>
                  <td className="px-5 py-3.5 text-center tabular-nums text-rose-600">
                    {row.lost}
                  </td>
                  <td className="px-5 py-3.5 text-center font-medium tabular-nums text-slate-700">
                    {row.nrr}
                  </td>
                  <td className="px-5 py-3.5 text-center font-extrabold tabular-nums text-pitch-900">
                    {row.points}
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-1">
                      {row.form.map((res, i) => (
                        <span
                          key={i}
                          className={`flex h-6 w-6 items-center justify-center rounded text-[11px] font-bold ${
                            res === "W"
                              ? "bg-emerald-100 text-emerald-800"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {res}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Lightweight CSS Bar Leaderboards */}
      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Top Run Scorers
              </h2>
              <p className="text-xs text-slate-500">Season batting leaders</p>
            </div>
            <Award className="h-5 w-5 text-amber-500" />
          </div>

          <div className="mt-5 space-y-4">
            {TOP_RUN_SCORERS.map((entry) => {
              const width = Math.round((entry.value / maxRuns) * 100);
              return (
                <div key={entry.player}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">
                        {entry.rank}. {entry.player}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {entry.team}
                      </span>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <span className="font-bold text-pitch-900">
                        {entry.value}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {entry.secondaryLabel} {entry.secondaryValue}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-amber-500"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Top Wicket Takers
              </h2>
              <p className="text-xs text-slate-500">Season bowling leaders</p>
            </div>
            <Award className="h-5 w-5 text-pitch-600" />
          </div>

          <div className="mt-5 space-y-4">
            {TOP_WICKET_TAKERS.map((entry) => {
              const width = Math.round((entry.value / maxWickets) * 100);
              return (
                <div key={entry.player}>
                  <div className="flex items-center justify-between text-sm">
                    <div className="min-w-0">
                      <span className="font-semibold text-slate-900">
                        {entry.rank}. {entry.player}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {entry.team}
                      </span>
                    </div>
                    <div className="shrink-0 text-right tabular-nums">
                      <span className="font-bold text-pitch-900">
                        {entry.value}
                      </span>
                      <span className="ml-2 text-xs text-slate-500">
                        {entry.secondaryLabel} {entry.secondaryValue}
                      </span>
                    </div>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-pitch-600"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
