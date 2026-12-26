# 23 — Docker and Database Setup

## What Docker is used for

Only PostgreSQL. There is no application Dockerfile and no container image for
Next.js. `docker-compose.yml` defines a single `postgres` service.

```yaml
services:
  postgres:
    image: postgres:17
    container_name: medorch-postgres
    restart: unless-stopped
    environment:
      POSTGRES_DB: medorch
      POSTGRES_USER: medorch
      POSTGRES_PASSWORD: medorch_dev_password
    ports:
      - "5432:5432"
    volumes:
      - medorch_postgres_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U medorch -d medorch"]
      interval: 5s
      timeout: 5s
      retries: 10

volumes:
  medorch_postgres_data:
```

## Start and stop

```bash
docker compose up -d          # start in the background
docker compose ps             # check state and health
docker compose logs postgres  # inspect startup
docker compose stop           # stop, keep the volume
docker compose down           # remove the container, keep the volume
docker compose down -v        # remove the volume too (destroys data)
```

The named volume `medorch_postgres_data` preserves data across
`down`/`up` unless `-v` is used.

## Connection

Default URL, matching the Compose credentials:

```text
postgresql://medorch:medorch_dev_password@localhost:5432/medorch
```

If port 5432 is already in use, change the host port mapping (for example
`"5433:5432"`) and update `DATABASE_URL`.

## Schema and migrations

With the container healthy:

```bash
npx prisma generate
npx prisma migrate dev
npm run db:seed:demo
```

- `migrate dev` applies committed migrations and creates a new migration when the
  schema has changed.
- `migrate deploy` (production) applies committed migrations only.
- Nine migrations are committed; the latest adds `User.sessionVersion`.
- The overlap migration enables the `btree_gist` extension and creates three
  exclusion constraints. The database user must be allowed to create an
  extension; the Compose superuser is.

Never run `prisma migrate reset` against a database whose data you need.

## Seeding

`prisma/seed.ts` reads `prisma/demo-data.ts` and writes:

- 12 demo accounts: 1 active administrator, 4 active doctors, 1 pending doctor,
  3 active OT staff, 1 pending OT-staff account and 2 active patient accounts;
- 4 departments with heads;
- 5 doctor profiles (one pending);
- 10 patients (2 linked to patient accounts);
- 7 theatres (available, maintenance, disabled);
- 10 equipment items (available, maintenance, retired);
- 10 schedules across completed, cancelled, in-progress, delayed and upcoming
  states, with staff, equipment, notes and attributes;
- alerts and audit entries.

Schedules use date offsets relative to the seed run so the demo always has a
today and a next week. `npm run dev` seeds before starting.

Demo passwords are defined in `prisma/demo-data.ts`: the administrator uses its
own password and every other seeded account uses the shared demo password.
Pending accounts cannot sign in until approved. Seeded patient accounts are not
email-verified by default; run `SEED_VERIFIED_PATIENTS=1 npx prisma db seed`
(prefix with `$env:SEED_VERIFIED_PATIENTS="1";` in PowerShell) to verify them for
local patient sign-in. The gitignored root file `LOCAL_DEMO_ACCOUNTS.txt` may
list the local accounts for convenience.

The seed is for demonstration only. Do not enter real patient data.

## Test database

The test suites need a second database in the same server:

```bash
npm run test:db:prepare   # create (if absent) and apply migrations
npm run test:db:reset     # recreate
npm run test:db:seed      # seed QA fixtures
```

`scripts/test-db-setup.mjs` creates `medorch_test` by default, derived from
`TEST_DATABASE_URL`, and refuses unsafe names. The Playwright server uses this
database, never the development one.

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `docker compose ps` shows `unhealthy` | Check logs; the volume may be from an incompatible major version. Back up, then recreate |
| Port 5432 already allocated | Change the host port and `DATABASE_URL` |
| `permission denied to create extension "btree_gist"` | Use a role allowed to create extensions, or create it as an administrator before migrating |
| `database "medorch" does not exist` | The container was started with different `POSTGRES_DB`; recreate or create the database |
| Migrations drift | Run `npx prisma migrate status`; do not edit applied migration files |
| Tests connect to the wrong database | Verify `TEST_DATABASE_URL`; the loader rejects an unsafe value |
| Seed duplicates | The seed is intended to reconcile demo records; if the schema changed, run `migrate dev` first |

## Environment-specific notes

- On Windows, ensure Docker Desktop's Linux engine is running; `docker compose`
  fails with a named-pipe error when it is not.
- The application can use any PostgreSQL 17-compatible server; Compose is a
  convenience, not a requirement.

## Related chapters

- [Installation and local development](./21-Installation-and-Local-Development.md)
- [Database design](./08-Database-Design.md)
- [Deployment](./24-Deployment.md)
