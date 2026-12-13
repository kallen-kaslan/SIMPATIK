# Repository Candidate Policy

Current repository remains private and unchanged in Git history. No remote or push is created by this work.

Candidate source must be generated outside this checkout from an explicit allowlist. Include:

- `package.json`, `package-lock.json`, `.gitignore`, `.env.example`
- Next/TypeScript/PostCSS config
- `src/`, `scripts/`, `prisma/schema.prisma`, `prisma/migrations/`
- synthetic `public/contoh/` fixtures and required licensed `public/vendor/` assets
- `deployment/`, `qa/` synthetic harness, safe deployment docs, tests

Exclude:

- `.git/` and all Git history
- `.env*` except placeholder template
- `node_modules/`, `.next/`, logs, caches, QA runtime data and screenshots
- `travo.xlsx`, `SIMPATIK.txt`, customer/company data, backups, credentials, private keys
- environment-specific hostnames, connection strings, service secrets and Caddy private keys

Before any repository creation or publication, owner reviews dependency licenses, vendor asset licenses, source ownership, operational-data classification, and secret/history scan. This candidate is private by default. No public release is authorized.
