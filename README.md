# Cricket Tournament Platform

Backend project scaffolded with **NestJS** and **Prisma ORM** (PostgreSQL).

## Project Structure

- `backend/` – NestJS API server + Prisma ORM
  - `prisma/schema.prisma` – 61 Prisma models mapped to the PostgreSQL schema
  - `prisma/migrations/0001_initial/migration.sql` – initial SQL migration (tables, FKs, indexes, `CHECK` constraints)
  - `prisma/seed.cjs` – idempotent development seed script
  - `src/prisma/prisma.module.ts` & `src/prisma/prisma.service.ts` – global NestJS `PrismaModule`
  - `.env.example` / `.env` – database connection configuration
- `docs/` – original reference documentation, ERDs, standalone schema copies, and zip archives
  - `docs/SEED_README.md` – details on seeded records and demo login credentials
  - `docs/Cricket_Tournament_Platform_Database_Design.docx`
  - `docs/cricket_tournament_platform_complete_erd.pdf` / `.svg`
  - `docs/database/` – standalone SQL schema and Prisma schema copies
  - `docs/archives/` – original `.zip` packages

## Next Steps (Once PostgreSQL Is Ready)

1. Update `DATABASE_URL` in `backend/.env` to point to your PostgreSQL database:
   ```env
   DATABASE_URL="postgresql://postgres:password@localhost:5432/cricket_tournament?schema=public"
   ```
2. Apply the initial migration, generate the Prisma client, and seed the database:
   ```powershell
   cd backend
   npx.cmd prisma migrate deploy
   npx.cmd prisma generate
   npx.cmd prisma db seed
   ```
   *(On PowerShell, use `npm.cmd` / `npx.cmd` if script execution policy blocks `npm.ps1`.)*
3. Start the NestJS server in watch mode:
   ```powershell
   npm.cmd run start:dev
   ```

## Seeded Demo Credentials (Dev Only)

Password for all seeded accounts: `ChangeMe123!`

| Account | Email | Role |
|---|---|---|
| Super Admin | `superadmin@cricket.test` | `SUPER_ADMIN` |
| Lahore Organizer | `lahore.admin@cricket.test` | `ORGANIZATION_ADMIN` |
| Events Organizer | `events.admin@cricket.test` | `ORGANIZATION_ADMIN` |
