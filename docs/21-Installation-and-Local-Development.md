# 21 — Installation and Local Development

## Prerequisites

- Node.js 22.x and npm (CI uses Node 22).
- PostgreSQL 17, via Docker Compose or an existing server.
- Docker Desktop (or another Compose runtime) if you use the bundled database.
- A modern browser for the application; Google Chrome is used by Playwright.

## From zero

```bash
npm ci
```

Create the local environment file:

```bash
cp .env.example .env
```

PowerShell:

```powershell
Copy-Item .env.example .env
```

Fill in at least:

- `DATABASE_URL` — the default in `.env.example` matches `docker-compose.yml`;
- `AUTH_SECRET` — a long random string;
- `NEXTAUTH_URL` — `http://localhost:3000`.

Email is optional for local evaluation. Without SMTP settings, registration
completes but the verification email is not delivered; the API reports that the
message could not be sent. Patient sign-in still requires verification, so use a
seeded account or set up SMTP if you need to complete registration.

Start PostgreSQL and prepare the database:

```bash
docker compose up -d
npx prisma generate
npx prisma migrate dev
npm run db:seed:demo
```

Start the application:

```bash
npm run dev
```

`predev` runs `prisma db seed` before `next dev`, so the deterministic demo data
and demo accounts exist on every local start. Open
<http://localhost:3000>.

### Demo accounts

The seed creates 12 synthetic accounts across all four roles: one active
administrator, four active doctors plus one pending doctor, three active OT
staff plus one pending OT-staff account, and two active patient accounts.
Pending accounts cannot sign in until an administrator approves them.

Credentials are defined in `prisma/demo-data.ts` and are not reproduced in this
book. For local use, the gitignored root file `LOCAL_DEMO_ACCOUNTS.txt` lists
every seeded account with its email, password, role and status; it is excluded
by `.gitignore` and must never be committed or shared.

Most active accounts sign in at `/login` immediately. Seeded patient accounts
are not email-verified by default, so local patient sign-in needs verification
enabled once:

```bash
SEED_VERIFIED_PATIENTS=1 npx prisma db seed
```

PowerShell:

```powershell
$env:SEED_VERIFIED_PATIENTS="1"; npx prisma db seed
```

Normal `npm run dev` seeding without the flag leaves patients unverified. The
running app also serves user guides at `/docs`.

## Useful commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Seed and start the development server |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run format` / `format:check` | Prettier write / check |
| `npm run prisma:validate` | Validate the schema |
| `npm run prisma:generate` | Regenerate the client |
| `npm run db:seed:demo` | Reseed deterministic demo data |
| `npm run test:unit` | Unit tests |
| `npm run test:integration` | Database tests (needs `TEST_DATABASE_URL`) |
| `npm run test:db:prepare` | Create/reuse and migrate the test database |
| `npm run test:e2e` | Playwright |
| `npm run test:ci` | Full local CI equivalent |

## Database workflow

- Schema changes: edit `prisma/schema.prisma`, run
  `npx prisma migrate dev --name <change>`, then `prisma generate`.
- Generated client output is `src/generated/prisma`; do not edit it.
- The application uses the `pg` adapter; `DATABASE_URL` is read by Prisma 7
  configuration and the runtime client.
- Do not run `prisma migrate reset` against a database you care about; it drops
  and recreates the schema.

## Test database

Integration and browser tests require a second database:

```bash
# .env
TEST_DATABASE_URL=postgresql://medorch:medorch_dev_password@localhost:5432/medorch_test
```

Rules enforced by the test loader:

- loopback host;
- database name ends in `_test`;
- value differs from `DATABASE_URL`.

Then:

```bash
npm run test:db:prepare
npm run test:integration
```

## Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Can't reach database server` | PostgreSQL is not running or `DATABASE_URL` is wrong; run `docker compose up -d` and check the port |
| `P1000` authentication failed | Credentials in `DATABASE_URL` do not match the container |
| `Prisma Client not found` | Run `npx prisma generate` |
| `relation "Schedule" does not exist` | Migrations were not applied; run `npx prisma migrate dev` |
| Integration tests refuse to run | `TEST_DATABASE_URL` is missing, non-loopback, not `_test`, or equal to `DATABASE_URL` |
| Login fails for a demo user | The seed may not have run; `npm run db:seed:demo`. Check the account is `ACTIVE`; pending accounts need administrator approval, and seeded patients need `SEED_VERIFIED_PATIENTS=1` |
| Patient cannot sign in after registering | Email must be verified **and** an administrator must approve the account |
| Verification email not received | SMTP variables are missing or the app password is invalid; check the server log |
| Build fails on generated types | Regenerate the Prisma client, then rebuild |
| Port 3000 in use | Stop the other process or run `next dev -p 3001` and update `NEXTAUTH_URL` for the session/redirect origin |

## Environment notes

- `npm run dev` seeds on every start. The seed is idempotent by design but will
  reset demonstration records to the configured state; do not put data you care
  about in a database used by `npm run dev`.
- The app needs both `AUTH_SECRET` and `NEXTAUTH_URL` for a reliable local
  session and for working verification/reset links.
- Docker is only used for PostgreSQL; the application itself runs on the host.

## Related chapters

- [Environment configuration](./22-Environment-Configuration.md)
- [Docker and database setup](./23-Docker-and-Database-Setup.md)
- [Testing](./20-Testing.md)
