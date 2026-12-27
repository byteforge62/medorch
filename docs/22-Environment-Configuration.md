# 22 — Environment Configuration

## Variables the code actually reads

| Variable | Required | Read in | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `prisma.config.ts`, `src/server/db/prisma.ts` | PostgreSQL connection for the application (the pooled endpoint on serverless) |
| `DIRECT_URL` | Optional | `prisma.config.ts` | Non-pooled endpoint used by `prisma migrate`; ignored at runtime |
| `DATABASE_POOL_MAX` | Optional | `src/server/db/pool.ts` | Overrides the pg pool size (default 10 pooled, 1 direct) |
| `AUTH_SECRET` | Yes | Auth.js | Signs session tokens and cookies |
| `APP_URL` | Production | `src/server/email/mail-config.ts` | Public origin for verification and reset links; takes precedence over `NEXTAUTH_URL` |
| `NEXTAUTH_URL` | Yes for links/redirects | Auth.js, `src/server/email/mail-config.ts` | Public origin; Auth.js base and link fallback |
| `AUTH_GOOGLE_ID` | Optional | `src/auth.ts` | Google OAuth client id |
| `AUTH_GOOGLE_SECRET` | Optional | `src/auth.ts` | Google OAuth client secret |
| `SMTP_USER` | For email | `src/server/email/mail-config.ts` | SMTP username (Gmail address in the supported setup) |
| `SMTP_APP_PASSWORD` | For email | `src/server/email/mail-config.ts` | SMTP app password |
| `EMAIL_FROM` | For email | `src/server/email/mail-config.ts` | Sender address; must be the mailbox or a verified alias |
| `SMTP_HOST` | Optional | `src/server/email/mail-config.ts` | SMTP host, defaults to `smtp.gmail.com` |
| `SMTP_PORT` | Optional | `src/server/email/mail-config.ts` | SMTP port, defaults to `465` (587 uses STARTTLS) |
| `TEST_DATABASE_URL` | Tests only | `tests/setup/test-env.ts`, scripts | Isolated test database |
| `AUTH_URL` | Optional/CI | Auth.js | Alternative origin variable used by the CI workflow |
| `E2E_PORT` | E2E only | Playwright/scripts | Port for the test server (CI uses 5301) |
| `NEXT_TELEMETRY_DISABLED` | Optional | Next.js | Disables telemetry (CI sets 1) |
| `SEED_VERIFIED_PATIENTS` | Local seeding | `prisma/demo-seed.ts` | Set to `1` to mark seeded PATIENT accounts email-verified for local sign-in |
| `DEMO_SEED_PASSWORD` | Production seeding | `prisma/seed.production.ts`, `prisma/demo-seed.ts` | Password for newer demo accounts in production seeding; at least 12 characters |
| `SEED_CONFIRM_PRODUCTION` | Production seeding/bootstrap | `prisma/seed.production.ts`, `scripts/bootstrap-admin.ts` | Must be `true` (or `1`/`yes` for seeding) to acknowledge the target |
| `SEED_EXPECTED_HOST` | Optional for seeding; required by bootstrap | `prisma/seed-safety.ts`, `scripts/bootstrap-admin.ts` | Expected database host used to reject a mismatched target; production seeding also refuses loopback hosts |
| `SEED_DRY_RUN` | Optional | `prisma/seed.ts`, `prisma/seed.production.ts`, `scripts/refresh-demo-data.ts` | Requests a dry run whose transaction is rolled back |
| `SEED_REFRESH_DYNAMIC` | Optional | `prisma/seed.production.ts`, `prisma/seed-safety.ts`, `scripts/refresh-demo-data.ts` | Set to `1`/`true` to refresh demo dynamic data. Production Vercel builds run the refresh automatically (`VERCEL_ENV=production`); other builds skip it |
| `ADMIN_EMAIL` | Bootstrap only | `scripts/bootstrap-admin.ts` | Existing account email to promote to ACTIVE ADMIN |

## Required for a normal local start

```dotenv
DATABASE_URL="postgresql://medorch:medorch_dev_password@localhost:5432/medorch"
AUTH_SECRET="<long random string>"
NEXTAUTH_URL="http://localhost:3000"
```

Without `AUTH_SECRET`, sessions are not trustworthy. Without `NEXTAUTH_URL`,
verification and reset links can point at the wrong origin.

## Email

Outbound mail goes through Nodemailer over SMTP. `src/server/email/mail-config.ts`
resolves the settings and `src/server/services/user.service.ts` sends.
`SMTP_USER`, `SMTP_APP_PASSWORD` and `EMAIL_FROM` are all required; without them
the send fails with an error naming the missing variables, and the failure is
logged while the account flow itself still completes.

- `SMTP_HOST` defaults to `smtp.gmail.com` and `SMTP_PORT` to `465` (implicit
  TLS). Port 587 upgrades with STARTTLS. Vercel permits 465 and 587 and blocks
  only port 25.
- With Gmail, `SMTP_APP_PASSWORD` is a 16-character App Password (2-Step
  Verification on) and `EMAIL_FROM` must be the same address as `SMTP_USER`, or
  a verified "Send mail as" alias, or Gmail rejects the message.
- Links are built from `APP_URL`, then `NEXTAUTH_URL`, then `AUTH_URL`, then
  Vercel's production host. In production a loopback origin is refused, so a
  verification link cannot be mailed pointing at localhost.

**`.env.example` in the current tree still lists `RESEND_API_KEY`**, which the
code does not read. Add `SMTP_USER`, `SMTP_APP_PASSWORD` and `EMAIL_FROM` to your
`.env` manually until the template is corrected; this is recorded in
[Known limitations](./26-Known-Limitations.md).

### Reading the server log

Every send writes one `[email]` line, which is how to tell configuration from
delivery problems:

```text
[email] registration verification email accepted by the mail server.
  { flow, recipient: "a***@example.com", linkHost: "app.example.com",
    messageId: "<...>", accepted: 1, rejected: 0 }
```

`accepted: 1` means the SMTP server took responsibility for the message;
`linkHost` is the origin the recipient was sent to (the URL itself is never
logged because it carries the token). A failure instead logs either
`configuration problem` with the missing variable names, or the SMTP `code`,
`responseCode`, `command` and message (`EAUTH`/535 = credentials,
`EENVELOPE`/550 = sender or recipient refused, `ETIMEDOUT`/`ESOCKET` =
connectivity).

## Google OAuth

Set the id and secret to enable the provider. Authorised redirect URI:

```text
http://localhost:3000/api/auth/callback/google
```

Empty values do not prevent the application from starting, but the Google flow
cannot complete.

## Production seeding and admin bootstrap

`npm run db:seed:production` seeds the synthetic dataset into a confirmed
non-loopback database. It requires `SEED_CONFIRM_PRODUCTION=true` and
`DEMO_SEED_PASSWORD` (12+ characters), refuses test and loopback databases, and
uses `SEED_EXPECTED_HOST` when set to reject a different host. It does not
create an administrator; it requires an existing ACTIVE admin for attribution.
See [chapter 24](./24-Deployment.md) for the command.

`npm run db:seed:refresh` (or `db:seed:production -- --refresh`) keeps every
existing account, identity, auth/access record and live row unchanged, and
replaces the demo operational data for the current day. Old demo schedules,
confirmations, notes, alerts and schedule audit rows are deleted, then the
fresh demo rows are written with stable IDs; equipment maintenance dates and
room and equipment status are updated in place.
`npm run build` runs the refresh automatically when `VERCEL_ENV=production`
(a Vercel production deploy), and `scripts/deploy.sh` runs it after CI passes
when `DEMO_SEED_PASSWORD` is set. It needs `DATABASE_URL` and
`DEMO_SEED_PASSWORD` (12+ characters) and honours `SEED_EXPECTED_HOST`.

`scripts/bootstrap-admin.ts` promotes an existing account named by `ADMIN_EMAIL`
to `ADMIN`, `ACTIVE`, with `approvedAt`. Run it with
`npx tsx scripts/bootstrap-admin.ts`. It requires `DATABASE_URL`, `ADMIN_EMAIL`,
`SEED_EXPECTED_HOST` and `SEED_CONFIRM_PRODUCTION=true` (exact string); it never
creates an account, rejects a host mismatch and rejects hosts containing
`localhost`.

## Test variables

```dotenv
TEST_DATABASE_URL=postgresql://medorch:medorch_dev_password@localhost:5432/medorch_test
```

The test loader rejects:

- a non-loopback host;
- a database name that does not end in `_test`;
- a value equal to `DATABASE_URL`.

This prevents a test run from truncating the development database.

## Secrets handling

- `.env` is ignored by git; only `.env.example` is committed.
- Never commit real values or paste them into documentation, issues or chat.
- In a deployment, use the platform's secret store, not an image layer.
- Changing `AUTH_SECRET` invalidates all sessions.
- SMTP and Google credentials should be rotated independently of the database.

## Validation behaviour

`DATABASE_URL` is required by `prisma.config.ts` and read by the Prisma
singleton in `src/server/db/prisma.ts`. Missing or malformed values surface as
a startup or connection error rather than a silent fallback. SMTP settings are
grouped with the account emails in `src/server/services/user.service.ts` and
are checked at send time, so a missing value fails the send, not the boot.

There is no runtime settings UI; changing any variable requires a restart.

## Related chapters

- [Installation and local development](./21-Installation-and-Local-Development.md)
- [Docker and database setup](./23-Docker-and-Database-Setup.md)
- [Security](./19-Security.md)
