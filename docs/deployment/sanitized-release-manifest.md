# Sanitized Release Manifest

Prepared for owner review. This manifest does not stage, untrack, commit, push, or rewrite history.

## Retain

- `src/`
- `prisma/schema.prisma`
- `prisma/migrations/`
- `scripts/`
- `deployment/`
- `qa/` synthetic harnesses and reusable tests
- `tests/`
- `public/contoh/`
- `public/vendor/` with licenses
- `package.json` and `package-lock.json`
- `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, and `next-env.d.ts`
- `mulai-deploy.cmd`
- `.env.example` with placeholders only
- runtime assets under `public/`, limited to `public/contoh/`, `public/vendor/`, required workers, and their licenses
- reusable deployment and QA documentation, including `DEPLOYMENT.md`

## Exclude from distribution

- `travo.xlsx` — operational company data
- `SIMPATIK.txt` — internal PRD
- `.env`, `.env.*`, `prisma/.env` — secrets and local datasource configuration
- database backups and restore archives
- generated build output, caches, logs, screenshots, and local reports
- `.claude/worktrees/*` gitlinks
- any credential-like or operational data in repository history

## Distribution rule

Do not distribute current repository clone until owner approves history/data sanitization separately. Build release package from allowlisted paths only. Keep local operational copies outside package source.
