export type TournamentStatus = "LIVE" | "UPCOMING" | "REGISTRATION";

export type MatchFormat = "T20" | "ODI" | "T10" | "TEST";

export interface TournamentHighlight {
  id: string;
  name: string;
  organizer: string;
  format: MatchFormat;
  status: TournamentStatus;
  venue: string;
  dates: string;
  teamsCount: number;
  matchesCompleted: number;
  matchesTotal: number;
  prizePool: string;
}

export interface PlatformStat {
  label: string;
  value: string;
  detail: string;
}

export interface PlatformFeature {
  title: string;
  description: string;
  icon: "calendar" | "activity" | "trophy" | "users" | "mapPin" | "barChart";
}
