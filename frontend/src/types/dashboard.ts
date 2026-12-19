export type UserRole =
  | "SUPER_ADMIN"
  | "ORGANIZATION_ADMIN"
  | "TEAM_MANAGER";

export type BadgeTone =
  | "emerald"
  | "amber"
  | "rose"
  | "slate"
  | "sky"
  | "pitch";

export interface DashboardNavItem {
  label: string;
  href: string;
  icon:
    | "layoutDashboard"
    | "building2"
    | "trophy"
    | "shield"
    | "users"
    | "radio"
    | "mapPin"
    | "barChart3"
    | "settings";
  allowedRoles: UserRole[];
  badge?: string;
}

export interface OrganizationRecord {
  id: string;
  name: string;
  shortCode: string;
  city: string;
  adminName: string;
  adminEmail: string;
  tournamentsCount: number;
  teamsCount: number;
  status: "VERIFIED" | "PENDING" | "SUSPENDED";
  established: string;
}

export interface TournamentRecord {
  id: string;
  name: string;
  organization: string;
  format: "T20" | "ODI" | "T10" | "TEST";
  status: "LIVE" | "UPCOMING" | "REGISTRATION" | "COMPLETED";
  startDate: string;
  endDate: string;
  teamsCount: number;
  matchesCompleted: number;
  matchesTotal: number;
  venue: string;
  prizePool: string;
}

export interface TeamRecord {
  id: string;
  name: string;
  shortCode: string;
  organization: string;
  captain: string;
  manager: string;
  homeVenue: string;
  squadSize: number;
  played: number;
  won: number;
  lost: number;
  status: "ACTIVE" | "QUALIFIED" | "PENDING";
}

export interface PlayerRecord {
  id: string;
  name: string;
  team: string;
  role: "Batsman" | "Bowler" | "All-Rounder" | "Wicket-Keeper";
  battingStyle: string;
  bowlingStyle: string;
  matches: number;
  runs: number;
  wickets: number;
  strikeRate: number;
  economy: number;
  jerseyNumber: number;
}

export interface MatchFixture {
  id: string;
  tournament: string;
  stage: string;
  teamA: string;
  teamACode: string;
  teamAScore?: string;
  teamAOvers?: string;
  teamB: string;
  teamBCode: string;
  teamBScore?: string;
  teamBOvers?: string;
  venue: string;
  dateTime: string;
  status: "LIVE" | "UPCOMING" | "COMPLETED";
  summary: string;
  recentBalls?: string[];
}

export interface VenueRecord {
  id: string;
  name: string;
  city: string;
  capacity: number;
  pitchType: "Batting Friendly" | "Balanced" | "Spin Friendly" | "Pace & Bounce";
  floodlights: boolean;
  pitchesCount: number;
  upcomingMatches: number;
  status: "AVAILABLE" | "BOOKED" | "MAINTENANCE";
}

export interface PointsTableRow {
  position: number;
  team: string;
  shortCode: string;
  played: number;
  won: number;
  lost: number;
  nrr: string;
  points: number;
  form: ("W" | "L")[];
}

export interface LeaderboardEntry {
  rank: number;
  player: string;
  team: string;
  value: number;
  secondaryLabel: string;
  secondaryValue: string;
}
