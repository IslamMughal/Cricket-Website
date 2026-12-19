import { PLATFORM_STATS } from "@/data/landing";

export function StatsBar() {
  return (
    <section
      aria-label="Platform highlights"
      className="border-b border-slate-200 bg-white"
    >
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-6 lg:grid-cols-4 lg:gap-8">
          {PLATFORM_STATS.map((stat) => (
            <div
              key={stat.label}
              className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 sm:p-5"
            >
              <p className="text-2xl font-extrabold tracking-tight text-pitch-900 sm:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-sm font-semibold text-slate-900">
                {stat.label}
              </p>
              <p className="mt-0.5 text-xs text-slate-500">{stat.detail}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
