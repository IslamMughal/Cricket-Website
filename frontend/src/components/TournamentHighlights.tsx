import { TOURNAMENT_HIGHLIGHTS } from "@/data/landing";
import { TournamentCard } from "./TournamentCard";

export function TournamentHighlights() {
  return (
    <section id="tournaments" className="py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-sm font-semibold tracking-wide text-pitch-600 uppercase">
              Tournament Highlights
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
              Featured Cricket Competitions
            </h2>
            <p className="mt-3 max-w-2xl text-base text-slate-600">
              Preview active, upcoming, and open-registration leagues powered by
              CreaseHub. Live data will connect directly to the NestJS API at{" "}
              <code className="rounded bg-slate-200/70 px-1.5 py-0.5 text-xs font-semibold text-slate-800">
                localhost:3000
              </code>
              .
            </p>
          </div>
        </div>

        <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {TOURNAMENT_HIGHLIGHTS.map((tournament) => (
            <TournamentCard key={tournament.id} tournament={tournament} />
          ))}
        </div>
      </div>
    </section>
  );
}
