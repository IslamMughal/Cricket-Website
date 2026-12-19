import { Trophy } from "lucide-react";

const FOOTER_SECTIONS = [
  {
    heading: "Platform",
    links: [
      { label: "Tournaments", href: "#tournaments" },
      { label: "Features", href: "#features" },
      { label: "How It Works", href: "#workflow" },
    ],
  },
  {
    heading: "Formats",
    links: [
      { label: "T20 Leagues", href: "#tournaments" },
      { label: "ODI Series", href: "#tournaments" },
      { label: "Night T10 Cups", href: "#tournaments" },
    ],
  },
  {
    heading: "Developers",
    links: [
      { label: "NestJS API (localhost:3000)", href: "http://localhost:3000" },
      { label: "API Proxy (/api/*)", href: "#workflow" },
      { label: "Environment Setup", href: "#workflow" },
    ],
  },
];

export function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-pitch-900 text-emerald-400">
                <Trophy className="h-5 w-5" />
              </span>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                Crease<span className="text-pitch-600">Hub</span>
              </span>
            </div>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-slate-600">
              Modern cricket tournament management software built for clubs,
              boards, and regional associations.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-8">
            {FOOTER_SECTIONS.map((section) => (
              <div key={section.heading}>
                <h3 className="text-sm font-semibold text-slate-900">
                  {section.heading}
                </h3>
                <ul className="mt-4 space-y-2.5">
                  {section.links.map((link) => (
                    <li key={link.label}>
                      <a
                        href={link.href}
                        className="text-sm text-slate-600 transition-colors hover:text-pitch-800"
                      >
                        {link.label}
                      </a>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-slate-200 pt-8 text-xs text-slate-500 sm:flex-row">
          <p>&copy; {new Date().getFullYear()} CreaseHub. All rights reserved.</p>
          <p>Cricket Tournament Management Platform · Next.js + NestJS</p>
        </div>
      </div>
    </footer>
  );
}
