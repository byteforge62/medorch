# 22 — Environment Configuration

## Variables the code actually reads

| Variable | Required | Read in | Purpose |
| --- | --- | --- | --- |
| `DATABASE_URL` | Yes | `prisma.config.ts`, `src/server/db/prisma.ts`, `src/lib/env.ts` | PostgreSQL connection for the application |
| `AUTH_SECRET` | Yes | Auth.js | Signs session tokens and cookies |
| `NEXTAUTH_URL` | Yes for links/redirects | Auth.js, `src/server/email/*` | Public origin; base for verification and reset links |
| `AUTH_GOOGLE_ID` | Optional | `src/auth.ts` | Google OAuth client id |
| `AUTH_GOOGLE_SECRET` | Optional | `src/auth.ts` | Google OAuth client secret |
| `SMTP_USER` | Optional | `src/server/email/*` | SMTP username (Gmail address in the supported setup) |
| `SMTP_APP_PASSWORD` | Optional | `src/server/email/*` | SMTP app password |
| `EMAIL_FROM` | Optional | `src/server/email/*` | Sender address |
| `TEST_DATABASE_URL` | Tests only | `tests/setup/test-env.ts`, scripts | Isolated test database |
| `AUTH_URL` | Optional/CI | Auth.js | Alternative origin variable used by the CI workflow |
| `E2E_PORT` | E2E only | Playwright/scripts | Port for the test server (CI uses 5301) |
| `NEXT_TELEMETRY_DISABLED` | Optional | Next.js | Disables telemetry (CI sets 1) |

## Required for a normal local start

```dotenv
DATABASE_URL="postgresql://medorch:medorch_dev_password@localhost:5432/medorch"
AUTH_SECRET="<long random string>"
NEXTAUTH_URL="http://localhost:3000"
```

Without `AUTH_SECRET`, sessions are not trustworthy. Without `NEXTAUTH_URL`,
verification and reset links can point at the wrong origin.

## Email

The email implementation uses Nodemailer against `smtp.gmail.com:465` with
`SMTP_USER` and `SMTP_APP_PASSWORD`, and sends from `EMAIL_FROM`. All four of
`SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_FROM` and `NEXTAUTH_URL` must be present
or the sender throws "Email configuration is incomplete."

`README.md` and this chapter describe the SMTP variables. **`.env.example` in the
current tree still lists `RESEND_API_KEY`**, which the code does not read. Add
`SMTP_USER`, `SMTP_APP_PASSWORD` and `EMAIL_FROM` to your `.env` manually until
the template is corrected. This is recorded in
[Known limitations](./26-Known-Limitations.md).

## Google OAuth

Set the id and secret to enable the provider. Authorised redirect URI:

```text
http://localhost:3000/api/auth/callback/google
```

Empty values do not prevent the application from starting, but the Google flow
cannot complete.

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
