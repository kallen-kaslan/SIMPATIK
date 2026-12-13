# Security

## Local safety

- Never copy actual `.env`, credentials, private keys, operational datasets, or database backups into this source.
- Development launcher rejects PostgreSQL port 5432.
- Use only disposable/approved QA PostgreSQL/PostGIS targets on port 55432 for local validation.
- `NEXT_PUBLIC_*` basemap values are browser-visible; never place secrets or private tokens there.
- Do not run `npm audit fix --force`.

## Production blockers

Before production release, remediate the recorded dependency vulnerabilities or obtain formal risk acceptance. Validate basemap license, attribution, CORS, egress, rate limits, and privacy. Rehearse backup/restore and rollback. Validate Caddy, TLS, Task Scheduler, runtime account, and Windows Server configuration in an approved environment.

## Reporting

Do not include credentials, operational coordinates, internal hosts, database URLs, or private keys in issue reports, screenshots, logs, or repository files.
