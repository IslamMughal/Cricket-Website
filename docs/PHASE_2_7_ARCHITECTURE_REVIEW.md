# CreaseHub — Phase 2.7A: Role, Permission & Team Onboarding Architecture Review

**Date:** 2026-12-19
**Type:** Read-only architecture review and implementation plan (no application code, schema, migrations, or seed data modified).
**Target Stack:** Next.js 15 / React 19 / TypeScript / Tailwind CSS 4 · NestJS 12 · PostgreSQL · Prisma `6.19.3` (61 tables).

---

## 1. Current Architecture Findings

### Verified Existing Capabilities
- **Authentication & Sessions:** JWT access tokens (`15m` default) + rotating `HttpOnly` refresh cookies (`creasehub_refresh_token`) hashed with SHA-256 in `user_sessions`, with reuse detection and session revocation.
- **Authorization Infrastructure:**
  - Global `ThrottlerGuard`, `AuthGuard`, and `RolesGuard` are registered in `backend/src/app.module.ts`.
  - `RolesGuard` already supports **both** `@Roles(...)` and `@Permissions(...)` metadata (`backend/src/auth/guards/roles.guard.ts`).
  - `AuthService.loadAuthenticatedUser()` already loads global `user_roles` → `role_permissions` → `permissions.code` **and** active `organization_members` → `role_permissions` → `permissions.code`, flattening them into `user.permissions`.
  - `TenantScopeService` already provides `assertOrganizationAccess`, `assertTeamAccess`, `assertPlayerAccess`, `assertMatchAccess`, and Prisma `where` builders.
- **Implemented Domain Modules:** Only `AuthModule` and `OrganizationsModule` (Phase 3.1).
- **Frontend Auth & Org Integration:** Phase 2.5 (in-memory access token, cookie refresh retry, `/login`, protected `/dashboard/*`) and Phase 2.6 (live `/dashboard/organizations` connected to PostgreSQL) are complete.

### Architectural Gaps Found
1. **No `PLAYER` role:** Exists in neither `roles` table, `seed.cjs`, `backend/src/auth/auth.constants.ts`, nor `frontend/src/types/dashboard.ts`.
2. **Empty permission tables:** `permissions` and `role_permissions` exist in PostgreSQL and are already read by `AuthService`, but contain **0 rows**. Authorization currently relies solely on role names.
3. **No self-registration endpoints:** `AuthController` only has `login`, `refresh`, `logout`, and `me`. No signup or invite-acceptance flow exists.
4. **No `player` context in `AuthenticatedUser`:** `AuthService.loadAuthenticatedUser()` loads `organizations` and `managedTeams`, but does not load the user's linked `players` record (`playerId`).
5. **Global role vs. org role conflation:** `AuthService` merges permissions from `organization_members` into one flat `user.permissions` set without scoping which organization granted each permission. For a user who is `ORGANIZATION_ADMIN` of Org A and `TEAM_MANAGER` of Org B, flat permission checks alone are **insufficient** — every handler must still check resource scope via `TenantScopeService`.
6. **UI label requirement:** Keep technical role `ORGANIZATION_ADMIN` in the database, JWT, and backend guards; update UI labels in `ROLE_META` (`frontend/src/lib/roles.ts`) to display **Organizer**.

---

## 2. Existing Database Relationship Findings

All findings below were verified directly against `backend/prisma/schema.prisma`, `backend/prisma/migrations/0001_initial/migration.sql`, `backend/prisma/seed.cjs`, and read-only queries against live PostgreSQL.

| Table | Verified Live Count | Key Constraints / Columns | Finding |
|---|---|---|---|
| `users` | `4` | `status CHECK ('active','inactive','suspended','pending')`; `email UNIQUE` | Supports pending accounts prior to verification/approval. |
| `roles` | `3` | `name UNIQUE`, `is_system boolean` | Contains `SUPER_ADMIN`, `ORGANIZATION_ADMIN`, `TEAM_MANAGER`. **`PLAYER` does NOT exist.** |
| `permissions` | `0` | `code VARCHAR(120) UNIQUE` | Ready to populate with granular permission codes. |
| `role_permissions` | `0` | `PK (role_id, permission_id)` | Ready to map roles to permission codes. |
| `user_roles` | `4` | `PK (user_id, role_id)` | Links users to global system roles. |
| `organization_members` | `3` | `UNIQUE (organization_id, user_id)`, `status CHECK ('invited','active','suspended','left')` | Supports multi-org membership and org-scoped roles. |
| `organization_invitations` | `0` | `token_hash UNIQUE`, `status CHECK ('pending','accepted','expired','revoked')` | **Strictly for organization membership invitations** (requires `organization_id`). Cannot be reused as-is for team/player invitations. |
| `organizations` | `2` | `slug UNIQUE`, `status CHECK ('active','inactive','suspended')` | Fully supports Phase 3.1. |
| `teams` | `6` | `organization_id uuid NULL`, `created_by uuid NULL`, `status CHECK ('active','inactive','archived')` | **Supports unassigned teams (`organization_id IS NULL`)** and archival (`'archived'`). **Does NOT support** `draft`/`pending`/`rejected` approval states or organization routing/review metadata. |
| `team_managers` | `1` | `UNIQUE (team_id, user_id)`, `role_title DEFAULT 'Manager'` | **Supports independent team ownership** without an organization. |
| `players` | `66` | `user_id uuid NULL` (0 of 66 currently linked) | Direct nullable FK to `users.id`, **but lacks a `UNIQUE` constraint on `user_id`** (one user could accidentally link to multiple player profiles). No `verified_at` / identity-lock fields. |
| `team_players` | `66` | `status CHECK ('active','inactive','transferred')`, `CHECK (left_on >= joined_on)` | **Cannot represent** pending join requests or invitations. Also lacks a partial unique index to prevent duplicate active memberships for the same `(team_id, player_id)`. |
| `tournament_team_registrations` | `—` | `registration_source CHECK ('online','organizer')`, `status CHECK ('draft','pending','approved','rejected','withdrawn')`, `submitted_by`, `reviewed_by`, `reviewed_at`, `notes`, `ON DELETE NO ACTION` on `team_id` | Already models tournament applications & review workflow well, and protects teams with registration history from hard deletion. |
| `registration_players` | `—` | `UNIQUE (registration_id, player_id)`, `eligibility_status CHECK ('pending','approved','rejected')` | Ready for tournament squad locking/eligibility. |
| `audit_logs` | `—` | `organization_id NULL`, `user_id NULL`, `action`, `entity_type`, `entity_id`, `old_values jsonb`, `new_values jsonb`, `ip_address inet` | **Can be reused directly** for team approval/assignment history and sensitive admin actions. Note `ip_address` is `Unsupported("inet")` in Prisma. |
| `user_sessions` | `—` | `refresh_token_hash UNIQUE`, `expires_at`, `revoked_at` | Working; no changes needed. |

### Direct Answers to the 8 Verification Questions
1. **Does `PLAYER` role exist?** **No.** Only `SUPER_ADMIN`, `ORGANIZATION_ADMIN`, and `TEAM_MANAGER` exist.
2. **Do `permissions` and `role_permissions` contain data?** **No** (`0` rows each).
3. **Do `users` and `players` have a direct relationship?** **Yes** (`players.user_id → users.id`, nullable, currently `0/66` linked, **missing `UNIQUE` constraint**).
4. **Does `teams.organizationId` support unassigned teams?** **Yes** (`organization_id` is nullable).
5. **Existing `teams.status` values & CHECK constraints:** `'active'`, `'inactive'`, `'archived'` only. No approval workflow statuses exist.
6. **Do `team_managers` support independent team ownership?** **Yes** (`team_id`, `user_id`, `role_title`, independent of `organization_id`).
7. **Can organization assignment & approval history be recorded safely?** **Partially.** `audit_logs` can record every historical event safely (immutable JSON diff with `organization_id`, `user_id`, `entity_id`), **but** current pending-approval routing requires new columns on `teams` or a dedicated `team_approval_requests` table so Organizers only see requests explicitly routed to their org.
8. **Can existing tables be reused?** **Yes** — reuse `roles`, `permissions`, `role_permissions`, `user_roles`, `organization_members`, `teams`, `team_managers`, `players`, `team_players`, `tournament_team_registrations`, `registration_players`, `audit_logs`, and `user_sessions`. Only add minimal targeted schema extensions for (a) team approval/routing, (b) team-player invitations & join requests, and (c) `players.user_id` uniqueness + verification protection.

---

## 3. Four-Role Permission Matrix

Scopes:
- **Platform:** All organizations, teams, users, and global settings.
- **Org:** Only resources belonging to an organization where the user holds an active `ORGANIZATION_ADMIN` membership (`TenantScopeService.getAdminOrganizationIds`).
- **Team:** Only teams where the user has a `team_managers` row (`TenantScopeService.getManagedTeamIds`).
- **Self:** Only the authenticated user's own `players` record (`player.userId === user.id`).

| Domain / Operation | `SUPER_ADMIN` | `ORGANIZATION_ADMIN` (*Organizer*) | `TEAM_MANAGER` | `PLAYER` |
|---|---|---|---|---|
| **Organizations** — Create / Status / Archive | Platform | Denied | Denied | Denied |
| **Organizations** — View / Update profile | Platform | Org (own only) | Denied | Denied |
| **Organizer Accounts** — Create / Assign / Remove | Platform | Denied | Denied | Denied |
| **Tournaments** — Create / Update / Archive / Publish | Platform | Org | Denied | Denied |
| **Tournaments** — View | Platform | Org (all) + Public | Public / Entered | Public / Participating |
| **Teams** — Create independently (unassigned) | Platform | Org (creates inside own org) | Team (own, unassigned initially) | Denied |
| **Teams** — View / Update profile | Platform | Org (assigned teams) | Team (own teams) | Read-only (own teams + public directory) |
| **Teams** — Submit for approval | Platform | N/A | Team (own draft/rejected) | Denied |
| **Teams** — Approve / Reject / Assign to Org | Platform (any) | **Org (only explicitly routed requests)** | Denied | Denied |
| **Teams** — Archive / Deletion request | Platform (archive; block hard delete w/ history) | Org (archive / request) | Team (archive request on own) | Denied |
| **Team Squad (`team_players`)** — Add / Update jersey / Remove | Platform | Org (teams in org) | Team (own teams) | Denied |
| **Player Profile** — Create / Update editable fields | Platform | Read-only (org players) | Read-only (squad players) | **Self (own profile only)** |
| **Player Profile** — Modify verified identity | Platform | Org (verify documents) | Denied | **Denied** |
| **Player Invitations** — Send / Revoke | Platform | Org (optional) | Team (own teams) | Denied |
| **Player Invitations** — Accept / Decline | — | — | — | **Self (matching user/email)** |
| **Join Requests** — Create / Cancel | — | — | — | **Self (own player profile)** |
| **Join Requests** — View / Approve / Reject | Platform | Org (teams in org, view/audit) | Team (own teams) | Self (own requests) |
| **Tournament Applications** — Apply / Withdraw | Platform | Org (create on behalf) | Team (own approved teams) | Denied |
| **Tournament Applications** — Approve / Reject | Platform | Org (own tournaments) | Denied | Denied |
| **Matches & Scoring** — Create / Schedule / Officials | Platform | Org | Denied | Denied |
| **Matches & Scoring** — Live ball-by-ball scoring | Platform | Org (or assigned scorer) | View | View |
| **Reports & Statistics** | Platform | Org | Team (own team stats) | Self (own stats + public) |
| **Platform Settings & Permissions** | Platform | Denied | Denied | Denied |

---

## 4. Proposed Granular Permission Naming Convention

Format: `<resource>:<action>` (lowercase, colon-separated). Enforced alongside `TenantScopeService` (never permission code alone).

| Resource | Permission Codes |
|---|---|
| Organizations | `organizations:create`, `organizations:read`, `organizations:update`, `organizations:status` |
| Organizers / Users | `users:read`, `organizers:manage`, `roles:assign`, `permissions:manage` |
| Tournaments | `tournaments:create`, `tournaments:read`, `tournaments:update`, `tournaments:archive`, `tournaments:publish` |
| Venues | `venues:create`, `venues:read`, `venues:update`, `venues:archive` |
| Teams | `teams:create`, `teams:read`, `teams:update`, `teams:submit`, `teams:approve`, `teams:assign_org`, `teams:archive` |
| Squads | `squads:read`, `squads:manage` |
| Players | `players:read`, `players:update_own`, `players:verify` |
| Onboarding | `team_invitations:manage`, `team_invitations:respond`, `team_join_requests:create`, `team_join_requests:review` |
| Registrations | `registrations:submit`, `registrations:review`, `registrations:read` |
| Matches & Scoring | `matches:manage`, `matches:read`, `scoring:record`, `scoring:finalize` |
| Reports & Settings | `reports:platform`, `reports:org`, `reports:team`, `reports:own`, `platform_settings:manage` |

*Recommendation for NestJS enforcement:* Keep `user.roles` + `user.permissions` for coarse `@Permissions(...)` checks in `RolesGuard`, **and** always execute `TenantScopeService.assert*` in the service layer against the real database row. For multi-org users, add a helper `hasOrgPermission(user, organizationId, code)` in `TenantScopeService` so Org A's admin role never leaks into Org B.

---

## 5. Team Creation and Approval Workflow

### State Machine
```text
draft ──(submit)──► pending_approval ──(Super Admin assigns/routes to Org)──► pending_org_review
   ▲                       │                                                         │
   │                       ├──(Super Admin approves directly)──► active ◄─(Organizer approves)
   │                       └──(Super Admin rejects)────────────► rejected
   │                                                                 │
   └───────────────────(Team Manager edits & resubmits)──────────────┘
```
*Note: `active` teams can later transition to `inactive` or `archived` (never hard-deleted if referenced by `tournament_team_registrations`, `tournament_teams`, or `matches`).*

### Step-by-Step Rules
1. **Manager registers** → assigned global role `TEAM_MANAGER`.
2. **Manager creates team** → `teams.organization_id = NULL`, `teams.status = 'draft'`, `teams.created_by = user.id`; a `team_managers` row (`role_title: 'Owner'`, or `'Manager'`) is created in the **same transaction**.
3. **Manager submits for approval** → status moves to `pending_approval`; creates a `team_approval_requests` row (or updates review fields) and logs an `audit_logs` entry (`action: 'team.submitted'`).
4. **Super Admin reviews queue** → sees all `pending_approval` and `pending_org_review` requests. Can:
   - **Approve directly** (optionally setting `organization_id`), moving team to `active`.
   - **Route/assign to an Organization** (`assigned_organization_id = orgId`), moving status to `pending_org_review`.
   - **Reject** with `review_notes`.
5. **Organizer reviews queue** → query strictly filters `WHERE assigned_organization_id IN (:adminOrgIds) AND status = 'pending_org_review'`. **Never sees unassigned requests or another organization's requests.**
6. **Upon approval** → `teams.status = 'active'`, `teams.organization_id = approvedOrgId`, `reviewed_by`, `reviewed_at` saved, and `audit_logs` written in one Prisma transaction.
7. **Deletion protection** → `tournament_team_registrations.team_id` already uses `ON DELETE NO ACTION`. Add an explicit service check before any delete: if a team has any registration, match, or stats history, return `409 Conflict` and recommend **archiving** (`status = 'archived'`) or submitting a deletion request.

---

## 6. Player Onboarding Workflows

### A. Self-Registration & Join Request
1. Player calls `POST /api/v1/auth/register` (with `role: 'PLAYER'` server-enforced for player signup) → creates `users` row + `user_roles(PLAYER)` + linked `players` row (`user_id = user.id`) in one transaction.
2. Player updates their own editable profile (`battingStyle`, `bowlingStyle`, `playingRole`, `profilePhotoUrl`, `nationality`, etc.) — **cannot** edit verified identity fields (`fullName` once verified, `dateOfBirth` once verified, or `player_documents.verification_status`).
3. Player searches `active` teams (`GET /api/v1/teams/directory` — public-safe projection without private contact info).
4. Player submits join request (`POST /api/v1/teams/:teamId/join-requests`). Duplicate pending requests blocked by unique constraint.
5. Team Manager of `:teamId` views requests and accepts or rejects (`PATCH /api/v1/team-join-requests/:id`).
   - On **accept** (inside transaction): marks request `approved`, inserts `team_players` (`status: 'active'`, `joined_on: today`), writes `audit_logs`.

### B. Invitation (Existing or New Player)
1. Team Manager invites a player by email (`POST /api/v1/teams/:teamId/invitations`). Stores **SHA-256 `token_hash`**, `expires_at` (e.g., 7 days), `invited_by`, `status: 'pending'` (mirroring `organization_invitations`).
2. Existing player logs in, or new player registers via the invitation link (verifying email matches `invited_email`).
3. Player completes required profile fields if no `players` row exists yet.
4. Player accepts or declines (`POST /api/v1/team-invitations/:token/respond`).
   - Membership row in `team_players` is created **only after acceptance**, inside a transaction that also marks the invitation `accepted` (`accepted_at = now()`).

---

## 7. Required Database Changes (Minimal & Safe)

No existing tables are deleted or renamed. Prisma remains `6.19.3`. All additions should be a **single additive migration** (`0002_roles_team_onboarding`).

| Existing Table / Field | Proposed Change | Why Necessary | Can Existing Structure Be Reused? |
|---|---|---|---|
| `roles` (data only) | Seed `PLAYER` system role (`is_system: true`) | Required 4th role. | Yes — existing `roles` table. |
| `permissions`, `role_permissions` (data only) | Seed granular permission codes & mappings for all 4 roles | Tables exist but are currently empty (`0` rows). | Yes — existing tables. |
| `teams.status` (CHECK constraint) | Expand CHECK from `('active','inactive','archived')` to `('draft','pending_approval','pending_org_review','active','rejected','inactive','archived')` | Needed to enforce team approval lifecycle at DB level. | Yes — existing `teams.status` column. |
| `players.user_id` | Add `UNIQUE` constraint (partial: `WHERE user_id IS NOT NULL`) | Guarantees 1-to-1 link between `users` and `players` while keeping `66` unlinked seeded players valid. | Yes — existing `players.user_id` column. |
| `players` (optional columns) | Add `verified_at timestamptz NULL`, `verified_by uuid NULL` (FK `users.id`) | Locks verified identity fields against player self-modification. | Partially — `player_documents` tracks document verification, but `players` has no identity-lock timestamp. |
| `team_players` | Add partial unique index `UNIQUE (team_id, player_id) WHERE status = 'active'` | Prevents duplicate active squad memberships under race conditions. | Yes — existing `team_players` table. |
| **New table:** `team_approval_requests` | `id`, `team_id` FK, `requested_by` FK `users`, `assigned_organization_id` FK `organizations NULL`, `status` CHECK (`pending_super_admin`,`pending_org_review`,`approved`,`rejected`,`cancelled`), `notes`, `review_notes`, `reviewed_by` FK `users NULL`, `submitted_at`, `reviewed_at` | Routes unassigned teams strictly to Super Admin or one designated Organizer, and keeps full submission/rejection history without polluting `teams`. | `audit_logs` records history but cannot power fast, indexed, tenant-scoped Organizer approval queues. |
| **New table:** `team_invitations` | Mirror `organization_invitations` with `team_id` FK, `invited_email`, `invited_player_id` FK `players NULL`, `invited_by` FK `users`, `token_hash UNIQUE`, `status` CHECK (`pending`,`accepted`,`declined`,`expired`,`revoked`), `expires_at`, `responded_at`, `created_at` | `organization_invitations` requires `organization_id` and org `role_id`; cannot model player-to-team invites. | Pattern reused from `organization_invitations`. |
| **New table:** `team_join_requests` | `id`, `team_id` FK, `player_id` FK `players`, `requested_by` FK `users`, `message`, `status` CHECK (`pending`,`approved`,`rejected`,`cancelled`), `reviewed_by` FK `users NULL`, `reviewed_at`, `review_notes`, `created_at` + partial `UNIQUE (team_id, player_id) WHERE status = 'pending'` | Keeps unapproved requests out of `team_players` so roster/stats queries remain clean and unambiguous. | Cannot cleanly overload `team_players` (which tracks joined/left dates and jersey numbers). |

*Note on `audit_logs`:* Reuse as-is for immutable audit history of role grants, team approvals/rejections, org assignments, squad additions/removals, and player verification.

---

## 8. Proposed API Endpoints (under `/api/v1`)

- **Auth & Registration:**
  - `POST /auth/register` — self-registration (explicit allowlist: `TEAM_MANAGER` or `PLAYER` only; **never** accepts `SUPER_ADMIN` or `ORGANIZATION_ADMIN`).
- **Admin / Organizer Account Management (`SUPER_ADMIN` only):**
  - `POST /admin/organizers` — create Organizer account & assign to organization (`organization_members`).
  - `GET /admin/organizers` — list Organizers and assigned organizations.
  - `PATCH /admin/organizers/:userId/organizations` — assign/revoke org memberships.
- **Teams & Approval:**
  - `POST /teams` — create team (`TEAM_MANAGER` creates unassigned `draft`; `ORGANIZATION_ADMIN` creates in own org).
  - `GET /teams` — tenant-scoped list (`SUPER_ADMIN`: all, `ORGANIZATION_ADMIN`: org teams, `TEAM_MANAGER`: own teams).
  - `GET /teams/directory` — public/player-safe list of `active` teams for join requests.
  - `GET /teams/:id`, `PATCH /teams/:id` — scoped view/update.
  - `POST /teams/:id/submit` — `TEAM_MANAGER` submits `draft`/`rejected` team.
  - `GET /team-approvals` — `SUPER_ADMIN` (all pending), `ORGANIZATION_ADMIN` (`assigned_organization_id IN :adminOrgIds AND status = 'pending_org_review'`).
  - `PATCH /team-approvals/:requestId/assign-org` — `SUPER_ADMIN` routes request to an organization.
  - `PATCH /team-approvals/:requestId/decision` — approve/reject (`SUPER_ADMIN` any, `ORGANIZATION_ADMIN` only routed requests).
  - `PATCH /teams/:id/archive` — archive team safely (blocks hard delete when history exists).
- **Players & Onboarding:**
  - `GET /players/me`, `PATCH /players/me` — `PLAYER` views/updates own editable fields (verified identity locked).
  - `GET /players/:id`, `PATCH /players/:id/verify` — scoped read; `SUPER_ADMIN`/`ORGANIZATION_ADMIN` identity verification.
  - `POST /teams/:teamId/invitations`, `GET /teams/:teamId/invitations`, `DELETE /team-invitations/:id` — `TEAM_MANAGER` invite lifecycle.
  - `GET /players/me/invitations`, `POST /team-invitations/:token/respond` — `PLAYER` accept/decline.
  - `POST /teams/:teamId/join-requests`, `GET /players/me/join-requests`, `DELETE /team-join-requests/:id` — `PLAYER` join request lifecycle.
  - `GET /teams/:teamId/join-requests`, `PATCH /team-join-requests/:id` — `TEAM_MANAGER` review.

---

## 9. Proposed Frontend Dashboard & Navigation Changes

- **Role Display Names (`frontend/src/lib/roles.ts`):**
  - Keep technical enum `ORGANIZATION_ADMIN`; update `label: "Organizer"`, `shortLabel: "Organizer"`.
  - Add `PLAYER` to `UserRole`, `ROLE_META`, and `derivePrimaryRole()` in `AuthContext.tsx`.
- **Navigation Updates (`DASHBOARD_NAV_ITEMS`):**
  - Add `Team Approvals` (`/dashboard/team-approvals`) — `SUPER_ADMIN`, `ORGANIZATION_ADMIN`.
  - Add `My Profile` / `Invitations & Requests` (`/dashboard/player` or `/dashboard/players/me`) — `PLAYER`.
  - Add `Organizers` (`/dashboard/organizers`) — `SUPER_ADMIN` only.
  - Keep `Organizations` visible to `SUPER_ADMIN` and `ORGANIZATION_ADMIN` (Organizer).
  - Update `Teams` page so `TEAM_MANAGER` can create an independent team, submit for approval, manage squad invitations, and review join requests.
- **Public Registration (`/register`):** Role choice limited strictly to **Team Manager** or **Player** (no admin/organizer signup).

---

## 10. Security Risks and Safeguards

| Risk | Safeguard |
|---|---|
| Privilege escalation on self-registration | `RegisterDto` strictly allows only `TEAM_MANAGER` or `PLAYER` (rejects any other role via `ValidationPipe` + explicit check). |
| Multi-org permission bleed | Never rely on flat `user.permissions` for org-scoped endpoints; enforce `TenantScopeService.hasOrgPermission(user, orgId, code)` against `organization_members`. |
| Organizer seeing unassigned/other-org team requests | Strict SQL filter: `assigned_organization_id IN (:adminOrgIds) AND status = 'pending_org_review'`. Return `403` on direct ID access to another org's request. |
| Invitation token leakage / replay | Store SHA-256 `token_hash` only; check `expires_at > now()`, `status === 'pending'`, and verify authenticated user's email matches `invited_email` inside a transaction. |
| Duplicate squad membership race condition | Partial unique index `UNIQUE (team_id, player_id) WHERE status = 'active'` + transactional approval. |
| Player editing verified identity fields | Explicit DTO allowlist on `PATCH /players/me`; reject changes to `fullName`/`dateOfBirth` when `verifiedAt !== null`. |
| Loss of historical match/tournament data | Block hard `DELETE /teams/:id` when registrations/matches exist; enforce archival (`status = 'archived'`). |
| Unaudited privileged actions | Write `audit_logs` inside the same Prisma transaction for org assignments, approvals, rejections, role grants, and squad changes. |

---

## 11. Recommended Implementation Sequence

1. **Phase 2.7B — Database Migration & RBAC Seed:**
   - Apply additive migration `0002_roles_team_onboarding` (`teams.status` CHECK, `players.user_id` unique index + `verified_at`/`verified_by`, `team_players` partial unique index, `team_approval_requests`, `team_invitations`, `team_join_requests`).
   - Seed `PLAYER` role, `permissions`, and `role_permissions`.
   - Add `PLAYER` to `auth.constants.ts` and `playerId` + `hasOrgPermission()` to `AuthService` / `TenantScopeService`.
2. **Phase 2.7C — Registration & Organizer Management API:**
   - Implement `POST /auth/register` (`TEAM_MANAGER` / `PLAYER`).
   - Implement `SUPER_ADMIN` Organizer account & org-assignment endpoints.
   - Add `/register` page + update UI role labels (`ORGANIZATION_ADMIN` → **Organizer**).
3. **Phase 3.2 — Teams & Team Approval Workflow:**
   - Implement Teams CRUD, independent creation, submission, Super Admin routing/approval, Organizer routed-queue approval, safe archival, and audit logging.
   - Connect `/dashboard/teams` and add `/dashboard/team-approvals`.
4. **Phase 3.3 — Players & Onboarding Workflows:**
   - Implement Player self-profile (with verification lock), Team Invitations, and Join Requests APIs.
   - Connect `/dashboard/players` and add player onboarding views.
5. **Phase 3.4+ — Tournaments, Venues, Matches, Live Scoring & Reports.**

---

## 12. Test Cases for Role Isolation & Unauthorized Access

1. **Self-registration escalation:** `POST /auth/register` with `role: "SUPER_ADMIN"` or `"ORGANIZATION_ADMIN"` → `400`/`403`.
2. **Independent team creation:** `TEAM_MANAGER` creates team → `organization_id` is `null`, `status` is `'draft'`, creator has `team_managers` row.
3. **Organizer isolation on approvals:**
   - `ORGANIZATION_ADMIN` (Org A) cannot list unassigned `pending_approval` requests.
   - `ORGANIZATION_ADMIN` (Org A) cannot list or approve a request routed to Org B (`403`).
   - `ORGANIZATION_ADMIN` (Org A) **can** approve a request routed to Org A; team becomes `active` with `organization_id = Org A`.
4. **Cross-manager isolation:** Team Manager A cannot update Team B, invite players to Team B, or approve join requests for Team B (`403`).
5. **Safe deletion:** Deleting a team with `tournament_team_registrations` or `matches` fails with `409`; archival sets `status = 'archived'`.
6. **Player self-scope:**
   - `PLAYER` cannot edit another player's profile (`403`).
   - `PLAYER` cannot modify verified identity fields once `verified_at` is set (`400`/`403`).
   - `PLAYER` cannot create teams, invite players, or access `/organizations` (`403`).
7. **Invitation security:** Expired, revoked, already-accepted, or wrong-email invitation token fails (`400`/`401`/`403`); `team_players` row is **not** created on decline.
8. **Duplicate prevention:** Duplicate pending join request or concurrent invitation accept does not create duplicate `active` `team_players` rows (`409`).
9. **Multi-org permission scoping:** User with `ORGANIZATION_ADMIN` in Org A and `TEAM_MANAGER` in Org B cannot approve Org B teams or edit Org B settings (`403`).
10. **Audit logging:** Every team approval, rejection, org assignment, and Organizer assignment writes an `audit_logs` record atomically.
