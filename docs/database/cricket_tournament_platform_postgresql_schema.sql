-- Cricket Tournament Management Platform
-- PostgreSQL 15+
-- Logical implementation schema: 61 application tables.
-- Review business rules and run in a development database before production.
BEGIN;

CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name varchar(160) NOT NULL,
  email varchar(255) NOT NULL UNIQUE,
  phone varchar(30),
  password_hash text NOT NULL,
  avatar_url text,
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','suspended','pending')),
  email_verified_at timestamptz,
  phone_verified_at timestamptz,
  last_login_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(80) NOT NULL UNIQUE,
  description text,
  is_system boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE permissions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  code varchar(120) NOT NULL UNIQUE,
  description text,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_roles (
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (user_id, role_id)
);

CREATE TABLE role_permissions (
  role_id uuid NOT NULL,
  permission_id uuid NOT NULL,
  PRIMARY KEY (role_id, permission_id)
);

CREATE TABLE user_sessions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  refresh_token_hash text NOT NULL UNIQUE,
  device_name varchar(160),
  ip_address inet,
  user_agent text,
  expires_at timestamptz NOT NULL,
  revoked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE password_resets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  expires_at timestamptz NOT NULL,
  used_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organizations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name varchar(180) NOT NULL,
  slug varchar(120) NOT NULL UNIQUE,
  description text,
  logo_url text,
  contact_email varchar(255),
  contact_phone varchar(30),
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','suspended')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organization_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role_id uuid NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('invited','active','suspended','left')),
  joined_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

CREATE TABLE organization_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  invited_email varchar(255) NOT NULL,
  role_id uuid NOT NULL,
  invited_by uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','expired','revoked')),
  expires_at timestamptz NOT NULL,
  accepted_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organization_settings (
  organization_id uuid PRIMARY KEY,
  timezone varchar(80) NOT NULL DEFAULT 'UTC',
  default_match_format varchar(30),
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE organization_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  plan_name varchar(80) NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'trial' CHECK (status IN ('trial','active','past_due','cancelled','expired')),
  starts_at timestamptz NOT NULL,
  ends_at timestamptz,
  external_subscription_id varchar(180),
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (ends_at IS NULL OR ends_at > starts_at)
);

CREATE TABLE tournaments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  name varchar(200) NOT NULL,
  slug varchar(140) NOT NULL,
  description text,
  format varchar(30) NOT NULL CHECK (format IN ('T10','T20','T25','T40','ODI','TEST','CUSTOM')),
  ball_type varchar(30) NOT NULL DEFAULT 'leather',
  gender_category varchar(30),
  age_category varchar(40),
  start_date date,
  end_date date,
  registration_open_at timestamptz,
  registration_close_at timestamptz,
  status varchar(24) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','published','registration_open','in_progress','completed','cancelled','archived')),
  visibility varchar(20) NOT NULL DEFAULT 'public' CHECK (visibility IN ('public','private','unlisted')),
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (organization_id, slug),
  CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE tournament_settings (
  tournament_id uuid PRIMARY KEY,
  rules jsonb NOT NULL DEFAULT '{}'::jsonb,
  overs_per_innings smallint,
  players_per_side smallint NOT NULL DEFAULT 11 CHECK (players_per_side BETWEEN 5 AND 15),
  max_overs_per_bowler numeric(5,2),
  points_win numeric(6,2) NOT NULL DEFAULT 2,
  points_tie numeric(6,2) NOT NULL DEFAULT 1,
  points_no_result numeric(6,2) NOT NULL DEFAULT 1,
  allow_super_over boolean NOT NULL DEFAULT false,
  registration_requires_approval boolean NOT NULL DEFAULT true,
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (overs_per_innings IS NULL OR overs_per_innings > 0)
);

CREATE TABLE tournament_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  name varchar(100) NOT NULL,
  sort_order smallint NOT NULL DEFAULT 0,
  UNIQUE (tournament_id, name),
  UNIQUE (id, tournament_id)
);

CREATE TABLE tournament_stages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  name varchar(120) NOT NULL,
  stage_type varchar(30) NOT NULL CHECK (stage_type IN ('league','group','qualifier','eliminator','semi_final','final','custom')),
  sequence_no smallint NOT NULL,
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','active','completed')),
  UNIQUE (tournament_id, sequence_no),
  UNIQUE (id, tournament_id)
);

CREATE TABLE stage_groups (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  stage_id uuid NOT NULL,
  group_id uuid NOT NULL,
  tournament_id uuid NOT NULL,
  UNIQUE (stage_id, group_id),
  UNIQUE (id, tournament_id)
);

CREATE TABLE tournament_group_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  group_id uuid NOT NULL,
  tournament_team_id uuid NOT NULL,
  seed smallint,
  assigned_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (group_id, tournament_team_id)
);

CREATE TABLE tournament_sponsors (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  name varchar(160) NOT NULL,
  logo_url text,
  website_url text,
  sponsorship_level varchar(80),
  sort_order smallint NOT NULL DEFAULT 0
);

CREATE TABLE teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  name varchar(160) NOT NULL,
  short_name varchar(30),
  logo_url text,
  home_city varchar(100),
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','archived')),
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid,
  full_name varchar(160) NOT NULL,
  date_of_birth date,
  gender varchar(20),
  batting_style varchar(30),
  bowling_style varchar(50),
  playing_role varchar(30),
  nationality varchar(80),
  profile_photo_url text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE team_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  player_id uuid NOT NULL,
  jersey_number smallint,
  joined_on date,
  left_on date,
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','transferred')),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (left_on IS NULL OR joined_on IS NULL OR left_on >= joined_on)
);

CREATE TABLE team_managers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  user_id uuid NOT NULL,
  role_title varchar(80) NOT NULL DEFAULT 'Manager',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (team_id, user_id)
);

CREATE TABLE team_staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  user_id uuid,
  full_name varchar(160) NOT NULL,
  staff_role varchar(80) NOT NULL,
  phone varchar(30),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE player_documents (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL,
  document_type varchar(50) NOT NULL,
  file_url text NOT NULL,
  verification_status varchar(20) NOT NULL DEFAULT 'pending' CHECK (verification_status IN ('pending','verified','rejected')),
  verified_by uuid,
  verified_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE player_emergency_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  player_id uuid NOT NULL,
  contact_name varchar(160) NOT NULL,
  relationship varchar(60),
  phone varchar(30) NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tournament_team_registrations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  team_id uuid NOT NULL,
  submitted_by uuid,
  registration_source varchar(20) NOT NULL DEFAULT 'online' CHECK (registration_source IN ('online','organizer')),
  status varchar(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('draft','pending','approved','rejected','withdrawn')),
  notes text,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_by uuid,
  reviewed_at timestamptz,
  UNIQUE (id, tournament_id)
);

CREATE TABLE registration_players (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  registration_id uuid NOT NULL,
  player_id uuid NOT NULL,
  is_captain boolean NOT NULL DEFAULT false,
  is_wicketkeeper boolean NOT NULL DEFAULT false,
  shirt_number smallint,
  eligibility_status varchar(20) NOT NULL DEFAULT 'pending' CHECK (eligibility_status IN ('pending','approved','rejected')),
  UNIQUE (registration_id, player_id)
);

CREATE TABLE tournament_teams (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  team_id uuid NOT NULL,
  registration_id uuid,
  display_name varchar(160),
  seed smallint,
  status varchar(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active','withdrawn','disqualified')),
  approved_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, team_id),
  UNIQUE (id, tournament_id)
);

CREATE TABLE venues (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  name varchar(160) NOT NULL,
  address text,
  city varchar(100),
  country varchar(100),
  latitude numeric(9,6),
  longitude numeric(9,6),
  pitch_type varchar(40),
  capacity integer CHECK (capacity IS NULL OR capacity >= 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (latitude IS NULL OR latitude BETWEEN -90 AND 90),
  CHECK (longitude IS NULL OR longitude BETWEEN -180 AND 180)
);

CREATE TABLE tournament_venues (
  tournament_id uuid NOT NULL,
  venue_id uuid NOT NULL,
  PRIMARY KEY (tournament_id, venue_id)
);

CREATE TABLE matches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  stage_id uuid,
  group_id uuid,
  match_number integer,
  title varchar(180),
  team_a_id uuid NOT NULL,
  team_b_id uuid NOT NULL,
  venue_id uuid,
  scheduled_start timestamptz,
  actual_start timestamptz,
  completed_at timestamptz,
  match_format varchar(30),
  overs_per_innings smallint,
  status varchar(24) NOT NULL DEFAULT 'scheduled' CHECK (status IN ('scheduled','toss','live','innings_break','completed','abandoned','cancelled','delayed')),
  result_summary text,
  created_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (team_a_id <> team_b_id),
  CHECK (overs_per_innings IS NULL OR overs_per_innings > 0),
  UNIQUE (id, tournament_id)
);

CREATE TABLE match_officials (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  user_id uuid,
  official_name varchar(160),
  official_role varchar(40) NOT NULL CHECK (official_role IN ('umpire','referee','scorer','commentator','other')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE match_squads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  team_id uuid NOT NULL,
  player_id uuid NOT NULL,
  is_playing_xi boolean NOT NULL DEFAULT false,
  is_captain boolean NOT NULL DEFAULT false,
  is_wicketkeeper boolean NOT NULL DEFAULT false,
  UNIQUE (match_id, team_id, player_id)
);

CREATE TABLE match_tosses (
  match_id uuid PRIMARY KEY,
  toss_winner_team_id uuid NOT NULL,
  decision varchar(10) NOT NULL CHECK (decision IN ('bat','bowl')),
  recorded_by uuid,
  recorded_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE match_dependencies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  depends_on_match_id uuid NOT NULL,
  dependency_type varchar(30) NOT NULL DEFAULT 'winner' CHECK (dependency_type IN ('winner','loser','position','custom')),
  target_slot varchar(40),
  CHECK (match_id <> depends_on_match_id),
  UNIQUE (match_id, depends_on_match_id, target_slot)
);

CREATE TABLE match_innings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  innings_number smallint NOT NULL,
  batting_team_id uuid NOT NULL,
  bowling_team_id uuid NOT NULL,
  innings_type varchar(20) NOT NULL DEFAULT 'regular' CHECK (innings_type IN ('regular','super_over')),
  scoring_mode varchar(20) NOT NULL DEFAULT 'ball_by_ball' CHECK (scoring_mode IN ('ball_by_ball','manual')),
  total_runs integer NOT NULL DEFAULT 0 CHECK (total_runs >= 0),
  wickets_lost smallint NOT NULL DEFAULT 0 CHECK (wickets_lost BETWEEN 0 AND 10),
  legal_balls integer NOT NULL DEFAULT 0 CHECK (legal_balls >= 0),
  declared boolean NOT NULL DEFAULT false,
  forfeited boolean NOT NULL DEFAULT false,
  status varchar(20) NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed')),
  started_at timestamptz,
  ended_at timestamptz,
  UNIQUE (match_id, innings_number),
  UNIQUE (id, match_id)
);

CREATE TABLE overs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id uuid NOT NULL,
  over_number smallint NOT NULL,
  bowler_id uuid,
  runs_conceded integer NOT NULL DEFAULT 0 CHECK (runs_conceded >= 0),
  legal_balls smallint NOT NULL DEFAULT 0 CHECK (legal_balls BETWEEN 0 AND 6),
  completed boolean NOT NULL DEFAULT false,
  UNIQUE (innings_id, over_number)
);

CREATE TABLE deliveries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id uuid NOT NULL,
  over_id uuid NOT NULL,
  delivery_number smallint NOT NULL,
  striker_id uuid NOT NULL,
  non_striker_id uuid NOT NULL,
  bowler_id uuid NOT NULL,
  batter_runs smallint NOT NULL DEFAULT 0 CHECK (batter_runs BETWEEN 0 AND 6),
  total_runs smallint NOT NULL DEFAULT 0 CHECK (total_runs >= 0),
  is_legal_ball boolean NOT NULL DEFAULT true,
  is_boundary boolean NOT NULL DEFAULT false,
  is_six boolean NOT NULL DEFAULT false,
  commentary text,
  recorded_by uuid,
  recorded_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (over_id, delivery_number),
  CHECK (striker_id <> non_striker_id),
  CHECK (NOT is_six OR is_boundary)
);

CREATE TABLE delivery_extras (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id uuid NOT NULL,
  extra_type varchar(20) NOT NULL CHECK (extra_type IN ('wide','no_ball','bye','leg_bye','penalty')),
  runs smallint NOT NULL DEFAULT 0 CHECK (runs >= 0),
  UNIQUE (delivery_id, extra_type)
);

CREATE TABLE wickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  delivery_id uuid NOT NULL,
  innings_id uuid NOT NULL,
  player_out_id uuid NOT NULL,
  wicket_type varchar(30) NOT NULL CHECK (wicket_type IN ('bowled','caught','lbw','run_out','stumped','hit_wicket','obstructing_field','timed_out','retired_out','hit_ball_twice','handled_ball','retired_hurt')),
  credited_bowler boolean NOT NULL DEFAULT false,
  fielder_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (delivery_id, player_out_id)
);

CREATE TABLE innings_player_appearances (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id uuid NOT NULL,
  player_id uuid NOT NULL,
  team_id uuid NOT NULL,
  batting_position smallint,
  did_bat boolean NOT NULL DEFAULT false,
  did_bowl boolean NOT NULL DEFAULT false,
  did_field boolean NOT NULL DEFAULT false,
  UNIQUE (innings_id, player_id)
);

CREATE TABLE manual_innings_scores (
  innings_id uuid PRIMARY KEY,
  total_runs integer NOT NULL DEFAULT 0 CHECK (total_runs >= 0),
  wickets_lost smallint NOT NULL DEFAULT 0 CHECK (wickets_lost BETWEEN 0 AND 10),
  overs_bowled numeric(5,1) NOT NULL DEFAULT 0 CHECK (overs_bowled >= 0),
  extras integer NOT NULL DEFAULT 0 CHECK (extras >= 0),
  penalty_runs integer NOT NULL DEFAULT 0 CHECK (penalty_runs >= 0),
  target_runs integer CHECK (target_runs IS NULL OR target_runs > 0),
  entered_by uuid NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE manual_batting_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id uuid NOT NULL,
  player_id uuid NOT NULL,
  batting_position smallint,
  runs_scored integer NOT NULL DEFAULT 0 CHECK (runs_scored >= 0),
  balls_faced integer NOT NULL DEFAULT 0 CHECK (balls_faced >= 0),
  fours integer NOT NULL DEFAULT 0 CHECK (fours >= 0),
  sixes integer NOT NULL DEFAULT 0 CHECK (sixes >= 0),
  dismissal varchar(80),
  UNIQUE (innings_id, player_id)
);

CREATE TABLE manual_bowling_figures (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  innings_id uuid NOT NULL,
  player_id uuid NOT NULL,
  overs_bowled numeric(5,1) NOT NULL DEFAULT 0 CHECK (overs_bowled >= 0),
  maidens integer NOT NULL DEFAULT 0 CHECK (maidens >= 0),
  runs_conceded integer NOT NULL DEFAULT 0 CHECK (runs_conceded >= 0),
  wickets integer NOT NULL DEFAULT 0 CHECK (wickets >= 0),
  wides integer NOT NULL DEFAULT 0 CHECK (wides >= 0),
  no_balls integer NOT NULL DEFAULT 0 CHECK (no_balls >= 0),
  UNIQUE (innings_id, player_id)
);

CREATE TABLE scoring_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  innings_id uuid,
  event_type varchar(40) NOT NULL,
  payload jsonb NOT NULL,
  sequence_no bigint NOT NULL,
  actor_user_id uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (match_id, sequence_no)
);

CREATE TABLE scoring_revisions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  innings_id uuid,
  revision_no integer NOT NULL,
  reason text NOT NULL,
  before_state jsonb,
  after_state jsonb NOT NULL,
  changed_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (match_id, revision_no)
);

CREATE TABLE match_results (
  match_id uuid PRIMARY KEY,
  winner_team_id uuid,
  result_type varchar(24) NOT NULL CHECK (result_type IN ('win','tie','draw','no_result','abandoned','forfeit')),
  win_margin_runs integer CHECK (win_margin_runs IS NULL OR win_margin_runs >= 0),
  win_margin_wickets smallint CHECK (win_margin_wickets IS NULL OR win_margin_wickets BETWEEN 0 AND 10),
  player_of_match_id uuid,
  result_text text,
  finalized_by uuid,
  finalized_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE tournament_standings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  stage_id uuid,
  group_id uuid,
  tournament_team_id uuid NOT NULL,
  played integer NOT NULL DEFAULT 0 CHECK (played >= 0),
  won integer NOT NULL DEFAULT 0 CHECK (won >= 0),
  lost integer NOT NULL DEFAULT 0 CHECK (lost >= 0),
  tied integer NOT NULL DEFAULT 0 CHECK (tied >= 0),
  no_result integer NOT NULL DEFAULT 0 CHECK (no_result >= 0),
  points numeric(8,2) NOT NULL DEFAULT 0,
  runs_for bigint NOT NULL DEFAULT 0,
  balls_faced bigint NOT NULL DEFAULT 0,
  runs_against bigint NOT NULL DEFAULT 0,
  balls_bowled bigint NOT NULL DEFAULT 0,
  net_run_rate numeric(9,4) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, stage_id, group_id, tournament_team_id)
);

CREATE TABLE player_tournament_statistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  player_id uuid NOT NULL,
  matches_played integer NOT NULL DEFAULT 0,
  runs_scored bigint NOT NULL DEFAULT 0,
  balls_faced bigint NOT NULL DEFAULT 0,
  wickets_taken integer NOT NULL DEFAULT 0,
  runs_conceded bigint NOT NULL DEFAULT 0,
  catches integer NOT NULL DEFAULT 0,
  stumpings integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, player_id)
);

CREATE TABLE player_match_statistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  innings_id uuid,
  player_id uuid NOT NULL,
  runs_scored integer NOT NULL DEFAULT 0,
  balls_faced integer NOT NULL DEFAULT 0,
  wickets_taken integer NOT NULL DEFAULT 0,
  runs_conceded integer NOT NULL DEFAULT 0,
  catches integer NOT NULL DEFAULT 0,
  stumpings integer NOT NULL DEFAULT 0,
  run_outs integer NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (match_id, innings_id, player_id)
);

CREATE TABLE team_tournament_statistics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  tournament_team_id uuid NOT NULL,
  matches_played integer NOT NULL DEFAULT 0,
  wins integer NOT NULL DEFAULT 0,
  losses integer NOT NULL DEFAULT 0,
  ties integer NOT NULL DEFAULT 0,
  points numeric(8,2) NOT NULL DEFAULT 0,
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (tournament_id, tournament_team_id)
);

CREATE TABLE match_awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  match_id uuid NOT NULL,
  player_id uuid NOT NULL,
  award_name varchar(100) NOT NULL,
  description text,
  awarded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (match_id, award_name)
);

CREATE TABLE tournament_awards (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  tournament_id uuid NOT NULL,
  player_id uuid,
  team_id uuid,
  award_name varchar(100) NOT NULL,
  description text,
  awarded_by uuid,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (player_id IS NOT NULL OR team_id IS NOT NULL)
);

CREATE TABLE notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid,
  notification_type varchar(60) NOT NULL,
  title varchar(180) NOT NULL,
  message text NOT NULL,
  reference_type varchar(60),
  reference_id uuid,
  payload jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE user_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id uuid NOT NULL,
  user_id uuid NOT NULL,
  read_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (notification_id, user_id)
);

CREATE TABLE user_devices (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  platform varchar(20) NOT NULL CHECK (platform IN ('web','android','ios')),
  push_token text NOT NULL UNIQUE,
  device_name varchar(160),
  last_seen_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE audit_logs (
  id bigserial PRIMARY KEY,
  organization_id uuid,
  user_id uuid,
  action varchar(100) NOT NULL,
  entity_type varchar(80) NOT NULL,
  entity_id uuid,
  old_values jsonb,
  new_values jsonb,
  ip_address inet,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE system_settings (
  key varchar(120) PRIMARY KEY,
  value jsonb NOT NULL,
  description text,
  updated_by uuid,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE media_files (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  uploaded_by uuid,
  organization_id uuid,
  storage_provider varchar(40) NOT NULL,
  storage_key text NOT NULL,
  public_url text,
  mime_type varchar(120) NOT NULL,
  file_size_bytes bigint NOT NULL CHECK (file_size_bytes >= 0),
  checksum varchar(128),
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (storage_provider, storage_key)
);

CREATE TABLE api_keys (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid NOT NULL,
  name varchar(120) NOT NULL,
  key_prefix varchar(20) NOT NULL,
  key_hash text NOT NULL UNIQUE,
  scopes text[] NOT NULL DEFAULT '{}',
  last_used_at timestamptz,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_by uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

-- Foreign keys are added after table creation to keep dependency order clear.
ALTER TABLE user_roles ADD CONSTRAINT fk_user_roles_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE user_roles ADD CONSTRAINT fk_user_roles_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE;
ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE;
ALTER TABLE role_permissions ADD CONSTRAINT fk_role_permissions_permission FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE;
ALTER TABLE user_sessions ADD CONSTRAINT fk_user_sessions_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE password_resets ADD CONSTRAINT fk_password_resets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE organizations ADD CONSTRAINT fk_organizations_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE organization_members ADD CONSTRAINT fk_org_members_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE organization_members ADD CONSTRAINT fk_org_members_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE organization_members ADD CONSTRAINT fk_org_members_role FOREIGN KEY (role_id) REFERENCES roles(id);
ALTER TABLE organization_invitations ADD CONSTRAINT fk_org_invites_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE organization_invitations ADD CONSTRAINT fk_org_invites_role FOREIGN KEY (role_id) REFERENCES roles(id);
ALTER TABLE organization_invitations ADD CONSTRAINT fk_org_invites_inviter FOREIGN KEY (invited_by) REFERENCES users(id);
ALTER TABLE organization_settings ADD CONSTRAINT fk_org_settings_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE organization_subscriptions ADD CONSTRAINT fk_org_subscriptions_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE tournaments ADD CONSTRAINT fk_tournaments_org FOREIGN KEY (organization_id) REFERENCES organizations(id);
ALTER TABLE tournaments ADD CONSTRAINT fk_tournaments_creator FOREIGN KEY (created_by) REFERENCES users(id);
ALTER TABLE tournament_settings ADD CONSTRAINT fk_tournament_settings_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_groups ADD CONSTRAINT fk_tournament_groups_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_stages ADD CONSTRAINT fk_tournament_stages_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE stage_groups ADD CONSTRAINT fk_stage_groups_stage FOREIGN KEY (stage_id) REFERENCES tournament_stages(id) ON DELETE CASCADE;
ALTER TABLE stage_groups ADD CONSTRAINT fk_stage_groups_group FOREIGN KEY (group_id) REFERENCES tournament_groups(id) ON DELETE CASCADE;
ALTER TABLE stage_groups ADD CONSTRAINT fk_stage_groups_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_group_teams ADD CONSTRAINT fk_group_teams_group FOREIGN KEY (group_id) REFERENCES tournament_groups(id) ON DELETE CASCADE;
ALTER TABLE tournament_group_teams ADD CONSTRAINT fk_group_teams_tournament_team FOREIGN KEY (tournament_team_id) REFERENCES tournament_teams(id) ON DELETE CASCADE;
ALTER TABLE tournament_group_teams ADD CONSTRAINT fk_group_teams_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_sponsors ADD CONSTRAINT fk_tournament_sponsors_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE teams ADD CONSTRAINT fk_teams_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE teams ADD CONSTRAINT fk_teams_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE players ADD CONSTRAINT fk_players_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE team_players ADD CONSTRAINT fk_team_players_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
ALTER TABLE team_players ADD CONSTRAINT fk_team_players_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE team_managers ADD CONSTRAINT fk_team_managers_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
ALTER TABLE team_managers ADD CONSTRAINT fk_team_managers_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE team_staff ADD CONSTRAINT fk_team_staff_team FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE CASCADE;
ALTER TABLE team_staff ADD CONSTRAINT fk_team_staff_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE player_documents ADD CONSTRAINT fk_player_documents_player FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE;
ALTER TABLE player_documents ADD CONSTRAINT fk_player_documents_verifier FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE player_emergency_contacts ADD CONSTRAINT fk_player_contacts_player FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE CASCADE;
ALTER TABLE tournament_team_registrations ADD CONSTRAINT fk_registrations_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_team_registrations ADD CONSTRAINT fk_registrations_team FOREIGN KEY (team_id) REFERENCES teams(id);
ALTER TABLE tournament_team_registrations ADD CONSTRAINT fk_registrations_submitter FOREIGN KEY (submitted_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE tournament_team_registrations ADD CONSTRAINT fk_registrations_reviewer FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE registration_players ADD CONSTRAINT fk_registration_players_registration FOREIGN KEY (registration_id) REFERENCES tournament_team_registrations(id) ON DELETE CASCADE;
ALTER TABLE registration_players ADD CONSTRAINT fk_registration_players_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE tournament_teams ADD CONSTRAINT fk_tournament_teams_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_teams ADD CONSTRAINT fk_tournament_teams_team FOREIGN KEY (team_id) REFERENCES teams(id);
ALTER TABLE tournament_teams ADD CONSTRAINT fk_tournament_teams_registration FOREIGN KEY (registration_id) REFERENCES tournament_team_registrations(id) ON DELETE SET NULL;
ALTER TABLE venues ADD CONSTRAINT fk_venues_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE tournament_venues ADD CONSTRAINT fk_tournament_venues_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_venues ADD CONSTRAINT fk_tournament_venues_venue FOREIGN KEY (venue_id) REFERENCES venues(id);
ALTER TABLE matches ADD CONSTRAINT fk_matches_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE matches ADD CONSTRAINT fk_matches_stage FOREIGN KEY (stage_id) REFERENCES tournament_stages(id) ON DELETE SET NULL;
ALTER TABLE matches ADD CONSTRAINT fk_matches_group FOREIGN KEY (group_id) REFERENCES tournament_groups(id) ON DELETE SET NULL;
ALTER TABLE matches ADD CONSTRAINT fk_matches_team_a FOREIGN KEY (team_a_id) REFERENCES tournament_teams(id);
ALTER TABLE matches ADD CONSTRAINT fk_matches_team_b FOREIGN KEY (team_b_id) REFERENCES tournament_teams(id);
ALTER TABLE matches ADD CONSTRAINT fk_matches_venue FOREIGN KEY (venue_id) REFERENCES venues(id) ON DELETE SET NULL;
ALTER TABLE matches ADD CONSTRAINT fk_matches_creator FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE match_officials ADD CONSTRAINT fk_match_officials_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_officials ADD CONSTRAINT fk_match_officials_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE match_squads ADD CONSTRAINT fk_match_squads_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_squads ADD CONSTRAINT fk_match_squads_team FOREIGN KEY (team_id) REFERENCES tournament_teams(id);
ALTER TABLE match_squads ADD CONSTRAINT fk_match_squads_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE match_tosses ADD CONSTRAINT fk_match_tosses_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_tosses ADD CONSTRAINT fk_match_tosses_winner FOREIGN KEY (toss_winner_team_id) REFERENCES tournament_teams(id);
ALTER TABLE match_tosses ADD CONSTRAINT fk_match_tosses_recorder FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE match_dependencies ADD CONSTRAINT fk_match_dependencies_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_dependencies ADD CONSTRAINT fk_match_dependencies_parent FOREIGN KEY (depends_on_match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_innings ADD CONSTRAINT fk_innings_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_innings ADD CONSTRAINT fk_innings_batting_team FOREIGN KEY (batting_team_id) REFERENCES tournament_teams(id);
ALTER TABLE match_innings ADD CONSTRAINT fk_innings_bowling_team FOREIGN KEY (bowling_team_id) REFERENCES tournament_teams(id);
ALTER TABLE overs ADD CONSTRAINT fk_overs_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE CASCADE;
ALTER TABLE overs ADD CONSTRAINT fk_overs_bowler FOREIGN KEY (bowler_id) REFERENCES players(id) ON DELETE SET NULL;
ALTER TABLE deliveries ADD CONSTRAINT fk_deliveries_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE CASCADE;
ALTER TABLE deliveries ADD CONSTRAINT fk_deliveries_over FOREIGN KEY (over_id) REFERENCES overs(id) ON DELETE CASCADE;
ALTER TABLE deliveries ADD CONSTRAINT fk_deliveries_striker FOREIGN KEY (striker_id) REFERENCES players(id);
ALTER TABLE deliveries ADD CONSTRAINT fk_deliveries_non_striker FOREIGN KEY (non_striker_id) REFERENCES players(id);
ALTER TABLE deliveries ADD CONSTRAINT fk_deliveries_bowler FOREIGN KEY (bowler_id) REFERENCES players(id);
ALTER TABLE deliveries ADD CONSTRAINT fk_deliveries_recorder FOREIGN KEY (recorded_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE delivery_extras ADD CONSTRAINT fk_delivery_extras_delivery FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE;
ALTER TABLE wickets ADD CONSTRAINT fk_wickets_delivery FOREIGN KEY (delivery_id) REFERENCES deliveries(id) ON DELETE CASCADE;
ALTER TABLE wickets ADD CONSTRAINT fk_wickets_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE CASCADE;
ALTER TABLE wickets ADD CONSTRAINT fk_wickets_player FOREIGN KEY (player_out_id) REFERENCES players(id);
ALTER TABLE wickets ADD CONSTRAINT fk_wickets_fielder FOREIGN KEY (fielder_id) REFERENCES players(id) ON DELETE SET NULL;
ALTER TABLE innings_player_appearances ADD CONSTRAINT fk_appearances_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE CASCADE;
ALTER TABLE innings_player_appearances ADD CONSTRAINT fk_appearances_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE innings_player_appearances ADD CONSTRAINT fk_appearances_team FOREIGN KEY (team_id) REFERENCES tournament_teams(id);
ALTER TABLE manual_innings_scores ADD CONSTRAINT fk_manual_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE CASCADE;
ALTER TABLE manual_innings_scores ADD CONSTRAINT fk_manual_innings_user FOREIGN KEY (entered_by) REFERENCES users(id);
ALTER TABLE manual_batting_scores ADD CONSTRAINT fk_manual_batting_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE CASCADE;
ALTER TABLE manual_batting_scores ADD CONSTRAINT fk_manual_batting_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE manual_bowling_figures ADD CONSTRAINT fk_manual_bowling_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE CASCADE;
ALTER TABLE manual_bowling_figures ADD CONSTRAINT fk_manual_bowling_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE scoring_events ADD CONSTRAINT fk_scoring_events_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE scoring_events ADD CONSTRAINT fk_scoring_events_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE SET NULL;
ALTER TABLE scoring_events ADD CONSTRAINT fk_scoring_events_actor FOREIGN KEY (actor_user_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE scoring_revisions ADD CONSTRAINT fk_scoring_revisions_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE scoring_revisions ADD CONSTRAINT fk_scoring_revisions_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE SET NULL;
ALTER TABLE scoring_revisions ADD CONSTRAINT fk_scoring_revisions_user FOREIGN KEY (changed_by) REFERENCES users(id);
ALTER TABLE match_results ADD CONSTRAINT fk_match_results_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_results ADD CONSTRAINT fk_match_results_winner FOREIGN KEY (winner_team_id) REFERENCES tournament_teams(id);
ALTER TABLE match_results ADD CONSTRAINT fk_match_results_player FOREIGN KEY (player_of_match_id) REFERENCES players(id) ON DELETE SET NULL;
ALTER TABLE match_results ADD CONSTRAINT fk_match_results_finalizer FOREIGN KEY (finalized_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE tournament_standings ADD CONSTRAINT fk_standings_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_standings ADD CONSTRAINT fk_standings_stage FOREIGN KEY (stage_id) REFERENCES tournament_stages(id) ON DELETE CASCADE;
ALTER TABLE tournament_standings ADD CONSTRAINT fk_standings_group FOREIGN KEY (group_id) REFERENCES tournament_groups(id) ON DELETE CASCADE;
ALTER TABLE tournament_standings ADD CONSTRAINT fk_standings_team FOREIGN KEY (tournament_team_id) REFERENCES tournament_teams(id) ON DELETE CASCADE;
ALTER TABLE player_tournament_statistics ADD CONSTRAINT fk_player_tournament_stats_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE player_tournament_statistics ADD CONSTRAINT fk_player_tournament_stats_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE player_match_statistics ADD CONSTRAINT fk_player_match_stats_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE player_match_statistics ADD CONSTRAINT fk_player_match_stats_innings FOREIGN KEY (innings_id) REFERENCES match_innings(id) ON DELETE SET NULL;
ALTER TABLE player_match_statistics ADD CONSTRAINT fk_player_match_stats_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE team_tournament_statistics ADD CONSTRAINT fk_team_tournament_stats_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE team_tournament_statistics ADD CONSTRAINT fk_team_tournament_stats_team FOREIGN KEY (tournament_team_id) REFERENCES tournament_teams(id) ON DELETE CASCADE;
ALTER TABLE match_awards ADD CONSTRAINT fk_match_awards_match FOREIGN KEY (match_id) REFERENCES matches(id) ON DELETE CASCADE;
ALTER TABLE match_awards ADD CONSTRAINT fk_match_awards_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE match_awards ADD CONSTRAINT fk_match_awards_user FOREIGN KEY (awarded_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE tournament_awards ADD CONSTRAINT fk_tournament_awards_tournament FOREIGN KEY (tournament_id) REFERENCES tournaments(id) ON DELETE CASCADE;
ALTER TABLE tournament_awards ADD CONSTRAINT fk_tournament_awards_player FOREIGN KEY (player_id) REFERENCES players(id);
ALTER TABLE tournament_awards ADD CONSTRAINT fk_tournament_awards_team FOREIGN KEY (team_id) REFERENCES teams(id);
ALTER TABLE tournament_awards ADD CONSTRAINT fk_tournament_awards_user FOREIGN KEY (awarded_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE notifications ADD CONSTRAINT fk_notifications_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE user_notifications ADD CONSTRAINT fk_user_notifications_notification FOREIGN KEY (notification_id) REFERENCES notifications(id) ON DELETE CASCADE;
ALTER TABLE user_notifications ADD CONSTRAINT fk_user_notifications_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE user_devices ADD CONSTRAINT fk_user_devices_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE;
ALTER TABLE audit_logs ADD CONSTRAINT fk_audit_logs_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE audit_logs ADD CONSTRAINT fk_audit_logs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE system_settings ADD CONSTRAINT fk_system_settings_user FOREIGN KEY (updated_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE media_files ADD CONSTRAINT fk_media_files_user FOREIGN KEY (uploaded_by) REFERENCES users(id) ON DELETE SET NULL;
ALTER TABLE media_files ADD CONSTRAINT fk_media_files_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE SET NULL;
ALTER TABLE api_keys ADD CONSTRAINT fk_api_keys_org FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;
ALTER TABLE api_keys ADD CONSTRAINT fk_api_keys_creator FOREIGN KEY (created_by) REFERENCES users(id);

-- Performance indexes for common joins, tenant filtering, schedules and scoring retrieval.
CREATE INDEX idx_org_members_user ON organization_members(user_id);
CREATE INDEX idx_org_invitations_email_status ON organization_invitations(invited_email, status);
CREATE INDEX idx_tournaments_org_status ON tournaments(organization_id, status);
CREATE INDEX idx_tournaments_dates ON tournaments(start_date, end_date);
CREATE INDEX idx_tournament_stages_tournament ON tournament_stages(tournament_id, sequence_no);
CREATE INDEX idx_teams_org ON teams(organization_id);
CREATE INDEX idx_players_user ON players(user_id);
CREATE INDEX idx_team_players_player ON team_players(player_id);
CREATE INDEX idx_registrations_tournament_status ON tournament_team_registrations(tournament_id, status);
CREATE INDEX idx_registrations_team ON tournament_team_registrations(team_id);
CREATE INDEX idx_tournament_teams_team ON tournament_teams(team_id);
CREATE INDEX idx_matches_tournament_schedule ON matches(tournament_id, scheduled_start);
CREATE INDEX idx_matches_status_schedule ON matches(status, scheduled_start);
CREATE INDEX idx_matches_stage ON matches(stage_id);
CREATE INDEX idx_match_squads_player ON match_squads(player_id);
CREATE INDEX idx_match_officials_user ON match_officials(user_id);
CREATE INDEX idx_innings_match ON match_innings(match_id, innings_number);
CREATE INDEX idx_deliveries_innings ON deliveries(innings_id);
CREATE INDEX idx_deliveries_bowler ON deliveries(bowler_id);
CREATE INDEX idx_deliveries_striker ON deliveries(striker_id);
CREATE INDEX idx_scoring_events_match_sequence ON scoring_events(match_id, sequence_no);
CREATE INDEX idx_scoring_revisions_match ON scoring_revisions(match_id, revision_no);
CREATE INDEX idx_standings_tournament_group ON tournament_standings(tournament_id, group_id, points DESC);
CREATE INDEX idx_player_tournament_stats_player ON player_tournament_statistics(player_id);
CREATE INDEX idx_player_match_stats_player ON player_match_statistics(player_id);
CREATE INDEX idx_notifications_org_created ON notifications(organization_id, created_at DESC);
CREATE INDEX idx_user_notifications_unread ON user_notifications(user_id, read_at);
CREATE INDEX idx_audit_logs_org_created ON audit_logs(organization_id, created_at DESC);
CREATE INDEX idx_media_files_org ON media_files(organization_id);
CREATE INDEX idx_api_keys_org ON api_keys(organization_id);

-- A player can have multiple historical team-player records; enforce one current active record per team/player.
CREATE UNIQUE INDEX uq_team_players_active ON team_players(team_id, player_id) WHERE status = 'active';
CREATE UNIQUE INDEX uq_tournament_registration_active ON tournament_team_registrations(tournament_id, team_id)
  WHERE status IN ('draft','pending','approved');
CREATE UNIQUE INDEX uq_registration_approved_participation ON tournament_teams(registration_id)
  WHERE registration_id IS NOT NULL;

COMMIT;

-- IMPORTANT IMPLEMENTATION NOTES:
-- 1. notifications.reference_type/reference_id is intentionally polymorphic and has no FK.
-- 2. Enforce that match team_a_id/team_b_id, innings teams, toss winner, and result winner
--    belong to the same tournament/match in application services or with additional
--    composite FKs/triggers before production.
-- 3. For ball-by-ball scoring, deliveries/extras/wickets are the event source of truth.
--    Update innings/over aggregates transactionally and broadcast only after commit.
-- 4. For manual scoring, populate manual_* tables and keep match_innings.scoring_mode='manual'.
-- 5. NRR and tournament/player statistics are derived data; rebuild them from completed matches.
-- 6. This schema does not implement DLS calculations or all competition-specific playing
--    conditions; those belong in a versioned rules/scoring service.
