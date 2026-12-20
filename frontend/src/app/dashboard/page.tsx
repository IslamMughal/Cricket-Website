"use client";

import Link from "next/link";
import {
  ArrowRight,
  Building2,
  MapPin,
  Radio,
  Shield,
  Trophy,
  Users,
} from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { StatCard } from "@/components/dashboard/StatCard";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { useAuth } from "@/components/auth/AuthContext";
import {
  MATCHES,
  ORGANIZATIONS,
  PLAYERS,
  TEAMS,
  TOURNAMENTS,
} from "@/data/dashboard";
import { ROLE_META } from "@/lib/roles";

export default function DashboardOverviewPage() {
  const { user, role } = useAuth();
  const meta = ROLE_META[role];
  const firstName = (user?.fullName ?? meta.sampleUser).split(" ")[0];
  const scopeText =
    role === "SUPER_ADMIN"
      ? meta.scopeSummary
      : user && user.organizations.length > 0
        ? user.organizations.map((o) => o.organizationName).join(", ")
        : user && user.managedTeams.length > 0
          ? user.managedTeams.map((t) => t.teamName).join(", ")
          : meta.scopeSummary;

  const liveMatches = MATCHES.filter((m) => m.status === "LIVE");
  const upcomingMatches = MATCHES.filter((m) => m.status === "UPCOMING");
  const activeTournaments = TOURNAMENTS.filter(
    (t) => t.status === "LIVE" || t.status === "UPCOMING" || t.status === "REGISTRATION",
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <PageHeader
        title={`Welcome back, ${firstName}`}
        description={`${meta.label} · ${scopeText} — here is your live cricket operations snapshot.`}
        action={
          <Link
            href="/dashboard/match-center"
            className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-pitch-800"
          >
            <Radio className="h-4 w-4 text-emerald-400" />
            Open Match Center
          </Link>
        }
      />

      {/* Role-aware KPI strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {role === "SUPER_ADMIN" ? (
          <StatCard
            label="Organizations"
            value={ORGANIZATIONS.length}
            detail={`${ORGANIZATIONS.filter((o) => o.status === "VERIFIED").length} verified · ${ORGANIZATIONS.filter((o) => o.status === "PENDING").length} pending`}
            icon={Building2}
            tone="emerald"
          />
        ) : (
          <StatCard
            label="Registered Players"
            value={PLAYERS.length}
            detail="Active across current season squads"
            icon={Users}
            tone="emerald"
          />
        )}
        <StatCard
          label="Active Tournaments"
          value={activeTournaments.length}
          detail={`${TOURNAMENTS.filter((t) => t.status === "LIVE").length} currently live`}
          icon={Trophy}
          tone="amber"
        />
        <StatCard
          label="Competing Teams"
          value={TEAMS.length}
          detail={`${TEAMS.filter((t) => t.status === "QUALIFIED").length} qualified for knockouts`}
          icon={Shield}
          tone="slate"
        />
        <StatCard
          label="Live Matches Now"
          value={liveMatches.length}
          detail={`${upcomingMatches.length} upcoming fixtures scheduled`}
          icon={Radio}
          tone="rose"
        />
      </div>

      {/* Main two-column grid */}
      <div className="grid gap-6 xl:grid-cols-12">
        {/* Live matches */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 xl:col-span-7">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Live Matches
              </h2>
              <p className="text-xs text-slate-500">
                Real-time fixture updates across active leagues
              </p>
            </div>
            <Link
              href="/dashboard/match-center"
              className="inline-flex items-center gap-1 text-xs font-semibold text-pitch-700 hover:text-pitch-900"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            {liveMatches.map((match) => (
              <div
                key={match.id}
                className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    {match.tournament} · {match.stage}
                  </span>
                  <StatusBadge label="LIVE" tone="rose" dot />
                </div>

                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-pitch-900 text-[11px] font-bold text-emerald-300">
                        {match.teamACode}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {match.teamA}
                      </span>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {match.teamAScore}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        ({match.teamAOvers})
                      </span>
                    </span>
                  </div>

                  <div className="flex items-center justify-between rounded-lg bg-white px-3 py-2 ring-1 ring-emerald-500/30">
                    <div className="flex items-center gap-2.5">
                      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-amber-100 text-[11px] font-bold text-amber-800">
                        {match.teamBCode}
                      </span>
                      <span className="text-sm font-semibold text-slate-900">
                        {match.teamB}
                      </span>
                    </div>
                    <span className="text-sm font-bold tabular-nums text-slate-900">
                      {match.teamBScore}{" "}
                      <span className="text-xs font-normal text-slate-500">
                        ({match.teamBOvers})
                      </span>
                    </span>
                  </div>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-pitch-800">
                    {match.summary}
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <MapPin className="h-3.5 w-3.5" />
                    {match.venue}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Active tournaments progress */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6 xl:col-span-5">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Tournament Progress
              </h2>
              <p className="text-xs text-slate-500">
                Fixtures completed vs total scheduled
              </p>
            </div>
            <Link
              href="/dashboard/tournaments"
              className="inline-flex items-center gap-1 text-xs font-semibold text-pitch-700 hover:text-pitch-900"
            >
              Manage <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <div className="mt-5 space-y-4">
            {TOURNAMENTS.slice(0, 4).map((t) => {
              const pct =
                t.matchesTotal > 0
                  ? Math.round((t.matchesCompleted / t.matchesTotal) * 100)
                  : 0;
              return (
                <div
                  key={t.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/60 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {t.name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {t.format} · {t.teamsCount} Teams
                      </p>
                    </div>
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
                    />
                  </div>

                  <div className="mt-3 flex items-center justify-between text-[11px] font-medium text-slate-500">
                    <span>
                      {t.matchesCompleted}/{t.matchesTotal} matches
                    </span>
                    <span className="tabular-nums text-slate-700">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-pitch-600"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* Upcoming fixtures strip */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            Upcoming Fixtures
          </h2>
          <Link
            href="/dashboard/reports"
            className="inline-flex items-center gap-1 text-xs font-semibold text-pitch-700 hover:text-pitch-900"
          >
            Standings &amp; NRR <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {upcomingMatches.map((match) => (
            <div
              key={match.id}
              className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 p-4 sm:flex-row sm:items-center"
            >
              <div>
                <p className="text-xs font-medium text-pitch-700">
                  {match.tournament} · {match.stage}
                </p>
                <p className="mt-1 text-sm font-bold text-slate-900">
                  {match.teamA}{" "}
                  <span className="font-normal text-slate-400">vs</span>{" "}
                  {match.teamB}
                </p>
                <p className="mt-0.5 text-xs text-slate-500">{match.venue}</p>
              </div>
              <div className="shrink-0 sm:text-right">
                <StatusBadge label={match.dateTime} tone="amber" />
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
