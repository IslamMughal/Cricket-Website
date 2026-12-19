import { Calendar, MapPin, Users, Trophy } from "lucide-react";
import type { TournamentHighlight, TournamentStatus } from "@/types/tournament";

const STATUS_STYLES: Record<
  TournamentStatus,
  { label: string; className: string }
> = {
  LIVE: {
    label: "Live Now",
    className: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
  },
  UPCOMING: {
    label: "Upcoming",
    className: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  },
  REGISTRATION: {
    label: "Open for Teams",
    className:
      "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  },
};

interface TournamentCardProps {
  tournament: TournamentHighlight;
}

export function TournamentCard({ tournament }: TournamentCardProps) {
  const status = STATUS_STYLES[tournament.status];
  const progress =
    tournament.matchesTotal > 0
      ? Math.round((tournament.matchesCompleted / tournament.matchesTotal) * 100)
      : 0;

  return (
    <article className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition-all hover:-translate-y-0.5 hover:border-pitch-600/40 hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <span className="inline-flex items-center rounded-md bg-pitch-900 px-2.5 py-1 text-xs font-bold tracking-wide text-emerald-300">
          {tournament.format}
        </span>
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${status.className}`}
        >
          {tournament.status === "LIVE" && (
            <span className="h-1.5 w-1.5 rounded-full bg-rose-600" />
          )}
          {status.label}
        </span>
      </div>

      <h3 className="mt-4 text-lg font-bold text-slate-900 transition-colors group-hover:text-pitch-800">
        {tournament.name}
      </h3>
      <p className="mt-1 text-sm text-slate-500">{tournament.organizer}</p>

      <dl className="mt-5 space-y-2.5 text-sm text-slate-600">
        <div className="flex items-center gap-2.5">
          <MapPin className="h-4 w-4 shrink-0 text-pitch-600" />
          <dd className="truncate">{tournament.venue}</dd>
        </div>
        <div className="flex items-center gap-2.5">
          <Calendar className="h-4 w-4 shrink-0 text-pitch-600" />
          <dd>{tournament.dates}</dd>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 shrink-0 text-pitch-600" />
            <dd>{tournament.teamsCount} Teams</dd>
          </div>
          <div className="flex items-center gap-2">
            <Trophy className="h-4 w-4 shrink-0 text-amber-500" />
            <dd>{tournament.prizePool}</dd>
          </div>
        </div>
      </dl>

      <div className="mt-6 border-t border-slate-100 pt-4">
        <div className="flex items-center justify-between text-xs font-medium text-slate-500">
          <span>
            {tournament.matchesCompleted} / {tournament.matchesTotal} matches
          </span>
          <span className="tabular-nums text-slate-700">{progress}%</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-pitch-600 transition-all"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </article>
  );
}
