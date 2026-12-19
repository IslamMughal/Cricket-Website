import type { BadgeTone } from "@/types/dashboard";

const TONE_STYLES: Record<BadgeTone, string> = {
  emerald:
    "bg-emerald-50 text-emerald-700 ring-1 ring-inset ring-emerald-600/20",
  amber: "bg-amber-50 text-amber-700 ring-1 ring-inset ring-amber-600/20",
  rose: "bg-rose-50 text-rose-700 ring-1 ring-inset ring-rose-600/20",
  slate: "bg-slate-100 text-slate-700 ring-1 ring-inset ring-slate-500/20",
  sky: "bg-sky-50 text-sky-700 ring-1 ring-inset ring-sky-600/20",
  pitch: "bg-pitch-900 text-emerald-300",
};

interface StatusBadgeProps {
  label: string;
  tone?: BadgeTone;
  dot?: boolean;
}

export function StatusBadge({
  label,
  tone = "slate",
  dot = false,
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold ${TONE_STYLES[tone]}`}
    >
      {dot && (
        <span
          className={`h-1.5 w-1.5 rounded-full ${
            tone === "rose"
              ? "bg-rose-600"
              : tone === "emerald"
                ? "bg-emerald-600"
                : tone === "amber"
                  ? "bg-amber-600"
                  : "bg-slate-500"
          }`}
        />
      )}
      {label}
    </span>
  );
}
