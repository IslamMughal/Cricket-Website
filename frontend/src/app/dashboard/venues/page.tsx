"use client";

import { Calendar, Lightbulb, MapPin, Plus, Users } from "lucide-react";
import { PageHeader } from "@/components/dashboard/PageHeader";
import { RoleGuardBanner } from "@/components/dashboard/RoleGuardBanner";
import { StatusBadge } from "@/components/dashboard/StatusBadge";
import { VENUES } from "@/data/dashboard";

export default function VenuesPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <RoleGuardBanner
        allowedRoles={["SUPER_ADMIN", "ORGANIZATION_ADMIN"]}
        sectionName="Venues scheduling & management"
      />

      <PageHeader
        title="Venues"
        description="Manage stadiums, pitch characteristics, floodlight availability, and fixture bookings."
        action={
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-xl bg-pitch-900 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-pitch-800"
          >
            <Plus className="h-4 w-4" />
            Add Venue
          </button>
        }
      />

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        {VENUES.map((venue) => (
          <article
            key={venue.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs transition-all hover:border-pitch-600/40 hover:shadow-sm"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {venue.name}
                </h2>
                <p className="mt-0.5 inline-flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-pitch-600" />
                  {venue.city}
                </p>
              </div>
              <StatusBadge
                label={venue.status}
                tone={
                  venue.status === "AVAILABLE"
                    ? "emerald"
                    : venue.status === "BOOKED"
                      ? "amber"
                      : "rose"
                }
                dot
              />
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3.5 text-xs">
              <div>
                <p className="text-slate-500">Pitch Type</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {venue.pitchType}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Turf Pitches</p>
                <p className="mt-0.5 font-semibold tabular-nums text-slate-900">
                  {venue.pitchesCount} strips
                </p>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700">
                <Users className="h-3.5 w-3.5 text-pitch-600" />
                <span className="tabular-nums font-medium">
                  {venue.capacity.toLocaleString()} seats
                </span>
              </div>
              <div className="flex items-center gap-1.5 text-slate-700">
                <Lightbulb
                  className={`h-3.5 w-3.5 ${
                    venue.floodlights ? "text-amber-500" : "text-slate-400"
                  }`}
                />
                <span className="font-medium">
                  {venue.floodlights ? "Floodlights" : "Daylight Only"}
                </span>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-pitch-600" />
                Upcoming fixtures
              </span>
              <span className="font-bold tabular-nums text-slate-900">
                {venue.upcomingMatches}
              </span>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
