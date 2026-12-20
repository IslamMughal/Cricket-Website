# CreaseHub — Comprehensive Project Audit Report

**Audit Date:** 2026-12-19
**Audit Type:** Read-only (no existing source code modified, no bugs fixed, no database modified/reset, no packages installed/upgraded)
**Repository:** `c:\Users\islam\Music\cricket website` (`main` branch, commit `229d1de`)

---

## Executive Summary

| Area                                                                                 | Status                | Summary                                                                                                                                                                                                    |
| ------------------------------------------------------------------------------------ | --------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Project Scaffolding & Database Schema (61 tables)                                    | **WORKING**           | Valid Prisma 6.19.3 schema (61 models) matching `0001_initial/migration.sql` (61 tables, 74 `CHECK` constraints) and live PostgreSQL database.                                                             |
| Backend Authentication & Session Lifecycle                                           | **WORKING**           | JWT access + rotating `httpOnly` refresh cookie + reuse detection + global `AuthGuard`, `RolesGuard`, `ThrottlerGuard`, and `OriginGuard`. Verified via unit tests and live login/me checks.               |
| Backend Organization Management API (Phase 3.1)                                      | **WORKING**           | All 5 `/api/v1/organizations` endpoints registered, RBAC-protected, tenant-scoped, DTO-validated, unit-tested (19 tests), and live-verified against PostgreSQL.                                            |
| Backend Domain APIs (Tournaments, Teams, Players, Venues, Matches, Scoring, Reports) | **NOT IMPLEMENTED**   | Only `AppModule`, `PrismaModule`, `AuthModule`, and `OrganizationsModule` exist.                                                                                                                           |
| Frontend UI & Visual Shell (Landing + 9 Dashboard Routes)                            | **PARTIALLY WORKING** | All pages render cleanly and pass `tsc --noEmit`, with working client-side filtering on 3 pages. Entirely powered by static mock data; action buttons and search/notification controls are non-functional. |
| Frontend–Backend Integration                                                         | **NOT IMPLEMENTED**   | `apiRequest()` in `frontend/src/lib/api.ts` is never called anywhere. No login page, no auth context, no real RBAC, and path/cookie mismatches exist in `api.ts` and `next.config.ts`.                     |

---

## 1. Project Architecture and Current Development Status

### Stack

- **Backend (`backend/`):** NestJS `^12.0.1`, ESM (`"type": "module"`), Express (`@nestjs/platform-express`), Prisma ORM `^6.19.0` (`6.19.3` installed), PostgreSQL, JWT (`@nestjs/jwt`), `bcryptjs`, `class-validator`, `class-transformer`, `cookie-parser`, `@nestjs/throttler`, Vitest `^4.1.2` (`4.1.12` installed), `oxlint`.
- **Frontend (`frontend/`):** Next.js `15.5.31` (App Router), React `19`, TypeScript `5.8`, Tailwind CSS `4.1`, `lucide-react`.
- **Reference Docs (`docs/`):** ERD PDF/SVG, database design DOCX, standalone SQL/Prisma copies, original `.zip` archives, and `SEED_README.md`.

### Registered Backend Modules (`backend/src/app.module.ts`)

1. `ConfigModule` (global, cached, `.env`)
2. `ThrottlerModule` (global `60` req / `60s` default)
3. `ObserveModule` (`@nestjs/observe` — installed with placeholder keys; telemetry inactive)
4. `PrismaModule` (global `PrismaService`)
5. `AuthModule` (`AuthController`, `AuthService`, `TenantScopeService`, `OriginGuard`)
6. `OrganizationsModule` (`OrganizationsController`, `OrganizationsService`)

### Global Backend Pipeline (`backend/src/main.ts` & `app.module.ts`)

- Global prefix: `api/v1` (configurable via `API_PREFIX`)
- `cookieParser()`
- CORS: `CORS_ORIGIN` (default `http://localhost:3001`), `credentials: true`
- Global `ValidationPipe`: `whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`, `enableImplicitConversion: true`
- Global `BigIntSerializerInterceptor`
- Global `AllExceptionsFilter`
- Global guards: `ThrottlerGuard`, `AuthGuard`, `RolesGuard`

### Build, Lint, and Test Evidence

| Check                     | Command                   | Result                                                                                                                                                    |
| ------------------------- | ------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend build             | `npm.cmd run build`       | **PASS** (exit code `0`)                                                                                                                                  |
| Backend unit tests        | `npm.cmd test`            | **PASS** — `3/3` test files, `35/35` tests (`app.controller.spec.ts`: 1, `auth.spec.ts`: 15, `organizations.spec.ts`: 19)                                 |
| Backend lint              | `npm.cmd run lint`        | **PASS with warnings** — `0` errors, `18` warnings (all `typescript(unbound-method)` on `OrganizationsController.prototype.*` in `organizations.spec.ts`) |
| Prisma schema validation  | `npx.cmd prisma validate` | **PASS** (deprecation warning for `package.json#prisma` in Prisma 7, expected in Prisma 6.19.3)                                                           |
| Frontend type-check       | `npx.cmd tsc --noEmit`    | **PASS** (exit code `0`, no output)                                                                                                                       |
| Backend e2e test          | `npm.cmd run test:e2e`    | **NOT VERIFIED** (did not run against live runtime; see note in §8 about `setGlobalPrefix('api/v1')` mismatch)                                            |
| Frontend production build | `npm.cmd run build`       | **NOT VERIFIED** (avoided running while `next dev` is actively serving `.next/` on port 3001)                                                             |

---

## 2. Working Frontend Pages

Live browser verification was performed on `http://localhost:3001/`. Other routes were audited statically via source inspection and `tsc --noEmit`.

| Route                      | File                                                | Status                | Evidence & Notes                                                                                                                                                                                                                                                                                                                                                                          |
| -------------------------- | --------------------------------------------------- | --------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                        | `frontend/src/app/page.tsx`                         | **WORKING**           | Live browser verified. Title `CreaseHub — Cricket Tournament Management Platform`. All sections render: Navbar, Hero + live match preview, StatsBar, TournamentHighlights (4 mock leagues), FeaturesSection (6 cards), WorkflowBanner, Footer. Minor console issues: `404` on `/favicon.ico`; hydration warning on `<body>` from browser extension attribute `cz-shortcut-listen="true"`. |
| `/dashboard`               | `frontend/src/app/dashboard/page.tsx`               | **PARTIALLY WORKING** | Renders KPI cards, live matches, tournament progress bars, upcoming fixtures, and links to sub-pages. Uses `RoleContext` preview switcher and mock `@/data/dashboard` data only.                                                                                                                                                                                                          |
| `/dashboard/organizations` | `frontend/src/app/dashboard/organizations/page.tsx` | **PARTIALLY WORKING** | Renders stats and organizations table from mock `ORGANIZATIONS`. Shows non-blocking `RoleGuardBanner` for non-`SUPER_ADMIN`. `Add Organization` button has no handler. Not connected to `/api/v1/organizations`.                                                                                                                                                                          |
| `/dashboard/tournaments`   | `frontend/src/app/dashboard/tournaments/page.tsx`   | **PARTIALLY WORKING** | Status filter pills (`ALL`, `LIVE`, `UPCOMING`, `REGISTRATION`, `COMPLETED`) work client-side on mock `TOURNAMENTS`. `Create Tournament` button has no handler.                                                                                                                                                                                                                           |
| `/dashboard/teams`         | `frontend/src/app/dashboard/teams/page.tsx`         | **PARTIALLY WORKING** | Renders mock `TEAMS` cards. `Register Team` button has no handler.                                                                                                                                                                                                                                                                                                                        |
| `/dashboard/players`       | `frontend/src/app/dashboard/players/page.tsx`       | **PARTIALLY WORKING** | Client-side search input and role filter buttons (`ALL`, `Batsman`, `Bowler`, `All-Rounder`, `Wicket-Keeper`) work on mock `PLAYERS`. `Add Player` button has no handler.                                                                                                                                                                                                                 |
| `/dashboard/match-center`  | `frontend/src/app/dashboard/match-center/page.tsx`  | **PARTIALLY WORKING** | Client-side status tabs (`ALL`, `LIVE`, `UPCOMING`, `COMPLETED`) work on mock `MATCHES`. No live scoring controls or real-time updates.                                                                                                                                                                                                                                                   |
| `/dashboard/venues`        | `frontend/src/app/dashboard/venues/page.tsx`        | **PARTIALLY WORKING** | Renders mock `VENUES` cards with non-blocking `RoleGuardBanner` for `TEAM_MANAGER`. `Add Venue` button has no handler.                                                                                                                                                                                                                                                                    |
| `/dashboard/reports`       | `frontend/src/app/dashboard/reports/page.tsx`       | **PARTIALLY WORKING** | Renders mock `POINTS_TABLE`, `TOP_RUN_SCORERS`, and `TOP_WICKET_TAKERS`. `Export Summary` button has no handler.                                                                                                                                                                                                                                                                          |
| `/dashboard/settings`      | `frontend/src/app/dashboard/settings/page.tsx`      | **PARTIALLY WORKING** | Displays active preview role summary, `API_BASE_URL`, `"Not Connected"` auth badge, `"Sample Data"` badge, and static `PERMISSION_MATRIX`. No editable settings or forms.                                                                                                                                                                                                                 |
| `/login` (or auth route)   | —                                                   | **NOT IMPLEMENTED**   | No login, logout, or session page exists anywhere in `frontend/src/app/`.                                                                                                                                                                                                                                                                                                                 |

---

## 3. Backend API Status

Base URL: `http://localhost:3000/api/v1` (live server verified listening on port `3000`).

| Method  | Endpoint                                                                                         | Auth / Roles                                   | Status              | Verification Evidence                                                                                                                                                                                                                   |
| ------- | ------------------------------------------------------------------------------------------------ | ---------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`   | `/api/v1`                                                                                        | `@Public()`                                    | **WORKING**         | Live check returned `200`.                                                                                                                                                                                                              |
| `GET`   | `/api/v1/health`                                                                                 | —                                              | **NOT IMPLEMENTED** | Live check returned `404`.                                                                                                                                                                                                              |
| `POST`  | `/api/v1/auth/login`                                                                             | `@Public()`, throttled `10/min`                | **WORKING**         | Unit-tested + live `200` for `SUPER_ADMIN`, `ORGANIZATION_ADMIN`, and `TEAM_MANAGER`.                                                                                                                                                   |
| `POST`  | `/api/v1/auth/refresh`                                                                           | `@Public()`, `OriginGuard`, throttled `20/min` | **WORKING**         | Unit-tested (rotation + reuse revocation). Live cookie round-trip **NOT VERIFIED** in automated script.                                                                                                                                 |
| `POST`  | `/api/v1/auth/logout`                                                                            | `@Public()`, `OriginGuard`                     | **WORKING**         | Unit-tested (revokes session hash). Live cookie round-trip **NOT VERIFIED** in automated script.                                                                                                                                        |
| `GET`   | `/api/v1/auth/me`                                                                                | Authenticated                                  | **WORKING**         | Live check returned `200` for `TEAM_MANAGER`.                                                                                                                                                                                           |
| `POST`  | `/api/v1/organizations`                                                                          | `SUPER_ADMIN`                                  | **WORKING**         | Unit-tested (create + `409` duplicate). Live checks: invalid DTO + forbidden `status` → `400`, duplicate slug → `409`, `ORGANIZATION_ADMIN` → `403`, `TEAM_MANAGER` → `403`. Live success `201` **NOT VERIFIED** (avoided mutating DB). |
| `GET`   | `/api/v1/organizations`                                                                          | `SUPER_ADMIN`, `ORGANIZATION_ADMIN`            | **WORKING**         | Live checks: unauth → `401`, `SUPER_ADMIN` → `200` (2 orgs), `ORGANIZATION_ADMIN` → `200` (1 own org), `TEAM_MANAGER` → `403`.                                                                                                          |
| `GET`   | `/api/v1/organizations/:id`                                                                      | `SUPER_ADMIN`, `ORGANIZATION_ADMIN`            | **WORKING**         | Live checks: `ORGANIZATION_ADMIN` own org → `200`, other org → `403`.                                                                                                                                                                   |
| `PATCH` | `/api/v1/organizations/:id`                                                                      | `SUPER_ADMIN`, `ORGANIZATION_ADMIN`            | **WORKING**         | Unit-tested (own org allowed, other org `403`, non-existent `404`, `status`/`createdBy` excluded). Live success `200` **NOT VERIFIED** (avoided mutating DB).                                                                           |
| `PATCH` | `/api/v1/organizations/:id/status`                                                               | `SUPER_ADMIN`                                  | **WORKING**         | Unit-tested (`active`/`inactive`/`suspended`). Live check: `ORGANIZATION_ADMIN` → `403`. Live success `200` **NOT VERIFIED** (avoided mutating DB).                                                                                     |
| `*`     | `/tournaments`, `/teams`, `/players`, `/venues`, `/matches`, `/scoring`, `/reports`, `/settings` | —                                              | **NOT IMPLEMENTED** | No backend modules/controllers exist.                                                                                                                                                                                                   |

---

## 4. Authentication and Role Verification

### Backend Auth & RBAC — **WORKING**

- **Password hashing:** `bcryptjs` compare on login (`auth.service.ts`).
- **Access tokens:** Signed JWT (`JWT_ACCESS_SECRET`, minimum 16-char enforcement) carrying `sub`, `email`, `sid`, `roles`. Default TTL `15m`.
- **Session revocation:** Every `AuthGuard` request verifies `authService.isSessionActive(payload.sid)` and reloads active user + roles + permissions + active organization memberships (only where both `organization_members.status === 'active'` and `organizations.status === 'active'`) + managed teams from PostgreSQL.
- **Refresh tokens:** Random 48-byte base64url token stored hashed (`sha256`) in `user_sessions`, delivered via `httpOnly`, `sameSite: 'lax'`, path-scoped (`/${apiPrefix}/auth`) cookie. Token rotation occurs inside `prisma.$transaction`. Reuse of a revoked token revokes **all** active sessions for that user.
- **Seeded accounts verified live (`backend/prisma/seed.cjs`):**
  - `SUPER_ADMIN`: `superadmin@cricket.test` — login `200`, lists all orgs `200`.
  - `ORGANIZATION_ADMIN`: `lahore.admin@cricket.test` — login `200`, own org `200`, other org `403`, `POST /organizations` `403`, `PATCH /:id/status` `403`.
  - `TEAM_MANAGER`: `manager.lions@cricket.test` — login `200`, `/auth/me` `200`, `GET /organizations` `403`, `POST /organizations` `403`.
- **Tenant isolation:** `TenantScopeService` provides `isSuperAdmin`, `getAccessibleOrganizationIds`, `getAdminOrganizationIds`, `getManagedTeamIds`, `assertOrganizationAccess`, `assertTeamAccess`, `assertPlayerAccess`, `assertMatchAccess`, and Prisma `where` builders (`organizationWhere`, `tournamentWhere`, `teamWhere`, `matchWhere`, `playerWhere`).

### Frontend Auth & RBAC — **NOT IMPLEMENTED**

- `RoleContext` (`frontend/src/components/dashboard/RoleContext.tsx`) is a client-side `useState<UserRole>("SUPER_ADMIN")` preview toggle only.
- `RoleGuardBanner` is explicitly non-blocking — every role can still browse all dashboard pages.
- **Email mismatch:** `frontend/src/lib/roles.ts` shows `TEAM_MANAGER` sample email `manager@strikers.test`, while `backend/prisma/seed.cjs` actually seeds `manager.lions@cricket.test`.
- **Nav permission mismatch:** `DASHBOARD_NAV_ITEMS` restricts `Organizations` to `["SUPER_ADMIN"]` only (showing a lock icon for `ORGANIZATION_ADMIN`), whereas the backend allows `ORGANIZATION_ADMIN` to view and update their own organization.

---

## 5. Database and Prisma Status

- **Prisma version:** `6.19.3` (not upgraded to 7).
- **Schema parity:** `61` Prisma models in `backend/prisma/schema.prisma` vs `61` `CREATE TABLE` statements and `74` SQL `CHECK` constraints in `backend/prisma/migrations/0001_initial/migration.sql`.
- **Validation:** `npx.cmd prisma validate` passes.
- **PostgreSQL connectivity:** Verified live through `AuthService` and `OrganizationsService` queries returning the 2 seeded organizations and authenticating all 3 role types.
- **Known Prisma limitation:** 2 `inet` columns are mapped as `Unsupported("inet")`:
  - `backend/prisma/schema.prisma:106` (`ip_address`)
  - `backend/prisma/schema.prisma:1043` (`ip_address`)
    Prisma Client cannot read/write those fields directly; raw SQL will be needed when logging IP addresses in `user_sessions` / `audit_logs`.
- **Deprecation warning:** `package.json#prisma` triggers a Prisma 7 heads-up warning (harmless on 6.19.3).
- **Live schema drift / unapplied migrations:** **NOT VERIFIED** (did not run `prisma migrate status` against live DB beyond confirming seeded queries succeed).

---

## 6. Frontend–Backend Integration

**Status: NOT IMPLEMENTED**

Concrete gaps found:

1. **Zero active API calls:** `apiRequest` in `frontend/src/lib/api.ts` is defined but never imported or called anywhere in `frontend/src/`.
2. **Missing `/api/v1` prefix in `api.ts`:** `API_BASE_URL` defaults to `"http://localhost:3000"` instead of `"http://localhost:3000/api/v1"`.
3. **Missing cookie/token handling in `api.ts`:** `fetch()` does not set `credentials: "include"` (required for the `httpOnly` refresh cookie) and has no `Authorization: Bearer <accessToken>` injection or `401` refresh retry logic.
4. **Broken Next.js rewrite in `next.config.ts`:**
   ```ts
   source: "/api/:path*",
   destination: `${apiUrl}/:path*`,
   ```
   This strips `/api`, so `/api/v1/organizations` proxies to `http://localhost:3000/v1/organizations` (404) instead of `http://localhost:3000/api/v1/organizations`.
5. **No login flow / auth state:** Frontend has no `/login` page, token store, or logout action.

---

## 7. Mock Data and Non-Functional Buttons

### Mock Data Usage

Every single dashboard page imports static arrays from `@/data/dashboard`:

- `dashboard/page.tsx`: `MATCHES`, `ORGANIZATIONS`, `PLAYERS`, `TEAMS`, `TOURNAMENTS`
- `organizations/page.tsx`: `ORGANIZATIONS`
- `tournaments/page.tsx`: `TOURNAMENTS`
- `teams/page.tsx`: `TEAMS`
- `players/page.tsx`: `PLAYERS`
- `match-center/page.tsx`: `MATCHES`
- `venues/page.tsx`: `VENUES`
- `reports/page.tsx`: `POINTS_TABLE`, `TOP_RUN_SCORERS`, `TOP_WICKET_TAKERS`

Landing page uses static arrays from `@/data/landing`.

### Non-Functional Controls / Buttons

| Location                           | Control                    | Issue                                      |
| ---------------------------------- | -------------------------- | ------------------------------------------ |
| `Topbar.tsx`                       | `#dashboard-search` input  | Uncontrolled; no state or filtering wired. |
| `Topbar.tsx`                       | Notifications bell button  | No `onClick` handler or popover.           |
| `dashboard/organizations/page.tsx` | `Add Organization` button  | No `onClick` handler or modal/form.        |
| `dashboard/tournaments/page.tsx`   | `Create Tournament` button | No `onClick` handler or modal/form.        |
| `dashboard/teams/page.tsx`         | `Register Team` button     | No `onClick` handler or modal/form.        |
| `dashboard/players/page.tsx`       | `Add Player` button        | No `onClick` handler or modal/form.        |
| `dashboard/venues/page.tsx`        | `Add Venue` button         | No `onClick` handler or modal/form.        |
| `dashboard/reports/page.tsx`       | `Export Summary` button    | No `onClick` handler.                      |

_Note: Filter/tab buttons on `tournaments`, `players`, and `match-center`, mobile sidebar menu/close buttons, and the `Topbar` role preview `<select>` do have working client-side state handlers._

---

## 8. Bugs and Security Concerns

### Bugs / Mismatches

1. **`next.config.ts` proxy strips `/api` prefix** (High): Breaks proxied requests to NestJS `/api/v1/*`.
2. **`frontend/src/lib/api.ts` missing `/api/v1`, `credentials: 'include'`, and `Authorization` header** (High): Cannot talk to authenticated NestJS endpoints as written.
3. **Frontend `TEAM_MANAGER` sample email mismatch** (Low): `roles.ts` uses `manager@strikers.test` vs seeded `manager.lions@cricket.test`.
4. **Frontend `Organizations` nav visibility mismatch** (Low): Locked for `ORGANIZATION_ADMIN` even though the backend allows `ORGANIZATION_ADMIN` to view/edit their own org.
5. **Missing `favicon.ico`** (Low): Causes `404` console error on every page load.
6. **Hydration warning from browser extension** (Low / external): `cz-shortcut-listen="true"` on `<body>` (not app code).
7. **`backend/test/app.e2e-spec.ts` does not apply `setGlobalPrefix('api/v1')`** (Low): E2E test checks `GET /` instead of `GET /api/v1`.
8. **`oxlint` warnings in `organizations.spec.ts`** (Low): 18 `typescript(unbound-method)` warnings on `OrganizationsController.prototype.*` references.

### Security Concerns

1. **No frontend auth enforcement** (High): Dashboard routes are publicly browsable with a client-side role switcher (expected for preview stage, unsafe for deployment).
2. **`OriginGuard` allows requests without an `Origin` header** (Low–Medium): Intentional for non-browser dev tools, acceptable only alongside `SameSite=lax` cookie protections. Verify browser CSRF posture before production.
3. **`@nestjs/observe` placeholder keys in `app.module.ts`** (Low): Uses `'YOUR_APP_KEY'` / `'YOUR_APP_SECRET'` fallback strings; currently inert (logs a notice and sends no telemetry).
4. **No audit logging written on org mutations** (Medium): `audit_logs` table exists in schema, but `OrganizationsService` does not yet write audit trail entries on `create`, `update`, or `updateStatus`.
5. **No `helmet` / explicit security headers** (Medium): Standard Express hardening headers are not configured in `backend/src/main.ts`.
6. **Public demo credentials in `seed.cjs` / `SEED_README.md`** (Info): Password `ChangeMe123!` is documented as dev-only; ensure never seeded in production.
7. **Input trimming edge case on `UpdateOrganizationDto`** (Low): Passing empty string `""` for optional fields like `description` or `contactPhone` stores `""` rather than `null`.
8. **No soft-delete / confirmation flow for `suspended` or `inactive` orgs** (Info): Changing an organization's status to `inactive`/`suspended` immediately hides it from its `ORGANIZATION_ADMIN` inside `AuthService.loadAuthenticatedUser()` (which filters `organizations.status === 'active'`).

---

## 9. Missing Functionality

- **Backend modules:**
  - Tournaments & tournament settings / stages / groups / venue assignments
  - Teams, team managers, team players, and tournament registrations
  - Players & player profiles/statistics
  - Venues CRUD & availability
  - Matches, fixtures, playing squads, toss, officials
  - Live ball-by-ball scoring engine (transactional updates + revision/audit logs + real-time WebSocket/SSE broadcasts)
  - Automated points table & NRR calculation / leaderboards / export reports
  - Organization members & invitations management (`organization_members`, `organization_invitations`)
  - Health check endpoint (`/api/v1/health`)
  - Swagger / OpenAPI documentation
  - Password reset / user registration / invite acceptance flows
- **Frontend features:**
  - Login / logout / protected route middleware
  - Real API client with access token + refresh rotation
  - CRUD forms/modals for Organizations, Tournaments, Teams, Players, Venues
  - Live scoring interface
  - Export/reporting download functionality
  - Real search & notifications
  - `favicon.ico` / branding icon

---

## 10. Recommended Development Priorities

1. **Fix Frontend–Backend Integration Foundations (Quick Win)**
   - Fix `next.config.ts` rewrite destination (`${apiUrl}/api/:path*` or remove if calling `http://localhost:3000/api/v1` directly).
   - Update `frontend/src/lib/api.ts` to default to `/api/v1`, send `credentials: 'include'`, attach `Authorization: Bearer <token>`, and handle `401` refresh.
   - Add `/login` page + real `AuthContext`, replace preview `RoleContext` with `/auth/me`, and wire `/dashboard/organizations` to the live Phase 3.1 API first.
   - Fix `manager.lions@cricket.test` mismatch, `Organizations` nav role visibility, and add `favicon.ico`.
2. **Backend Phase 3.2 – 3.4 Core Domain APIs**
   - Tournaments module (CRUD, status workflow, stages/groups, settings).
   - Venues module (CRUD, availability).
   - Teams & Players modules (CRUD, squad memberships, tournament registrations, scoped via `TenantScopeService`).
3. **Backend Phase 3.5 – Matches, Scoring & Standings**
   - Match scheduling, playing squads, and transactional ball-by-ball scoring engine.
   - Points table & NRR calculation + leaderboards endpoints.
   - Add audit logging (`audit_logs`) for admin mutations and scoring events.
4. **Hardening & Quality**
   - Add `GET /api/v1/health` and OpenAPI/Swagger docs.
   - Add `helmet` security headers and resolve `oxlint` warnings in `organizations.spec.ts`.
   - Update `backend/test/app.e2e-spec.ts` to test the real `api/v1` prefix and add DB-backed integration tests for auth cookie rotation and organization CRUD.
