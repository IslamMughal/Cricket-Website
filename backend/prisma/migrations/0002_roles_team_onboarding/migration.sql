-- Phase 2.7B: Database Migration & RBAC Foundation
-- Additive migration preserving all existing tables and records.

-- A. Expand teams.status CHECK constraint for team approval lifecycle
ALTER TABLE teams DROP CONSTRAINT IF EXISTS teams_status_check;
ALTER TABLE teams
  ADD CONSTRAINT teams_status_check
  CHECK (status IN ('draft','pending_approval','pending_org_review','active','rejected','inactive','archived'));

-- B. Players identity verification fields + partial unique user_id index
ALTER TABLE players
  ADD COLUMN IF NOT EXISTS verified_at timestamptz,
  ADD COLUMN IF NOT EXISTS verified_by uuid;

ALTER TABLE players
  ADD CONSTRAINT fk_players_verifier
  FOREIGN KEY (verified_by) REFERENCES users(id) ON DELETE SET NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_players_user_id_unique
  ON players (user_id)
  WHERE user_id IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_players_verified_by
  ON players (verified_by)
  WHERE verified_by IS NOT NULL;

-- C. Prevent duplicate active team-player memberships
CREATE UNIQUE INDEX IF NOT EXISTS idx_team_players_active_unique
  ON team_players (team_id, player_id)
  WHERE status = 'active';

-- D. Team approval requests (supports Super Admin & org-routed Organizer review)
CREATE TABLE team_approval_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  requested_by uuid NOT NULL,
  assigned_organization_id uuid,
  status varchar(30) NOT NULL DEFAULT 'pending_super_admin'
    CHECK (status IN ('pending_super_admin','pending_org_review','approved','rejected','cancelled')),
  notes text,
  review_notes text,
  reviewed_by uuid,
  submitted_at timestamptz NOT NULL DEFAULT now(),
  reviewed_at timestamptz,
  CONSTRAINT fk_team_approval_requests_team
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE NO ACTION,
  CONSTRAINT fk_team_approval_requests_requester
    FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE NO ACTION,
  CONSTRAINT fk_team_approval_requests_assigned_org
    FOREIGN KEY (assigned_organization_id) REFERENCES organizations(id) ON DELETE SET NULL,
  CONSTRAINT fk_team_approval_requests_reviewer
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE INDEX idx_team_approval_requests_team_id
  ON team_approval_requests (team_id);

CREATE INDEX idx_team_approval_requests_status_submitted
  ON team_approval_requests (status, submitted_at);

CREATE INDEX idx_team_approval_requests_org_status
  ON team_approval_requests (assigned_organization_id, status);

-- E. Team invitations (player invitations sent by Team Managers / admins)
CREATE TABLE team_invitations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  invited_email varchar(255) NOT NULL,
  invited_player_id uuid,
  invited_by uuid NOT NULL,
  token_hash text NOT NULL UNIQUE,
  status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','accepted','declined','expired','revoked')),
  expires_at timestamptz NOT NULL,
  responded_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_team_invitations_team
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE NO ACTION,
  CONSTRAINT fk_team_invitations_player
    FOREIGN KEY (invited_player_id) REFERENCES players(id) ON DELETE SET NULL,
  CONSTRAINT fk_team_invitations_inviter
    FOREIGN KEY (invited_by) REFERENCES users(id) ON DELETE NO ACTION
);

CREATE INDEX idx_team_invitations_team_status
  ON team_invitations (team_id, status);

CREATE INDEX idx_team_invitations_email_status
  ON team_invitations (invited_email, status);

CREATE INDEX idx_team_invitations_player_status
  ON team_invitations (invited_player_id, status);

-- F. Team join requests (player-initiated requests to join an active team)
CREATE TABLE team_join_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  team_id uuid NOT NULL,
  player_id uuid NOT NULL,
  requested_by uuid NOT NULL,
  message text,
  status varchar(20) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending','approved','rejected','cancelled')),
  reviewed_by uuid,
  reviewed_at timestamptz,
  review_notes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT fk_team_join_requests_team
    FOREIGN KEY (team_id) REFERENCES teams(id) ON DELETE NO ACTION,
  CONSTRAINT fk_team_join_requests_player
    FOREIGN KEY (player_id) REFERENCES players(id) ON DELETE NO ACTION,
  CONSTRAINT fk_team_join_requests_requester
    FOREIGN KEY (requested_by) REFERENCES users(id) ON DELETE NO ACTION,
  CONSTRAINT fk_team_join_requests_reviewer
    FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL
);

CREATE UNIQUE INDEX idx_team_join_requests_pending_unique
  ON team_join_requests (team_id, player_id)
  WHERE status = 'pending';

CREATE INDEX idx_team_join_requests_team_status
  ON team_join_requests (team_id, status);

CREATE INDEX idx_team_join_requests_player_status
  ON team_join_requests (player_id, status);
