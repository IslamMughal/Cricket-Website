"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { PLAYERS } from "@/data/dashboard";
import type { PlayerRecord } from "@/types/dashboard";

const ROLE_FILTERS: Array<"ALL" | PlayerRecord["role"]> = [
  "ALL",
  "Batsman",
  "Bowler",
  "All-Rounder",
  "Wicket-Keeper",
];

export default function PlayersPage() {
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] =
    useState<"ALL" | PlayerRecord["role"]>("ALL");

  const filtered = PLAYERS.filter((p) => {
    const matchesRole = roleFilter === "ALL" || p.role === roleFilter;
    const q = query.trim().toLowerCase();
    const matchesQuery =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.team.toLowerCase().includes(q);
    return matchesRole && matchesQuery;
  });

  return (
    <div className="mx-auto max-w-7xl">
      <PageHeader
        title="Players"
        description="Search squad rosters, playing roles, and season batting/bowling statistics."
        action={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pitch-800"
          >
            <Plus className="h-4 w-4" />
            Add Player
          </button>
        }
      />

      {/* Search and filter controls */}
      <div className="mb-6 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search player or team..."
            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-700 placeholder:text-slate-400 focus:border-pitch-600 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap gap-2">
          {ROLE_FILTERS.map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                roleFilter === role
                  ? "bg-pitch-900 text-white"
                  : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              {role === "ALL" ? "All Roles" : role}
            </button>
          ))}
        </div>
      </div>

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead className="border-b border-slate-200 bg-slate-50 text-xs font-semibold tracking-wide text-slate-500 uppercase">
              <tr>
                <th className="px-5 py-3.5">Player</th>
                <th className="px-5 py-3.5">Team</th>
                <th className="px-5 py-3.5">Role</th>
                <th className="px-5 py-3.5 text-center">Mat</th>
                <th className="px-5 py-3.5 text-center">Runs</th>
                <th className="px-5 py-3.5 text-center">SR</th>
                <th className="px-5 py-3.5 text-center">Wkts</th>
                <th className="px-5 py-3.5 text-center">Econ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map((player) => (
                <tr
                  key={player.id}
                  className="transition-colors hover:bg-slate-50/70"
                >
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-xs font-bold text-pitch-800">
                        #{player.jerseyNumber}
                      </span>
                      <div>
                        <p className="font-semibold text-slate-900">
                          {player.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {player.battingStyle}
                        </p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-700">{player.team}</td>
                  <td className="px-5 py-4">
                    <StatusBadge
                      label={player.role}
                      tone={
                        player.role === "All-Rounder"
                          ? "emerald"
                          : player.role === "Bowler"
                            ? "sky"
                            : player.role === "Wicket-Keeper"
                              ? "amber"
                              : "slate"
                      }
                    />
                  </td>
                  <td className="px-5 py-4 text-center tabular-nums text-slate-700">
                    {player.matches}
                  </td>
                  <td className="px-5 py-4 text-center font-semibold tabular-nums text-slate-900">
                    {player.runs}
                  </td>
                  <td className="px-5 py-4 text-center tabular-nums text-slate-600">
                    {player.strikeRate.toFixed(1)}
                  </td>
                  <td className="px-5 py-4 text-center font-semibold tabular-nums text-pitch-800">
                    {player.wickets}
                  </td>
                  <td className="px-5 py-4 text-center tabular-nums text-slate-600">
                    {player.economy > 0 ? player.economy.toFixed(2) : "—"}
                  </td>
                </tr>
              ))}
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={8}
                    className="px-5 py-10 text-center text-sm text-slate-500"
                  >
                    No players matched your search filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
