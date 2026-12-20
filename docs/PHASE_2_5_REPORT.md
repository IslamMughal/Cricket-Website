# CreaseHub — Phase 2.5 Report: Frontend–Backend Integration Foundations

**Date:** 2026-12-19
**Scope:** Authentication integration, Next.js API proxy fix, typed API client with refresh rotation, login page, logout flow, dashboard route protection, role display alignment, and favicon.
**Not in scope (unchanged):** Prisma version (`6.19.3`), 61-table database schema, seed data, backend security controls (`CORS`, `OriginGuard`, `AuthGuard`, `RolesGuard`), dashboard visual redesign, and future domain APIs.

---

## 1. Files Created and Modified

### Created
- [frontend/src/types/auth.ts](file:///c:/Users/islam/Music/cricket%20website/frontend/src/types/auth.ts) — TypeScript interfaces matching the NestJS `PublicUserProfile`, `AuthTokenResponse`, `OrganizationMembershipSummary`, and `TeamAssignmentSummary` payloads.
- [frontend/src/components/auth/AuthContext.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/components/auth/AuthContext.tsx) — React authentication provider wrapping the app, integrating `/auth/login`, `/auth/refresh`, `/auth/logout`, and `/auth/me`.
- [frontend/src/app/login/page.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/app/login/page.tsx) — Sign-in page with email/password fields, show/hide password toggle, client/server validation messages, and safe post-login redirect (`?next=`).
- [frontend/src/app/icon.svg](file:///c:/Users/islam/Music/cricket%20website/frontend/src/app/icon.svg) — SVG app icon served by Next.js App Router to eliminate `404` icon errors during navigation.

### Modified
- [frontend/next.config.ts](file:///c:/Users/islam/Music/cricket%20website/frontend/next.config.ts) — Fixed rewrite rule from `/api/:path* → ${apiUrl}/:path*` to `/api/v1/:path* → ${backendOrigin}/api/v1/:path*` so the `/api/v1` prefix is preserved.
- [frontend/src/lib/api.ts](file:///c:/Users/islam/Music/cricket%20website/frontend/src/lib/api.ts) — Upgraded fetch wrapper with `/api/v1` base resolution, `credentials: "include"`, in-memory Bearer access token store, error JSON parsing, deduplicated `refreshSession()`, and single-retry `401` refresh logic with loop prevention.
- [frontend/src/app/layout.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/app/layout.tsx) — Wrapped root layout in `<AuthProvider>`.
- [frontend/src/components/dashboard/DashboardShell.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/components/dashboard/DashboardShell.tsx) — Protected all `/dashboard/*` routes; redirects unauthenticated users to `/login?next=<path>` after session check.
- [frontend/src/components/dashboard/RoleContext.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/components/dashboard/RoleContext.tsx) — Removed client-side `SUPER_ADMIN` preview state; `useRole()` now reads the authenticated user's actual backend role via `useAuth()`.
- [frontend/src/lib/roles.ts](file:///c:/Users/islam/Music/cricket%20website/frontend/src/lib/roles.ts) — Updated `TEAM_MANAGER` sample email from `manager@strikers.test` to seeded `manager.lions@cricket.test`; updated `Organizations` nav `allowedRoles` to `["SUPER_ADMIN", "ORGANIZATION_ADMIN"]`.
- [frontend/src/app/dashboard/organizations/page.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/app/dashboard/organizations/page.tsx) — Updated `RoleGuardBanner` `allowedRoles` to `["SUPER_ADMIN", "ORGANIZATION_ADMIN"]`.
- [frontend/src/components/dashboard/Sidebar.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/components/dashboard/Sidebar.tsx) — Displays authenticated user's name, email, initials, role, and organization/team scope; added `Sign out` button.
- [frontend/src/components/dashboard/Topbar.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/components/dashboard/Topbar.tsx) — Replaced role-preview `<select>` dropdown with read-only authenticated role badge; added `Sign out` button.
- [frontend/src/components/dashboard/RoleGuardBanner.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/components/dashboard/RoleGuardBanner.tsx) — Updated banner wording to reflect server-enforced NestJS RBAC.
- [frontend/src/app/dashboard/page.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/app/dashboard/page.tsx) — Displays authenticated user's first name and organization/team scope in the header.
- [frontend/src/app/dashboard/settings/page.tsx](file:///c:/Users/islam/Music/cricket%20website/frontend/src/app/dashboard/settings/page.tsx) — Displays authenticated account details from `/auth/me` and live `Connected` / `Not Connected` auth status badge while clearly marking dashboard data as `Sample Data`.

---

## 2. Authentication Flow

1. **Initial hydration:** On mount, `AuthProvider` calls `POST /api/v1/auth/refresh` with `credentials: "include"`. If the browser holds a valid `HttpOnly` refresh cookie (`creasehub_refresh_token`), the backend rotates the cookie and returns a short-lived JWT `accessToken` + user profile. `AuthProvider` stores `accessToken` in memory only and calls `GET /api/v1/auth/me` to confirm and hydrate the user profile.
2. **Unauthenticated access:** Accessing `/dashboard` (or any sub-route) while unauthenticated renders a brief session-check state and redirects via `router.replace("/login?next=<encodedPath>")`.
3. **Sign in:** Submitting `/login` calls `POST /api/v1/auth/login` with `{ email, password }`. The backend sets the `HttpOnly` refresh cookie and returns the short-lived `accessToken` and `user`. `AuthProvider` stores the token in memory and redirects to the safe `next` path (default `/dashboard`).
4. **Automatic 401 refresh:** On any non-auth request returning `401`, `apiRequest()` calls `refreshSession()` (deduplicated across concurrent calls). If refresh succeeds, it retries the original request **once** with the new Bearer token (`_retried: true`, `skipAuthRefresh: true`). If refresh fails, it invokes the auth-failure handler to clear in-memory state and trigger redirect to `/login`.
5. **Sign out:** Clicking `Sign out` (in `Sidebar` or `Topbar`) calls `POST /api/v1/auth/logout`, revoking the session in PostgreSQL and clearing the `HttpOnly` cookie, then clears in-memory auth state and redirects to `/login`.

---

## 3. API Integration Details

- **Next.js rewrite (`frontend/next.config.ts`):**
  - Source: `/api/v1/:path*`
  - Destination: `${backendOrigin}/api/v1/:path*` (strips trailing `/api/v1` from `NEXT_PUBLIC_API_URL` before appending `/api/v1/:path*` to prevent duplication).
- **API client (`frontend/src/lib/api.ts`):**
  - Base URL: `NEXT_PUBLIC_API_URL` normalized to end with `/api/v1`, or `/api/v1` (relative Next.js proxy) when unset.
  - Note: Because `frontend/.env.local` currently sets `NEXT_PUBLIC_API_URL=http://localhost:3000`, browser calls go directly to `http://localhost:3000/api/v1/*` via CORS (`credentials: "include"`), which works with the backend's configured `CORS_ORIGIN=http://localhost:3001`. Both direct calls and proxied `http://localhost:3001/api/v1/*` calls were verified working.
  - JSON parsing handles `204` / empty bodies cleanly and extracts NestJS validation error arrays (`message: string[]`).

---

## 4. Security Decisions

- **No browser storage of tokens:** Verified via static search across `frontend/src/` that `localStorage`, `sessionStorage`, and `document.cookie` are **not** used in code anywhere (the only match is a comment in `api.ts`).
- **In-memory access token only:** `inMemoryAccessToken` lives inside module scope in `api.ts` and is cleared on logout or refresh failure.
- **HttpOnly refresh cookie:** Refresh tokens remain strictly inside the backend's `HttpOnly`, `SameSite=Lax`, path-scoped cookie (`creasehub_refresh_token`).
- **Open-redirect protection:** `getSafeRedirectPath()` on `/login` only accepts relative paths starting with `/` and not `//`.
- **No infinite refresh loops:** `/auth/login`, `/auth/refresh`, and `/auth/logout` are excluded from auto-refresh, and retried requests set `_retried: true` and `skipAuthRefresh: true`.
- **Concurrent refresh deduplication:** `refreshInFlight` ensures simultaneous `401` responses trigger only one token rotation against the backend (avoiding false-positive reuse detection).
- **Backend guards preserved:** `CORS`, `OriginGuard`, `ThrottlerGuard`, `AuthGuard`, and `RolesGuard` were not modified or weakened.

---

## 5. Build and Test Results

| Verification Step | Command / Method | Result |
|---|---|---|
| Frontend TypeScript check | `npx.cmd tsc --noEmit` | **PASS** (exit code `0`) |
| Backend build | `npm.cmd run build` | **PASS** (exit code `0`) |
| Backend unit tests | `npm.cmd test` | **PASS** — `3/3` test files, `35/35` tests |
| Frontend production build | `npm.cmd run build` | **PASS** — 15/15 static routes built cleanly (including `/login` and `/icon.svg`) |
| Proxy auth flow (`http://localhost:3001/api/v1/*`) | PowerShell `WebRequestSession` | **PASS** — login `200` (`HttpOnly` cookie set), `/auth/me` `200`, `/auth/refresh` `200` (token rotated), `/organizations` `200` (1 org for Lahore Admin), `/auth/logout` `200`, post-logout `/auth/refresh` `401` |
| Live browser auth & RBAC flow | Browser subagent on `http://localhost:3001` | **PASS** — unauthenticated `/dashboard` redirected to `/login?next=%2Fdashboard`; login as `lahore.admin@cricket.test` succeeded (`200`); welcome heading `Welcome back, Lahore`; topbar badge `Organization Admin` (no role dropdown); sidebar shows `Lahore Tournament Admin` / `lahore.admin@cricket.test` and `Organizations` has **no** lock icon; `/dashboard/organizations` shows **no** Access Notice banner; `Sign out` returned `200` and redirected to `/login?next=%2Fdashboard%2Forganizations`; `GET /icon.svg` returned `200` |
| Browser `localStorage`/`sessionStorage` enumeration | Browser `evaluate_script` | **NOT VERIFIED in browser** (denied by `chrome_devtools/evaluate_script` permission policy); statically confirmed zero code references in `frontend/src/` |

---

## 6. Remaining Issues / Next Steps

1. **Dashboard pages still display mock data:** All `/dashboard/*` views (including `/dashboard/organizations`) still render arrays from `@/data/dashboard`. Wiring `/dashboard/organizations` to the live Phase 3.1 API is the natural next step.
2. **Direct vs proxied API URL:** `frontend/.env.local` sets `NEXT_PUBLIC_API_URL=http://localhost:3000`, so the frontend currently makes direct cross-origin requests to port `3000` (working with CORS). Switching to relative `/api/v1` proxy calls is optional if same-origin cookies are preferred in deployment.
3. **Minor console notices:**
   - Expected `401` console log from `POST /api/v1/auth/refresh` when an unauthenticated visitor hits `/dashboard` before redirecting to `/login`.
   - Hydration warning on `<body>` for `cz-shortcut-listen="true"` (injected by a browser extension).
   - Next.js notice suggesting `data-scroll-behavior="smooth"` on `<html>`.
4. **Domain APIs pending:** Tournaments, teams, players, venues, matches, scoring, and reports backend modules have not been started yet.
