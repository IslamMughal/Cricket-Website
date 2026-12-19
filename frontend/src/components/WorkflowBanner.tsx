import { ArrowRight } from "lucide-react";
import { WORKFLOW_STEPS } from "@/data/landing";

export function WorkflowBanner() {
  return (
    <section id="workflow" className="py-16 sm:py-20 lg:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="overflow-hidden rounded-3xl bg-pitch-900 px-6 py-12 text-white shadow-xl sm:px-10 sm:py-16 lg:px-14">
          <div className="max-w-2xl">
            <p className="text-sm font-semibold tracking-wide text-emerald-300 uppercase">
              How It Works
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Launch a Complete League in Three Steps
            </h2>
            <p className="mt-3 text-base text-slate-300">
              Skip spreadsheets and manual scorecards. CreaseHub keeps players,
              officials, and spectators aligned from fixture release to the
              final trophy ceremony.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {WORKFLOW_STEPS.map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-white/10 bg-white/5 p-6"
              >
                <span className="text-sm font-bold tracking-wider text-emerald-400">
                  STEP {item.step}
                </span>
                <h3 className="mt-3 text-lg font-bold text-white">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-300">
                  {item.description}
                </p>
              </div>
            ))}
          </div>

          <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-t border-white/10 pt-8">
            <p className="text-sm text-slate-300">
              Ready for API integration via{" "}
              <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-emerald-300">
                NEXT_PUBLIC_API_URL
              </code>
            </p>
            <a
              href="#tournaments"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-pitch-950 transition-colors hover:bg-emerald-400"
            >
              Browse Tournament Highlights
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
