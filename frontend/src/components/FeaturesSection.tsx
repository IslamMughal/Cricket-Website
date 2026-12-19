import {
  Calendar,
  Activity,
  Trophy,
  Users,
  MapPin,
  BarChart3,
} from "lucide-react";
import { PLATFORM_FEATURES } from "@/data/landing";
import type { PlatformFeature } from "@/types/tournament";

const ICON_MAP: Record<PlatformFeature["icon"], typeof Calendar> = {
  calendar: Calendar,
  activity: Activity,
  trophy: Trophy,
  users: Users,
  mapPin: MapPin,
  barChart: BarChart3,
};

export function FeaturesSection() {
  return (
    <section
      id="features"
      className="border-y border-slate-200 bg-white py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold tracking-wide text-pitch-600 uppercase">
            Platform Capabilities
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Everything Organizers Need on Match Day
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Purpose-built workflows designed around real cricket league
            operations—from club knockouts to multi-city franchises.
          </p>
        </div>

        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PLATFORM_FEATURES.map((feature) => {
            const Icon = ICON_MAP[feature.icon];
            return (
              <div
                key={feature.title}
                className="rounded-2xl border border-slate-200/90 bg-slate-50/60 p-6 transition-colors hover:border-pitch-600/40 hover:bg-white"
              >
                <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-pitch-900 text-emerald-400">
                  <Icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-lg font-bold text-slate-900">
                  {feature.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {feature.description}
                </p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
