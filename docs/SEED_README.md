# Cricket Tournament Platform – Database Seed Data

This package adds repeatable sample data for local development and QA.

## Seeded records

- 1 platform Super Admin and 2 organization administrators
- System roles: `SUPER_ADMIN`, `ORGANIZATION_ADMIN`
- 2 organizations with memberships and organization settings
- 2 T20 tournaments with tournament settings
- 6 teams across the organizations
- 66 player profiles (11 per team) and team-player memberships
- 2 venues
- Tournament stages, groups and venue assignments
- 6 tournament-team entries
- 2 scheduled matches and their playing squads

Matches are intentionally left in `scheduled` status with no innings or score data, so the scoring workflow can be tested independently.

## Demo login credentials

All seeded users share this development-only password:

`ChangeMe123!`

| Account | Email | Role |
|---|---|---|
| Super Admin | `superadmin@cricket.test` | `SUPER_ADMIN` |
| Lahore Organizer | `lahore.admin@cricket.test` | `ORGANIZATION_ADMIN` |
| Events Organizer | `events.admin@cricket.test` | `ORGANIZATION_ADMIN` |

**Security:** These are public demo credentials. Do not use them in production or expose a seeded database publicly. Change the password before any shared testing.

## Installation

Copy `seed.js` into your backend project, usually as `prisma/seed.js`. Ensure the Prisma schema from Step 3 is in `prisma/schema.prisma`.

Install dependencies:

```bash
npm install @prisma/client
npm install -D prisma
npm install bcryptjs
```

Set `DATABASE_URL` in `.env` to your development PostgreSQL database.

Configure Prisma seeding in `package.json`:

```json
{
  "prisma": {
    "seed": "node prisma/seed.js"
  }
}
```

Then run:

```bash
npx prisma validate
npx prisma generate
npx prisma db seed
```

If your database has not yet been created from the SQL schema/migrations, apply the migration first. This seed script inserts data only; it does not create tables.

## Re-running / cleanup

The script uses fixed IDs and unique-key upserts, so it is designed to be safely re-run without duplicating the sample records. It does not delete existing application data.

For a completely clean local database, use a disposable development database and reset it with your migration workflow before running the seed.

## Notes

- Dates and fixture timestamps are stored as UTC instants; organization timezone is set to `Asia/Karachi`.
- Sample player names and match fixtures are fictional.
- Seeded users are linked to their global roles. Organization access is represented separately through `organization_members`.
- `SUPER_ADMIN` is a role label for your authorization layer; enforce its privileges in NestJS guards/policies.
