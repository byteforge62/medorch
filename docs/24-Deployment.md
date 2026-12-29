# 24 — Deployment

## What is committed

- A standard Next.js 16 application (`next build` / `next start`).
- PostgreSQL 17 as the only stateful dependency.
- GitHub Actions CI for validation, tests and build.
- `docker-compose.yml` for local PostgreSQL only.

## What is not committed

- No `Dockerfile`.
- No `vercel.json`, `netlify.toml`, `fly.toml`, Render manifest or Kubernetes
  manifests.
- No infrastructure-as-code or migration runner for production.
- No hosting-specific environment configuration.

Deployment is therefore **not configured in this repository** and has not been
verified. The steps below are the minimum a standard Node host would need; they
are not a claim that a deployment exists.

## Deploy gate

`.github/workflows/deploy.yml` is the only deployment entry point. It is
triggered by the CI workflow completing, never by the push itself, and its job
runs only when `github.event.workflow_run.conclusion` is `success` for a `push`
to `main` or `master` (the default branch is `master` here). A failed, cancelled
or skipped CI run produces no deploy job at all.

It checks out `github.event.workflow_run.head_sha`, so the deployed commit is
exactly the one CI verified rather than the current tip of `main`. The job runs
in the `production` GitHub environment, so it can use that environment's
secrets and required reviewers.

The deploy steps are `scripts/deploy.sh`, committed so they are reviewed like
any other change instead of living as an opaque command in repository
settings. The script runs `prisma migrate deploy`, builds, copies `.next`,
`public`, `prisma` and the lockfile to the host over rsync, installs
production dependencies there and restarts the `DEPLOY_SERVICE` unit (default
`medorch`). It reads `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH`,
`DEPLOY_SERVICE` and `DEPLOY_SSH_KEY` plus `DATABASE_URL` from the
`production` environment.

The target itself is still unset: while `DEPLOY_HOST`, `DEPLOY_USER` or
`DEPLOY_PATH` is empty the script records "No deploy target configured" and
stops without deploying. Choosing a host, creating the ssh user and
directory, and setting those values remains an open task.

## Build requirements

- Node.js 22.
- `npm ci`.
- `npx prisma generate` before building (the client is committed under
  `src/generated/prisma`, but regenerating is the safe step).
- `npm run build`.
- A reachable PostgreSQL database for runtime, not necessarily for build.
- Environment variables from [chapter 22](./22-Environment-Configuration.md).

The production build was verified locally without a database connection; the
application connects at request time.

## Minimum deployment sequence

```bash
npm ci
npx prisma generate
npx prisma migrate deploy
npm run build
npm start
```

`next start` listens on port 3000 by default. A reverse proxy should terminate
TLS and forward to it.

## Required production configuration

| Item | Requirement |
| --- | --- |
| Database | Managed PostgreSQL 17 (or compatible), reachable from the app |
| `DATABASE_URL` | Production connection string with a least-privilege role |
| `AUTH_SECRET` | Strong, unique, stored as a secret |
| `NEXTAUTH_URL` | Exact public HTTPS origin |
| `APP_URL` | Exact public HTTPS origin; verification and reset links are refused if it is loopback in production |
| `SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_FROM` | Required for verification and reset mail; with Gmail the app password is 16 characters and `EMAIL_FROM` must be that mailbox |
| `SMTP_HOST`, `SMTP_PORT` | Optional, default `smtp.gmail.com:465`; port 587 uses STARTTLS |
| `AUTH_GOOGLE_*` | Optional Google OAuth credentials |
| `btree_gist` | Must be creatable/applied for the schedule constraints |

The overlap migration must run in production; without it the engine loses its
race-safe database guarantee.

## Operational considerations

- **Sessions** are JWT; no shared session store is required. All instances must
  share the same `AUTH_SECRET`.
- **Migrations** should be applied once per release before starting new
  instances. `migrate deploy` does not prompt.
- **Time zone** — set `TZ` deliberately. Server-side `Intl` formatting uses the
  process time zone, while schedule instants are absolute.
- **Email** — Gmail SMTP is suitable for a demo, not for production volume. Use
  a transactional provider and update `src/server/email/*` accordingly.
- **Rate limiting** is database-backed and therefore shared across instances.
- **Audit** grows without retention policy; plan for archival.
- **Backups** are the host's responsibility.
- **Security headers** (CSP, HSTS) should be set at the proxy or in
  `next.config.ts`; they are not currently configured.

## Synthetic demo data

`prisma/seed.production.ts` populates a deployed database with the fictional
dataset from `prisma/demo-data.ts` (4 departments, 7 theatres, 10 equipment
records, 5 doctor profiles, 10 patients, 12 demo accounts (10 active and 2
pending; pending accounts cannot sign in), 10 scheduled operations across every
status, 4 alerts, 3 audit entries). The development entry `prisma/seed.ts` is
unchanged and still refuses `NODE_ENV=production`.

It never deletes or truncates, and it is safe to re-run:

- every row is upserted on a deterministic id or a unique demo value;
- an account whose email already exists is skipped untouched, including its
  password, role and status;
- no administrator is created — schedule attribution uses the existing ACTIVE
  admin, and demo logins take `DEMO_SEED_PASSWORD` instead of a committed
  credential;
- seeded patient accounts are created email-verified in production, while
  seeded non-admin accounts use `DEMO_SEED_PASSWORD`;
- the schedule batch runs in one transaction that rolls back entirely if a demo
  booking would collide with real data for the same theatre, surgeon or patient.

The command is deliberately separate from deployment:

```bash
SEED_CONFIRM_PRODUCTION=1 DEMO_SEED_PASSWORD='<12+ characters>' \
  npm run db:seed:production
```

Run it with the production `DATABASE_URL` (for example `vercel env pull` first).
It refuses a test database, refuses a loopback host and refuses an unset
confirmation flag. Add `SEED_EXPECTED_HOST=<database host>` to make it reject
any other target host.

### Refresh demo dates on deploy

Demo schedules are anchored to the day they were seeded, so an old seed leaves
only past cases. The refresh mode keeps every existing account, auth/access
record and live row untouched, and fully replaces the demo-owned operational
data for the current day. Old demo schedules and everything attached to them
(confirmations, notes, staff and equipment assignments, alerts and schedule
audit entries) are deleted, then the fresh demo schedules, notes, alerts and
audits are written with the same stable IDs. Equipment maintenance dates and
room and equipment status are updated in place. This prevents stale demo rows
from accumulating in the database. Non-demo rows are never overwritten or
deleted, and a demo booking that conflicts with a live booking is skipped.

Run it by hand with:

```bash
SEED_CONFIRM_PRODUCTION=true DEMO_SEED_PASSWORD='<12+ characters>' \
  npm run db:seed:refresh
```

It runs automatically in two places:

- **Vercel production builds** — `npm run build` triggers the `postbuild`
  scripts when `VERCEL_ENV=production`: first `scripts/apply-production-migrations.ts`
  runs `prisma migrate deploy`, then `scripts/refresh-demo-data.ts` refreshes
  the demo dates. Preview builds, local builds and CI skip both. Set
  `DATABASE_URL` (and `DIRECT_URL` for migrations when the pooled endpoint
  cannot take advisory locks), `DEMO_SEED_PASSWORD` and optionally
  `SEED_EXPECTED_HOST` in the Vercel production environment. If a migration
  fails, the production build fails and the previous deployment stays live. If
  `DEMO_SEED_PASSWORD` is missing or shorter than 12 characters, the postbuild
  refresh prints a warning and skips without failing the production build.
- **CI-gated deploys** — `scripts/deploy.sh` runs the refresh after
  `prisma migrate deploy` and only runs after the CI workflow succeeds. It needs
  the `DEMO_SEED_PASSWORD` secret in the `production` environment; without it
  the refresh is skipped.

Set `SEED_REFRESH_DYNAMIC=1` to force the refresh during any `npm run build`.
Local `npm run dev` re-seeds also replace demo-owned schedule data, so demo
state does not pile up between runs.

## Admin bootstrap

`scripts/bootstrap-admin.ts` promotes an existing account to `ADMIN` with
`ACTIVE` status and an `approvedAt` timestamp. Run it with:

```bash
npx tsx scripts/bootstrap-admin.ts
```

Requirements:

| Variable | Requirement |
| --- | --- |
| `DATABASE_URL` | Target database connection string |
| `ADMIN_EMAIL` | Email of an existing account (it never creates a user) |
| `SEED_EXPECTED_HOST` | Must equal the `DATABASE_URL` host; a host containing `localhost` is rejected |
| `SEED_CONFIRM_PRODUCTION` | Exact value `true` |

If no account matches `ADMIN_EMAIL`, the script fails and asks for registration
first.

## Health and readiness

The application has no `/health` endpoint. A load balancer can use the public
landing page (`/`) or the login page for a liveness probe. A database-aware
readiness probe would require adding an endpoint; none exists.

## Rollback

- Application: deploy the previous build.
- Database: migrations are forward-only; a rollback requires a reverse
  migration or a restore. The overlap constraints and later token tables should
  not be dropped in a running system without understanding the effect on
  scheduling and auth.

## What must be verified before calling a deployment live

1. `prisma migrate deploy` completed and `btree_gist` constraints exist.
2. Sign-in, sign-out and session invalidation work over HTTPS.
3. Registration, verification and approval work (or registration is disabled).
4. Schedule creation rejects a real overlap and accepts an adjacent booking.
5. OT staff are scoped and redacted; patients see only their own data.
6. Email links point at the public origin.
7. Backups and monitoring exist.

This repository has not performed those checks against a deployed environment.

## Related chapters

- [Environment configuration](./22-Environment-Configuration.md)
- [Security](./19-Security.md)
- [Known limitations](./26-Known-Limitations.md)
