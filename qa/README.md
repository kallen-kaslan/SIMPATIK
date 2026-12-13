# QA runners

Keep browser and Node runners separate.

- Mock/browser suites: `npx playwright test --config=qa/playwright.config.mjs`
- Real-DB browser suites: `npx playwright test --config=qa/playwright-db.config.mjs`
- Node DB suites: `node --import tsx --test qa/tests/qa-db-integration.test.mjs qa/tests/qa-parity-full.test.mjs`

Node DB suites use `node:test` and import TypeScript through `tsx`; Playwright must not collect them. Run DB commands only against disposable QA PostgreSQL/PostGIS instance proven by `qa/db-integration-plan.md`; never use port 5432 or operational credentials.
