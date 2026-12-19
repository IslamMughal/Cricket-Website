import { ArrowRight, Radio, CalendarDays, ShieldCheck } from "lucide-react";

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-pitch-950 text-white">
      {/* Subtle pitch pattern glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(16,185,129,0.22),transparent_55%),radial-gradient(ellipse_at_bottom_left,rgba(15,81,50,0.4),transparent_60%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06] bg-[linear-gradient(to_right,#ffffff_1px,transparent_1px),linear-gradient(to_bottom,#ffffff_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 sm:py-24 lg:px-8 lg:py-28">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          {/* Left column: Copy */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-emerald-300 uppercase">
              <Radio className="h-3.5 w-3.5 animate-pulse" />
              Built for Modern Cricket Associations
            </div>

            <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Run Every Cricket Tournament from{" "}
              <span className="text-emerald-400">Toss to Trophy</span>
            </h1>

            <p className="mt-6 max-w-2xl text-base leading-relaxed text-slate-300 sm:text-lg">
              One unified command center for scheduling conflict-free fixtures,
              managing team squads, scoring ball-by-ball live, and publishing
              instant points tables with automated Net Run Rate.
            </p>

            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#tournaments"
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-6 py-3.5 text-sm font-semibold text-pitch-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400"
              >
                View Live Tournaments
                <ArrowRight className="h-4 w-4" />
              </a>
              <a
                href="#features"
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/20 bg-white/5 px-6 py-3.5 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                Explore Platform Features
              </a>
            </div>

            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 text-sm text-slate-300">
              <span className="inline-flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                Multi-organization ready
              </span>
              <span className="inline-flex items-center gap-2">
                <CalendarDays className="h-4 w-4 text-emerald-400" />
                T10, T20, ODI &amp; Test formats
              </span>
            </div>
          </div>

          {/* Right column: Preview Scorecard */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-white/15 bg-white/10 p-5 shadow-2xl backdrop-blur-md sm:p-6">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <div>
                  <p className="text-xs font-medium tracking-wider text-emerald-300 uppercase">
                    Lahore Premier T20 Cup
                  </p>
                  <p className="mt-0.5 text-xs text-slate-300">
                    Match 19 · Gaddafi Stadium
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-500/20 px-2.5 py-1 text-xs font-semibold text-rose-200">
                  <span className="h-2 w-2 rounded-full bg-rose-400" />
                  LIVE
                </span>
              </div>

              <div className="mt-5 space-y-4">
                <div className="flex items-center justify-between rounded-xl bg-white/5 p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-500/20 text-sm font-bold text-emerald-300">
                      LS
                    </span>
                    <div>
                      <p className="font-semibold text-white">Lahore Strikers</p>
                      <p className="text-xs text-slate-400">20.0 overs</p>
                    </div>
                  </div>
                  <p className="text-xl font-bold tabular-nums text-white">
                    178/6
                  </p>
                </div>

                <div className="flex items-center justify-between rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-3.5">
                  <div className="flex items-center gap-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-500/20 text-sm font-bold text-amber-300">
                      MK
                    </span>
                    <div>
                      <p className="font-semibold text-white">Multan Kings</p>
                      <p className="text-xs text-emerald-300">
                        16.4 overs · Batting
                      </p>
                    </div>
                  </div>
                  <p className="text-xl font-bold tabular-nums text-white">
                    146/4
                  </p>
                </div>
              </div>

              <div className="mt-5 flex items-center justify-between rounded-xl bg-pitch-950/70 px-4 py-3 text-xs">
                <span className="font-medium text-emerald-300">
                  Need 33 runs in 20 balls
                </span>
                <span className="text-slate-300 tabular-nums">
                  RRR: <strong className="text-white">9.90</strong>
                </span>
              </div>

              <div className="mt-4 flex items-center justify-between text-xs text-slate-300">
                <span>This over</span>
                <div className="flex items-center gap-1.5">
                  {["1", "4", "0", "2", "W", "1"].map((ball, index) => (
                    <span
                      key={index}
                      className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${
                        ball === "W"
                          ? "bg-rose-500 text-white"
                          : ball === "4"
                            ? "bg-emerald-500 text-pitch-950"
                            : "bg-white/10 text-white"
                      }`}
                    >
                      {ball}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
