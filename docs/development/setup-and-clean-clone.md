# Development Setup and Clean Clone

## Local development

From fresh clone:

```powershell
npm run setup:dev
npm run dev
```

`setup:dev` runs `npm ci --include=dev`, `prisma generate`, and synthetic fixture generation. It never runs migration, seed, `db push`, reset, or connects to a database.

If Next development server is already active, setup stops before touching `node_modules`:

```text
SETUP_BLOCKED_DEV_SERVER: jalankan npm run stop, lalu ulangi npm run setup:dev.
```

Run `npm run stop`, confirm no active local development process, then retry. This avoids EPERM failures while native packages such as `lightningcss` are loaded.

## Database-backed development

Database setup stays explicit:

1. Create a new disposable PostgreSQL/PostGIS target on an approved non-5432 port.
2. Put synthetic `DATABASE_URL` in an external environment file.
3. Run guarded migration through `scripts/deployment-runtime.ts`.
4. Run seed only when explicitly requested against that disposable target.

Do not place an existing database URL in `.env` for setup. Do not run direct `prisma migrate deploy`, `db push`, reset, or seed against an existing database.

## Clean clone candidate

Clean candidate must be created outside this working repository with no `.git` directory. Use the release allowlist from `scripts/siapkan-release.ts`; retain source, lockfile, Prisma schema/migrations, deployment scripts, synthetic fixtures, and sanitized docs. Exclude `.env`, `node_modules`, `.next`, logs, QA runtime data, credentials, private keys, operational workbook, internal PRD, and Git history.

Validate candidate in order:

```powershell
npm ci --include=dev
npm run db:generate
npm test
npx tsc --noEmit
```

Then use external synthetic configuration and deployment guard for build/start. Keep candidate data/config/log/backup roots separate.
