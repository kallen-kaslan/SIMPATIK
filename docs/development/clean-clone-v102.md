# V1.0.2 Clean Clone Acceptance

## Prerequisites

- Windows Server/Windows development host.
- Node.js 24.
- npm with network access to package registry.
- Disposable PostgreSQL/PostGIS QA target on port 55432.
- No use of PostgreSQL port 5432.

## Quickstart

```bash
git clone <private-repository-url>
cd SIMPATIK
npm run setup:dev
npm run dev
```

`npm run setup:dev` installs from `package-lock.json`, generates Prisma Client, and prepares synthetic fixtures. It does not migrate, reset, seed, or push any database.

On Windows, setup invokes npm through the Node executable rather than `npm.cmd` shell spawning; this avoids the earlier clean-clone exit-1 behavior.

## QA environment

Use process/external configuration only:

```text
QA_SANDBOX=1
QA_DATABASE_PORT=55432
DATABASE_URL=<approved disposable QA PostgreSQL URL>
```

Canonical dev launcher rejects `DATABASE_URL` port 5432 before Next starts. Never copy an operational `.env` into a clean clone.

## Commands

```bash
npm run akun
npm run stop -- 3000
npm run build
npm test
npm run typecheck
```

`npm run akun` opens add/delete menu. Password input is masked. Production password policy remains separate from local CLI convenience policy.

## Fresh verification

Clean staging from sanitized V1.0.2 snapshot:

```text
npm ci --include=dev: pass
npm run setup:dev: pass
npm run db:generate: pass
npm run typecheck: pass
npm run build: pass
```

Measured on this host:

```text
npm ci: approximately 48 seconds
setup after dependencies: under 1 minute
build: under 1 minute
```

Do not generalize these timings to target hardware. Do not claim the 10–25 minute target without measuring it on target hardware. Do not run outage tests alongside mutation workflows.
