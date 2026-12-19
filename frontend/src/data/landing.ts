import type {
  PlatformFeature,
  PlatformStat,
  TournamentHighlight,
} from "@/types/tournament";

export const PLATFORM_STATS: PlatformStat[] = [
  {
    label: "Active Tournaments",
    value: "120+",
    detail: "T20, ODI & club leagues managed",
  },
  {
    label: "Registered Squads",
    value: "1,480",
    detail: "Across 18 regional associations",
  },
  {
    label: "Matches Scored Live",
    value: "8,900+",
    detail: "Real-time ball-by-ball updates",
  },
  {
    label: "Automated Standings",
    value: "100%",
    detail: "Instant points table & NRR calculation",
  },
];

export const TOURNAMENT_HIGHLIGHTS: TournamentHighlight[] = [
  {
    id: "lahore-premier-t20-2026",
    name: "Lahore Premier T20 Cup",
    organizer: "Lahore Cricket Association",
    format: "T20",
    status: "LIVE",
    venue: "Gaddafi Stadium, Lahore",
    dates: "Dec 12 – Dec 28, 2026",
    teamsCount: 8,
    matchesCompleted: 18,
    matchesTotal: 31,
    prizePool: "$25,000",
  },
  {
    id: "national-corporate-shield",
    name: "National Corporate Shield",
    organizer: "Metro Sports Events",
    format: "T20",
    status: "UPCOMING",
    venue: "Model Town Ground, Lahore",
    dates: "Jan 05 – Jan 24, 2027",
    teamsCount: 12,
    matchesCompleted: 0,
    matchesTotal: 27,
    prizePool: "$15,000",
  },
  {
    id: "punjab-challengers-odi",
    name: "Punjab Challengers ODI Series",
    organizer: "Provincial Cricket Board",
    format: "ODI",
    status: "REGISTRATION",
    venue: "Multan Cricket Stadium",
    dates: "Feb 02 – Feb 20, 2027",
    teamsCount: 6,
    matchesCompleted: 0,
    matchesTotal: 16,
    prizePool: "$40,000",
  },
  {
    id: "night-floodlight-t10",
    name: "Floodlight Night T10 Bash",
    organizer: "City Cricket Collective",
    format: "T10",
    status: "LIVE",
    venue: "DHA Sports Complex",
    dates: "Dec 16 – Dec 22, 2026",
    teamsCount: 10,
    matchesCompleted: 11,
    matchesTotal: 22,
    prizePool: "$10,000",
  },
];

export const PLATFORM_FEATURES: PlatformFeature[] = [
  {
    title: "Automated Fixture Scheduling",
    description:
      "Generate round-robin, group-stage, and knockout brackets with built-in ground and time-slot conflict checks.",
    icon: "calendar",
  },
  {
    title: "Live Ball-by-Ball Scoring",
    description:
      "Track runs, extras, wickets, partnerships, and over summaries in real time from any tablet or desktop browser.",
    icon: "activity",
  },
  {
    title: "Standings & Net Run Rate",
    description:
      "Instant points tables, qualification scenarios, and automatic NRR calculations after every completed innings.",
    icon: "trophy",
  },
  {
    title: "Teams & Squad Rosters",
    description:
      "Manage player profiles, jersey numbers, playing XIs, captains, and eligibility across multiple seasons.",
    icon: "users",
  },
  {
    title: "Venue & Official Allocation",
    description:
      "Assign stadiums, pitches, umpires, and match referees effortlessly across parallel tournament fixtures.",
    icon: "mapPin",
  },
  {
    title: "Season Analytics & Reports",
    description:
      "Monitor Orange/Purple Cap leaderboards, strike rates, economy figures, and tournament-wide performance insights.",
    icon: "barChart",
  },
];

export const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Create Your Tournament",
    description:
      "Configure format, overs, groups, tie-breaker rules, and participating venues in minutes.",
  },
  {
    step: "02",
    title: "Register Teams & Schedule",
    description:
      "Onboard squads, lock playing rosters, and publish conflict-free fixtures with automated notifications.",
  },
  {
    step: "03",
    title: "Score Live & Publish Stats",
    description:
      "Capture every delivery live while fans and organizers follow real-time standings and leaderboards.",
  },
];
