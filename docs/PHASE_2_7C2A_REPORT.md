# CreaseHub — Phase 2.7C2A Report: Backend Organizer Self-Registration & Organization Onboarding

**Date:** 2026-12-20
**Scope:** Backend-only adjustments for the revised business architecture allowing Organizers (`ORGANIZATION_ADMIN`) to self-register and create their own organizations without Super Admin approval.
**Phase 2.7C2B (Frontend):** **Not started** (awaiting review and explicit instruction).
**Database migrations:** **None** (`0001_initial` and `0002_roles_team_onboarding` unchanged; Prisma remains `6.19.3`).

---

## 1. Files Created and Modified

### Created
- [backend/src/auth/dto/register-organizer.dto.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/dto/register-organizer.dto.ts) — `RegisterOrganizerDto` (`fullName`, `email`, `password` using shared password policy, optional `phone`).

### Modified
- [backend/src/auth/auth.service.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/auth.service.ts) — Added `registerOrganizer()` creating `User`, `UserRole(ORGANIZATION_ADMIN)`, and `audit_logs` (`organizer.self_registered`) inside a single `prisma.$transaction`.
- [backend/src/auth/auth.controller.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/auth.controller.ts) — Added `@Public()` throttled route `POST /api/v1/auth/register/organizer` (`5 req / 60s`).
- [backend/src/organizations/organizations.controller.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/organizations/organizations.controller.ts) — Updated `@Roles` on `POST /organizations` from `[SUPER_ADMIN]` to `[SUPER_ADMIN, ORGANIZATION_ADMIN]`.
- [backend/src/organizations/organizations.service.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/organizations/organizations.service.ts) — Updated `create()` to run inside `prisma.$transaction`:
  - `SUPER_ADMIN`: creates organization and logs `organization.created`.
  - `ORGANIZATION_ADMIN`: creates organization (`createdBy: user.id`), creates active `organization_members` row (`role: ORGANIZATION_ADMIN`, `userId: user.id`), logs `organization.membership_assigned` and `organization.created`, and returns the organization with updated `counts.members`.
- [backend/src/auth/registration.spec.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/auth/registration.spec.ts) — Added unit tests for Organizer self-registration, `@Public()` metadata, and role-escalation rejection (`400`).
- [backend/src/organizations/organizations.spec.ts](file:///c:/Users/islam/Music/cricket%20website/backend/src/organizations/organizations.spec.ts) — Added unit tests for `ORGANIZATION_ADMIN` transactional org creation + membership + audit logs, `SUPER_ADMIN` audit log without auto-membership, and `PLAYER` denial on all 5 org endpoints.

---

## 2. Organizer Self-Registration Endpoint

- **Route:** `POST /api/v1/auth/register/organizer` (`@Public()`, rate-limited `5 req / 60s`)
- **Fields:** `fullName` (required, 2–160), `email` (required, normalized lowercase), `password` (required, 8–128 with upper/lower/number/special), `phone` (optional, max 30).
- **Behavior:**
  - Rejects duplicate email (`409 Conflict`), weak passwords (`400`), and disallowed extra fields such as `role` (`400` via global `ValidationPipe` with `forbidNonWhitelisted: true`).
  - Assigns only `ORGANIZATION_ADMIN` in `user_roles`; does **not** grant access to any existing organization and does **not** require Super Admin approval.
  - Returns safe profile (`roles: ["ORGANIZATION_ADMIN"]`, `organizations: []`, `playerId: null`, `requiresOrganizationOnboarding: true`, `emailVerificationRequired: false`, `emailVerified: false`).

---

## 3. Organization Creation Endpoint Behavior

- **Route:** `POST /api/v1/organizations`
- **Allowed roles:** `SUPER_ADMIN`, `ORGANIZATION_ADMIN` (`TEAM_MANAGER` and `PLAYER` receive `403 Forbidden`).
- **DTO fields (existing `CreateOrganizationDto`):** `name`, `slug`, optional `description`, `logoUrl`, `contactEmail`, `contactPhone`. *(No new columns invented; `organizations` table has no `address` column.)*
- **Ownership & Tenant Isolation:**
  - When called by `ORGANIZATION_ADMIN`, the created organization is strictly owned by `user.id` (server-side; cannot create on behalf of another user or assign other members).
  - Duplicate `slug` returns `409 Conflict`.
  - `PATCH /organizations/:id/status` remains strictly `SUPER_ADMIN`-only (`403` for `ORGANIZATION_ADMIN`).
  - Existing `GET /organizations`, `GET /organizations/:id`, and `PATCH /organizations/:id` remain tenant-scoped via `TenantScopeService`.

---

## 4. Audit Logging & Preserved Super Admin APIs

- **Audit events written atomically in transaction:**
  - `organizer.self_registered` (`entityType: 'user'`, `organizationId: null`)
  - `organization.membership_assigned` (`entityType: 'organization_member'`, `source: 'organizer_onboarding'`)
  - `organization.created` (`entityType: 'organization'`)
- **Existing Super Admin APIs preserved unchanged:** `POST /api/v1/admin/organizers`, `POST /api/v1/admin/organizers/:userId/organizations`, and `DELETE /api/v1/admin/organizers/:userId/organizations/:organizationId` remain intact.

---

## 5. Build, Prisma & Test Results

| Check | Result |
|---|---|
| `npx.cmd prisma validate` | **PASS** |
| `npx.cmd prisma migrate status` | **PASS** (`2 migrations found — Database schema is up to date!`) |
| `npm.cmd run build` | **PASS** (`0` errors) |
| `npm.cmd test` | **PASS** — **`5/5` test files, `56/56` tests** (`app.controller.spec.ts`: 1, `auth.spec.ts`: 18, `organizations.spec.ts`: 21, `registration.spec.ts`: 9, `organizers.spec.ts`: 7) |

### Live 14-Point Verification Against PostgreSQL (`http://localhost:3000/api/v1`)
1. Organizer self-registration (`POST /auth/register/organizer`) → **`201`** (`roles: ["ORGANIZATION_ADMIN"]`, `orgs: 0`, `requiresOrganizationOnboarding: true`).
2. Duplicate email (uppercase variant) → **`409`**.
3. Weak password → **`400`**.
4. Role escalation (`role: "SUPER_ADMIN"`) → **`400`**.
5. Organizer login → **`200`** (`preOrgCount: 0`).
6. Organizer creates own organization (`POST /organizations`) → **`201`** (`members: 1`).
7. Refresh confirms active membership → **`200`** (`orgCount: 1`, `role: "ORGANIZATION_ADMIN"`).
8. Organizer accesses own organization (`GET /organizations/:newOrgId`) → **`200`**.
9. Organizer blocked from existing org (`GET /organizations/:org1`) → **`403`**.
10. Team Manager `POST /organizations` → **`403`**.
11. Player `POST /organizations` → **`403`**.
12. Existing `SUPER_ADMIN` (`200`, `count=3` including temp org) and `lahore.admin@cricket.test` (`200`, `count=1`) regression → **PASS**.
13. Organizer logout (`200`) + post-logout refresh (`401`) → **PASS**.
14. Audit logs verified (`organizer.self_registered`, `organization.membership_assigned`, `organization.created`) and temporary test records deleted → **`users=4, orgs=2, players=66`**.

---

## 6. Next Step

Phase 2.7C2A is complete and verified. **Stopped before Phase 2.7C2B (Frontend `/register` page and Organizer onboarding screen).** Ready to begin Phase 2.7C2B on your approval.
