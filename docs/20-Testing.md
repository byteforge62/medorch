# 20 — Testing

## Suites and commands

| Command | What it runs | Needs database |
| --- | --- | --- |
| `npm run lint` | ESLint over the repository | No |
| `npx tsc --noEmit` | TypeScript check | No |
| `npm run prisma:validate` | Schema validation | No |
| `npm run test:unit` | 12 files, 66 tests: permissions, access, validation, workspace, accessibility, status semantics, formatting, navigation, badges | No |
| `npm run test:integration` | 8 database suites: constraints, concurrency, audit atomicity, privacy, approval | Yes |
| `npm run test:schedule-constraints` | The overlap-constraint suite alone | Yes |
| `npm run test:permissions` | Permission map only | No |
| `npm run test:coverage` | V8 coverage over selected unit modules | No |
| `npm run test:e2e` | Playwright journeys and API authorization | Yes (starts a server) |
| `npm run test:runtime` | Disposable database plus production server authorization probes | Yes |
| `npm run test:ci` | validate → lint → unit → integration → build | Yes |
| `npm run build` | Production build and route compilation | No |

## Test architecture

- Node's built-in test runner, executed through `tsx`, with `node:assert/strict`.
- Unit tests import modules directly and mock only where necessary for React
  rendering (`react-dom/server`).
- Integration tests use a separate `TEST_DATABASE_URL` whose name must end in
  `_test`. `tests/setup/test-env.ts` refuses a non-loopback host, a name that does
  not end in `_test`, or a value equal to `DATABASE_URL`.
- Fixtures create and remove only the rows they own.
- Playwright runs against a production server started by
  `scripts/start-test-server.mjs` with the test database and seeded QA accounts.
- The runtime harness creates and drops a disposable `medorch_runtime_test_*`
  database.

## What the unit suites assert

- **Permissions** — positive and negative checks per role, including schedule
  creation, staff/equipment management, note management and patient scope.
- **Schedule access** — the status graph (valid, skipped, terminal), OT read
  scope, clinical-note redaction, detail redaction including patient phone.
- **Validation** — `readJsonBody`, alert query parsing, password minimum.
- **Workspace** — serialization, state derivation, time axis, empty day.
- **Operational status** — overlap helper, half-open ranges, terminal-state
  predicates, stable labels and distinct rail colours, room/equipment/alert
  semantics.
- **Navigation** — role-filtered sidebar destinations, active marker, dashboard
  reachability.
- **Accessibility** — navigation toggle target, unique contextual accessible
  names for repeated controls, loading/error boundaries.
- **Badges** — shared labels and severity classes, priority vocabulary.

## What the integration suites assert

- Room, surgeon and patient overlap rejection against a real PostgreSQL
  database with the exclusion constraints installed.
- Adjacent schedules allowed.
- Cancelled and completed schedules do not block.
- Invalid ranges rejected.
- Concurrent status transitions: exactly one wins, the other sees a conflict.
- Audit rows are written atomically with the mutation.
- Staff, equipment and note repository writes produce audit records.
- Alert repository writes and ownership behaviour.
- Privacy boundary: staff reads are assignment-scoped and field-limited; patient
  portal reads are account-scoped; unlinked patient returns null.
- Concurrent patient approval: only one succeeds.

## Results of the latest verification run

Run in this working tree after the changes in this pass:

| Check | Result |
| --- | --- |
| `npm run lint` | **Pass** — 0 errors, 2 pre-existing warnings (`scripts/capture-page.mjs:94` unused `sessionId`; `src/features/landing/components/clinical/landing-visuals.tsx:53` `<img>`) |
| `npx tsc --noEmit` | **Pass** |
| `npm run test:unit` | **Pass** — 66/66 |
| `npx prisma validate` | **Pass** |
| `npm run build` | **Pass** — see the build receipt in the final report |
| `npm run test:integration` | **Not run** — PostgreSQL/Docker was unavailable in the environment (`docker compose ps` failed to reach the Docker daemon) |
| `npm run test:e2e` | **Not run** — requires a database and a production server |
| `npm run test:runtime` | **Not run** — requires a database |

The integration and browser suites are not reported as passing. They are the
first checks to run in an environment with PostgreSQL:

```bash
docker compose up -d
npm run test:db:prepare
npm run test:integration
npm run test:e2e
```

## CI

`.github/workflows/ci.yml` runs on push and pull request:

1. install with `npm ci`;
2. `prisma generate` and `prisma validate`;
3. lint;
4. `tsc --noEmit`;
5. unit tests;
6. prepare the isolated test database;
7. integration tests;
8. production build;
9. Playwright, against a PostgreSQL 17 service container;
10. upload Playwright report and test results on failure.

The workflow points every step at the test database and never touches the
application database.

## Gaps in coverage

- No component-level interaction tests for forms and dialogs.
- No visual regression snapshots.
- No automated accessibility audit (axe/Lighthouse).
- No load or concurrency test at HTTP level beyond the status compare-and-set.
- No tests for Google OAuth, SMTP delivery, or email content.
- Dashboard aggregation is not unit-tested; it is exercised indirectly by
  formatting helpers and the Playwright dashboard journeys.

## Related chapters

- [Installation and local development](./21-Installation-and-Local-Development.md)
- [Known limitations](./26-Known-Limitations.md)
