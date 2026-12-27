# MedOrch

MedOrch is a role-based operating-theatre and hospital workflow platform. It
brings theatre scheduling, staff and equipment assignment, patient records,
operational alerts and audit history into one Next.js application backed by
PostgreSQL.

## Features

- **Role-aware access** for administrators, doctors, OT staff and patients,
  enforced on the server for every page and API route.
- **Operational dashboards** tailored to each role: theatre readiness, equipment
  state, upcoming and in-progress cases, alerts and personal appointments.
- **Scheduling** with room, surgeon, staff and equipment assignment, conflict
  detection, status transitions and clinical notes.
- **Management modules** for users, departments, doctors, patients, operating
  rooms and equipment.
- **Patient portal** limited to the signed-in patient's own appointments and
  alerts, with read/unread tracking.
- **Audit trail** of security-relevant operations, visible to administrators.
- **Account lifecycle**: credentials sign-in, patient registration, email
  verification and password reset, with branded HTML email templates.
- **Public documentation portal** at `/docs` with searchable role and workflow
  guides.

## Technology

| Layer | Technology |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Route Handlers) |
| Language | TypeScript, React 19 |
| Styling | Tailwind CSS v4 |
| Database | PostgreSQL with Prisma 7 (`@prisma/adapter-pg`) |
| Auth | Auth.js (NextAuth v5) credentials provider |
| Validation | Zod |
| Email | Nodemailer over SMTP |
| Tests | Node test runner (`tsx`), Playwright |
| CI | GitHub Actions |

## Requirements

- Node.js 22 and npm
- PostgreSQL 17, either through the bundled Docker Compose service or an
  existing server

## Getting started

```bash
npm ci
```

Create your local environment file from the example and fill in the values:

```bash
cp .env.example .env
```

On Windows PowerShell:

```powershell
Copy-Item .env.example .env
```

Start PostgreSQL and apply the database setup:

```bash
docker compose up -d
npx prisma generate
npx prisma migrate dev
npm run db:seed:demo     # deterministic synthetic demo data
```

`npm run dev` also runs the seed before starting, so the demo data and demo
accounts always exist in development. Seeded records are synthetic and intended
for local evaluation only.

Open <http://localhost:3000>. The seed creates 12 accounts across all four roles
(10 active, 2 pending): one administrator, five doctor accounts, four OT-staff
accounts and two patient accounts. Credentials are in `prisma/demo-data.ts` and
are not reproduced here. For local convenience, the root file
`LOCAL_DEMO_ACCOUNTS.txt` (gitignored, never commit it) lists the accounts with
their passwords, roles and status. Pending accounts cannot sign in until an
administrator approves them. Seeded patient accounts need verification for local
sign-in:

```bash
SEED_VERIFIED_PATIENTS=1 npx prisma db seed
```

PowerShell:

```powershell
$env:SEED_VERIFIED_PATIENTS="1"; npx prisma db seed
```

The app also serves its user documentation at <http://localhost:3000/docs>.

## Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | PostgreSQL connection string used by Prisma and the app; use the pooled endpoint when deployed |
| `DIRECT_URL` | Optional non-pooled endpoint used only by `prisma migrate` |
| `DATABASE_POOL_MAX` | Optional pg pool size override (default 10 pooled, 1 direct) |
| `TEST_DATABASE_URL` | Isolated database for automated tests; loopback host and a name ending in `_test` |
| `AUTH_SECRET` | Auth.js session/cookie signing secret |
| `APP_URL` | Public origin used to build verification and reset links; required in production, where a loopback value is refused |
| `NEXTAUTH_URL` | Public origin of the application, for example `http://localhost:3000`; Auth.js base and link fallback |
| `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Optional Google OAuth credentials |
| `SMTP_USER`, `SMTP_APP_PASSWORD` | SMTP credentials used by Nodemailer for verification and password-reset mail |
| `EMAIL_FROM` | Sender address on outbound mail; with Gmail it must be `SMTP_USER` or a verified alias |
| `SMTP_HOST`, `SMTP_PORT` | Optional SMTP endpoint, defaulting to `smtp.gmail.com:465` |

Only `.env.example` is committed. Real values belong in `.env` or a deployment
secret store and must never be committed. Seed and bootstrap variables
(`SEED_VERIFIED_PATIENTS`, `DEMO_SEED_PASSWORD`, `SEED_CONFIRM_PRODUCTION`,
`SEED_EXPECTED_HOST`, `SEED_DRY_RUN`, `SEED_REFRESH_DYNAMIC`, `ADMIN_EMAIL`) are documented in
[docs chapter 22](docs/22-Environment-Configuration.md).

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Seed demo data and start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier write / check |
| `npm run prisma:validate` / `prisma:generate` | Validate the schema / regenerate the client |
| `npm run db:seed:demo` | Reseed deterministic demo data |
| `npm run db:seed:production` | Explicit production demo seed (confirmation and host checks required) |
| `npm run db:seed:refresh` | Move demo schedules, alerts, audits and maintenance dates to the current day; accounts and IDs stay unchanged |
| `npx tsx scripts/bootstrap-admin.ts` | Promote an existing account to ACTIVE ADMIN (env checks required) |
| `npm run test` | Unit and integration tests |
| `npm run test:unit` | Unit tests only |
| `npm run test:integration` | Database-backed tests against the isolated test database |
| `npm run test:e2e` | Playwright browser and API journeys |
| `npm run test:runtime` | Role authorization probes against a disposable database and production server |
| `npm run test:coverage` | V8 coverage for the unit-level modules |
| `npm run test:ci` | Validation, lint, unit, integration and build checks |
| `npm run test:db:prepare` / `test:db:reset` / `test:db:seed` | Create and migrate / recreate / reseed the test database |

The browser suite uses the locally installed Google Chrome (`channel: "chrome"`),
so no Playwright browser download is required.

## Testing

Tests never touch the development database:

- `TEST_DATABASE_URL` must be a loopback PostgreSQL database whose name ends in
  `_test`; the test loader refuses anything else and refuses a value equal to
  `DATABASE_URL`.
- Database fixtures delete and recreate only the records they own.
- The browser suite starts a production server pointed at the test database.
- The runtime suite creates and drops a `medorch_runtime_test_*` database.

See [docs/TESTING.md](docs/TESTING.md) for setup, fixtures, coverage and the CI
workflow. The workflow in `.github/workflows/ci.yml` runs schema validation,
lint, type checking, unit tests, database tests, the production build and the
Playwright suite against a PostgreSQL service container.

## Roles

| Role | Scope |
| --- | --- |
| `ADMIN` | Full operational management, users, audit |
| `DOCTOR` | Edit and update the status of any schedule, add clinical notes, read patient records and alerts; cannot create schedules, manage staff/equipment or administer accounts |
| `OT_STAFF` | Assignment-scoped theatre, schedule and equipment information |
| `PATIENT` | Own appointments and alerts only |

Authorization is enforced in route handlers and services, not only in the UI.

## Project structure

```text
src/app/          Pages, layouts and API route handlers (including /docs portal routes)
src/features/     Feature UI and client-side domain logic (docs portal content in src/features/docs/)
src/components/   Shared UI, layout, navigation and visual primitives
src/server/       Services, repositories, validation, auth, database and API infrastructure
src/lib/          Browser API client, shared domain constants and environment helpers
prisma/           Schema, migrations, seed and demo data
tests/            Unit, integration and fixture suites
e2e/              Playwright journeys and authorization checks
scripts/          Test, runtime, deploy, capture and admin-bootstrap scripts
public/docs/      Documentation portal screenshots (placeholders render when absent)
docs/             Architecture, API, data model and testing documentation
```

## Documentation

The complete documentation book starts at [docs/README.md](docs/README.md). It
covers architecture, authentication, permissions, the scheduling engine, the
database, every module, testing, security, deployment and known limitations.

The running app also serves a public documentation portal at `/docs` (15
searchable guides, built from `src/features/docs/`).

Older topic notes:

- [Architecture](docs/architecture.md)
- [API reference](docs/api-reference.md)
- [Data model](docs/data-model.md)
- [Development guide](docs/development.md)
- [Product overview](docs/product-overview.md)
- [Decisions](docs/decisions.md)
- [Testing](docs/TESTING.md)
- [Component catalog](docs/design-system/COMPONENT_CATALOG.md)

## Limitations

- Email delivery requires `SMTP_USER`, `SMTP_APP_PASSWORD` and `EMAIL_FROM`;
  without them, verification and reset messages are not delivered (the account
  flows themselves still complete). The server log names the missing variables
  or the SMTP rejection code; it never logs credentials, tokens or links.
- `.env.example` still lists the obsolete `RESEND_API_KEY`; add the SMTP
  variables manually until the template is corrected.
- Google OAuth is optional and only enabled when its credentials are present.
- Pending seeded accounts cannot sign in until approved, and seeded patient
  accounts need `SEED_VERIFIED_PATIENTS=1` for local sign-in.
- The demo seed is synthetic development data and must not be used for real
  patient information.
