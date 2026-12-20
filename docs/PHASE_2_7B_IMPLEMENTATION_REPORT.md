# CreaseHub — Phase 2.7B Implementation Report: Database Migration & RBAC Foundation

**Date:** 2026-12-19
**Based on:** Approved `docs/PHASE_2_7_ARCHITECTURE_REVIEW.md`
**Prisma Version:** `6.19.3` (not upgraded)
**Scope:** Additive database migration, `PLAYER` role & granular permission seed, `playerId` + per-org permissions in auth context, and `TenantScopeService.hasOrgPermission()`.
**Out of scope (unchanged):** Registration endpoints, Organizer management APIs, Teams CRUD/approval controllers, Player CRUD/invitation/join-request controllers, frontend pages/components, tournament/match/scoring modules.

---

## 1. Files Created and Modified

### Created
- [backend/prisma/migrations/0002_roles_team_onboarding/migration.sql](file:///c:/Users/islam/Music/cricket%20website/backend/prisma/migrations/0002_roles_team_onboarding/migration.sql) — Additive PostgreSQL migration.
- `backups/cricket_tournament_pre_0002.dump` — Pre-migration custom-format PostgreSQL backup (`184,637` bytes, ignored by Git).

### Modified
- [.gitignore](file:///c:/Users/islam/Music/cricket%20website/.gitignore) — Added `backups/` and `*.dump` so database backups are never committed.
- [backend/prisma/schema.prisma](file:///c:/Users/islam/Music/cricket%20website/backend/prisma/schema.prisma) — Added `verifiedAt`/`verifiedBy` on `Player`, new models `TeamApprovalRequest`, `TeamInvitation`, `TeamJoinRequest`, and inverse relations on `User`, `Organization`, `Team`, and `Player`.
- [backend/prisma/seed.cjs](file:///c:/Users/islam/Music/cricket%20website/backend/prisma/seed.cjs) — Added `PLAYER` system role (stable UUID `30000000-0000-4000-8000-000000000004`), all `45` granular permission codes, and `99` idempotent `role_permissions` mappings. Existing user accounts, credentials, and role assignments were not changed.
- [backend/src/auth/auth.constants.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/auth.constants.ts) — Added `RoleName.PLAYER = 'PLAYER'`.
- [backend/src/auth/auth.types.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/auth.types.ts) — Added `playerId: string | null` to `AuthenticatedUser` and `PublicUserProfile`, and optional `permissions?: string[]` to `OrganizationMembershipSummary`.
- [backend/src/auth/auth.service.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/auth.service.ts) — Updated `loadAuthenticatedUser()` to load linked `players_userId` (`take: 1`) as `playerId` and attach per-organization `permissions` to each active `OrganizationMembershipSummary` while preserving flat `user.permissions` for existing `@Permissions(...)` compatibility.
- [backend/src/auth/tenant-scope.service.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/tenant-scope.service.ts) — Added `hasOrgPermission(user, organizationId, permissionCode)`.
- [backend/src/auth/auth.spec.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/auth.spec.ts) — Updated mock user helper with `playerId: null`, added `players_userId: []` to refresh test fixture, and added 3 new unit tests (`hasOrgPermission` multi-org isolation, `PLAYER` role + linked `playerId`, user without player profile).
- [backend/src/organizations/organizations.spec.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/organizations/organizations.spec.ts) — Updated mock user helper with `playerId: null`.

---

## 2. Migration & Backup Status

- **Database target (redacted):** `host=localhost, port=5432, database=cricket_tournament, schema=public`
- **Backup created & verified:** `pg_dump --format=custom --no-owner --no-acl` → `backups/cricket_tournament_pre_0002.dump` (`184,637` bytes). Verified readable via `pg_restore --list` (`416` TOC entries).
- **Pre-migration conflict checks:**
  - Existing `teams.status` values: `[{"status":"active","cnt":6}]`
  - Duplicate non-null `players.user_id`: `[]`
  - Duplicate active `team_players`: `[]`
  - Previously applied migration: `0001_initial`
- **Migration applied:** `0002_roles_team_onboarding` via `npx.cmd prisma migrate deploy`.
- **Migration status:** `2 migrations found in prisma/migrations — Database schema is up to date!`

---

## 3. Existing Data Preservation Results

Verified via live read-only PostgreSQL queries after migration and 2 consecutive seed runs:

| Table | Pre-Migration | Post-Migration & Seed x2 |
|---|---|---|
| `users` | `4` | `4` |
| `roles` | `3` | `4` (`PLAYER` added) |
| `permissions` | `0` | `45` |
| `role_permissions` | `0` | `99` |
| `organizations` | `2` | `2` |
| `teams` | `6` | `6` (all preserved as `active`) |
| `team_managers` | `1` | `1` |
| `players` | `66` | `66` (all existing `null` `user_id` values preserved) |
| `team_players` | `66` | `66` |
| `tournaments` | `2` | `2` |
| `matches` | `2` | `2` |

---

## 4. Four Roles and Permission Counts

| Role | `isSystem` | Mapped Permissions | Notes |
|---|---|---|---|
| `SUPER_ADMIN` | `true` | `45` | Full platform-wide permissions |
| `ORGANIZATION_ADMIN` | `true` | `30` | Org-scoped management (no platform settings, org create/status, organizer mgmt, or `teams:assign_org`) |
| `TEAM_MANAGER` | `true` | `15` | Team ownership, squad, invitations, join-request review, tournament registration submit |
| `PLAYER` | `true` | `9` | Read-only public/team/match views, `players:update_own`, `team_invitations:respond`, `team_join_requests:create`, `reports:own` (`0` admin permissions) |

Technical role name `ORGANIZATION_ADMIN` was preserved in the database and auth layer (UI display label remains a later phase).

---

## 5. New Database Changes & Indexes

- **`teams`:** Expanded `teams_status_check` to `('draft','pending_approval','pending_org_review','active','rejected','inactive','archived')`.
- **`players`:** Added `verified_at timestamptz NULL`, `verified_by uuid NULL` (`FK → users.id ON DELETE SET NULL`), partial unique index `idx_players_user_id_unique (user_id) WHERE user_id IS NOT NULL`, and `idx_players_verified_by`.
- **`team_players`:** Added partial unique index `idx_team_players_active_unique (team_id, player_id) WHERE status = 'active'`.
- **`team_approval_requests`:** Created with `status CHECK ('pending_super_admin','pending_org_review','approved','rejected','cancelled')`, safe FKs (`ON DELETE NO ACTION` on `team_id`/`requested_by`, `SET NULL` on `assigned_organization_id`/`reviewed_by`), and indexes on `(team_id)`, `(status, submitted_at)`, `(assigned_organization_id, status)`.
- **`team_invitations`:** Created with `token_hash UNIQUE`, `status CHECK ('pending','accepted','declined','expired','revoked')`, safe FKs, and indexes on `(team_id, status)`, `(invited_email, status)`, `(invited_player_id, status)`.
- **`team_join_requests`:** Created with `status CHECK ('pending','approved','rejected','cancelled')`, partial unique index `idx_team_join_requests_pending_unique (team_id, player_id) WHERE status = 'pending'`, safe FKs, and indexes on `(team_id, status)`, `(player_id, status)`.
- **`audit_logs`:** Verified compatible with future logging of role/org assignments, team submissions/approvals/rejections, player verification, and squad changes (no schema changes required; `ip_address` remains `Unsupported("inet")`).

---

## 6. Authentication Context & Organization Permission Helper

- **`AuthService.loadAuthenticatedUser()`:**
  - Loads `playerId` from the user's linked `players` record (`null` when unlinked).
  - Populates `organizations[].permissions` strictly from that membership's assigned role so multi-org permissions are never conflated.
  - Preserves existing JWT, rotating `HttpOnly` refresh cookie, and login/refresh/logout/me behavior without exposing secrets.
- **`TenantScopeService.hasOrgPermission(user, organizationId, permissionCode)`:**
  - Returns `true` for `SUPER_ADMIN`.
  - Requires an active `ORGANIZATION_ADMIN` membership in the exact `organizationId` **and** checks that membership's `permissions` array.
  - Never uses permissions granted in another organization or global `user.permissions`.
  - Never treats `TEAM_MANAGER` as an organization administrator.

---

## 7. Verification & Test Results

| Check | Result |
|---|---|
| `npx.cmd prisma validate` | **PASS** |
| `npx.cmd prisma migrate deploy` | **PASS** (`0002_roles_team_onboarding` applied) |
| `npx.cmd prisma generate` | **PASS** (Prisma Client `v6.19.3` generated after stopping backend watch DLL lock) |
| `npx.cmd prisma migrate status` | **PASS** (`Database schema is up to date!`) |
| `npx.cmd prisma db seed` (Run 1) | **PASS** |
| `npx.cmd prisma db seed` (Run 2 — idempotency) | **PASS** (no duplicate roles/permissions/mappings) |
| DB constraint integrity tests (rolled-back transaction) | **PASS** — all 7 `teams.status` values accepted, invalid `teams.status` rejected (`23514`), duplicate non-null `players.user_id` rejected (`23505`), duplicate active `team_players` rejected (`23505`), all 5 `team_approval_requests.status` values accepted, invalid `team_approval_requests.status` rejected (`23514`), duplicate pending `team_join_requests` rejected (`23505`), invalid `team_invitations.status` rejected (`23514`). Zero test rows persisted. |
| `npm.cmd run build` (backend) | **PASS** (exit code `0`) |
| `npm.cmd test` (backend) | **PASS** — `3/3` test files, `38/38` tests (`app.controller.spec.ts`: 1, `auth.spec.ts`: 18, `organizations.spec.ts`: 19) |
| Live smoke test (`http://localhost:3000/api/v1`) | **PASS** — `superadmin@cricket.test` (`login=200`, `me=200`, `perms=45`, `orgs=200`, `orgCount=2`); `lahore.admin@cricket.test` (`login=200`, `me=200`, `perms=30`, `firstOrgPerms=30`, `orgs=200`, `orgCount=1`); `manager.lions@cricket.test` (`login=200`, `me=200`, `perms=15`, `firstOrgPerms=15`, `orgs=403`) |

---

## 8. Remaining Notes / Next Phase

- **Prisma 7 deprecation warning:** `package.json#prisma` prints a harmless heads-up warning under Prisma `6.19.3`.
- **`audit_logs.ip_address`:** Remains `Unsupported("inet")` in Prisma; future audit logging should use raw SQL if recording IP addresses.
- **No frontend changes made in Phase 2.7B:** The backend dev server was restarted (`nest start --watch`, 0 errors) and is ready for Phase 2.7C (self-registration & Organizer management APIs) and UI role label update (`ORGANIZATION_ADMIN` → **Organizer**).
