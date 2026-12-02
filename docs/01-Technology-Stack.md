# 01 — Technology Stack

All versions below are the ones pinned or installed in this repository at the
time of writing. Check `package.json` and `package-lock.json` before relying on a
version in another environment.

## Runtime and framework

| Layer | Technology | Version | Role |
| --- | --- | --- | --- |
| Runtime | Node.js | 22.x | Runs the Next.js server, scripts and tests. CI pins Node 22. |
| Framework | Next.js | 16.3.6 | App Router pages, layouts, Route Handlers, production build |
| UI runtime | React | 19.2.8 | Server and client components |
| Language | TypeScript | 5.x | Application, tests and scripts (`tsx` for direct execution) |
| React compiler | `babel-plugin-react-compiler` | 1.0.0 | Enabled through `reactCompiler: true` in `next.config.ts` |

Next.js is used as a single application: rendered pages and JSON APIs are part
of the same deployment. There is no separate backend service.

## Data

| Layer | Technology | Version | Role |
| --- | --- | --- | --- |
| ORM | Prisma Client | 7.10.x | Typed database access, transactions |
| Prisma CLI | `prisma` | 7.10.x | Schema validation, migrations, generate, seed |
| Adapter | `@prisma/adapter-pg` | 7.10.x | PostgreSQL driver adapter used by Prisma 7 |
| Driver | `pg` | 8.23.x | Connection pooling |
| Database | PostgreSQL | 17 | Local Docker Compose service; any compatible server in another environment |

The Prisma generator is `prisma-client` (not `prisma-client-js`) and emits into
`src/generated/prisma`. Imports therefore look like
`@/generated/prisma/client` and `@/generated/prisma/enums`, not
`@prisma/client`. Generated files are part of the repository so a clean checkout
can typecheck after `prisma generate`.

## Authentication

| Layer | Technology | Version | Role |
| --- | --- | --- | --- |
| Auth | Auth.js / NextAuth | 5.0.0-beta.32 | Credentials and optional Google providers, JWT sessions |
| Password hashing | `bcryptjs` | 3.0.3 | Hash and verify credentials |
| Email | `nodemailer` | 8.0.11 | SMTP delivery for verification and reset mail |

Auth.js is configured in `src/auth.ts`. Session strategy is JWT. There is no
database session table.

## Validation, styling and UI

| Layer | Technology | Version | Role |
| --- | --- | --- | --- |
| Validation | Zod | 4.6.x | Request body, query, route-id and environment validation |
| CSS | Tailwind CSS | 4.x | Utility styling against CSS custom properties |
| CSS pipeline | `@tailwindcss/postcss` | 4.x | PostCSS integration |
| Icons | `@phosphor-icons/react` | 2.1.10 | Interface iconography |
| Motion | `framer-motion` | 14.x | Tab indicator motion with reduced-motion support |
| Fonts | `next/font` | bundled | Plus Jakarta Sans (display) and Inter (body) |
| Server guard | `server-only` | 0.0.1 | Prevents server modules entering client bundles |

Tailwind v4 is configured in CSS, not JavaScript: `src/app/globals.css` imports
Tailwind with `@import 'tailwindcss' source(none);`, scopes scanning with
`@source '../../src';`, and defines the theme with `@theme inline`. There is no
`tailwind.config.*` file.

## Testing and quality

| Layer | Technology | Version | Role |
| --- | --- | --- | --- |
| Unit/integration runner | Node test runner via `tsx` | Node 22 / tsx 4.23 | `node --test` suites |
| Browser tests | Playwright | 1.65.x | Journeys against a production server and isolated database |
| Lint | ESLint | 9.x | `eslint-config-next` |
| Formatting | Prettier | 3.9.x | With `prettier-plugin-tailwindcss` |
| CI | GitHub Actions | — | `.github/workflows/ci.yml` |

## Infrastructure

| Layer | Technology | Role |
| --- | --- | --- |
| Local database | Docker Compose | `postgres:17` on port 5432 with a named volume |
| Test database | PostgreSQL | Separate database whose name ends in `_test` |
| Deployment | Not committed | See [Deployment](./24-Deployment.md) |

## How the pieces cooperate

1. A browser requests an App Router page. The server component calls
   `requireAuth`, `requireRole` or `requirePermission`, then reads through a
   service or renders a client feature.
2. A client component that needs to mutate calls `apiClient`
   (`src/lib/api/client.ts`), which sends a same-origin `fetch` with JSON and
   parses the shared `{ success, data }` / `{ success, message }` envelope.
3. The Route Handler authorises the session, validates input with Zod, and calls
   a service.
4. The service applies cross-record rules and calls a repository.
5. The repository uses Prisma; PostgreSQL enforces foreign keys, uniqueness and
   the schedule exclusion constraints.
6. Selected writes also insert an `AuditLog` inside the same transaction.

## Configuration files

| File | Purpose |
| --- | --- |
| `next.config.ts` | React compiler enabled |
| `tsconfig.json` | Path alias `@/*` → `src/*`, Next.js TypeScript plugin |
| `postcss.config.mjs` | Tailwind PostCSS plugin |
| `eslint.config.mjs` | Next.js + TypeScript ESLint configuration |
| `prisma.config.ts` | Prisma 7 config; loads the seed command |
| `prisma/schema.prisma` | Data model and generator output |
| `vitest.d.ts` | Ambient declarations for the test setup |
| `playwright.config.ts` | Browser test projects, port and web server |
| `docker-compose.yml` | Local PostgreSQL 17 |

## Deliberate constraints

- No component library or CSS-in-JS runtime; the design system is local
  primitives plus tokens.
- No state-management library; server components plus local React state and the
  API client are sufficient.
- No separate validation library beyond Zod.
- No email SDK beyond Nodemailer; the transport is SMTP.
