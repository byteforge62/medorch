# 03 — Repository Structure

## Top level

```text
medorch/
├── src/                     Application source
├── prisma/                  Schema, migrations, seed and demo data
├── tests/                   Node test suites, fixtures and DB setup helpers
├── e2e/                     Playwright browser journeys
├── scripts/                 Test, runtime, deploy, capture and admin-bootstrap scripts
├── docs/                    This documentation book and older topic notes
├── public/                  Static assets and documentation screenshots (`public/docs/`)
├── .github/workflows/ci.yml CI pipeline
├── docker-compose.yml       Local PostgreSQL 17
├── next.config.ts           Next.js configuration
├── postcss.config.mjs       Tailwind v4 PostCSS integration
├── eslint.config.mjs        Lint configuration
├── playwright.config.ts     Browser test configuration
├── prisma.config.ts         Prisma 7 configuration and seed command
├── tsconfig.json            TypeScript configuration and `@/*` alias
├── package.json             Scripts and dependencies
└── README.md                Setup and project summary
```

## `src/app` — routing

```text
src/app/
├── (workspace)/             Authenticated application shell
│   ├── layout.tsx           requireAuth + SessionProvider + AppShell
│   ├── loading.tsx
│   ├── dashboard/page.tsx   Role dispatch to one of four dashboards
│   ├── schedules/
│   │   ├── page.tsx         Week/day workspace (server-loaded)
│   │   ├── loading.tsx
│   │   ├── error.tsx
│   │   └── [id]/page.tsx    Schedule detail
│   ├── ot-rooms/page.tsx
│   ├── departments/page.tsx
│   ├── doctors/page.tsx
│   ├── doctors/[id]/page.tsx
│   ├── patients/page.tsx
│   ├── patients/[id]/page.tsx
│   ├── patients/appointments/page.tsx
│   ├── patients/appointments/[id]/page.tsx
│   ├── equipment/page.tsx
│   ├── alerts/page.tsx
│   ├── users/page.tsx
│   ├── audit/page.tsx
│   └── admin/page.tsx       Historical path; redirects to /dashboard
├── api/                     Route Handlers (see chapter 07)
├── login/ register/ forgot-password/ reset-password/
├── verify-email/ resend-verification/ unauthorized/
├── docs/                    Public documentation portal
│   ├── page.tsx             Introduction with all guides in one view
│   └── [slug]/page.tsx      Guide page (static params; unknown slug 404)
├── design-system/           Internal design-system catalogue routes
├── preview/[module]/        Static module previews driven by fixtures
├── page.tsx                 Public landing page
├── layout.tsx               Root layout, fonts, metadata
├── globals.css              Tokens, surfaces, utilities
└── error.tsx loading.tsx not-found.tsx global-error.tsx

`global-error.tsx` is the root error boundary for fatal layout errors; the
`docs/` routes are public and do not use the workspace layout.
```

`(workspace)` is a route group: it does not appear in URLs. It exists so the
shell and the authentication boundary mount once for every authenticated route.

## `src/components` — shared UI

| Folder | Contents |
| --- | --- |
| `layout/` | `AppShell`, `Header`, `Sidebar` (navigation, roles, mobile drawer) |
| `ui/` | Buttons, inputs, badges, tabs, modal, drawer, states, page header, metric strip, data primitives |
| `shared/` | Brand wordmark, reveal animation, clinical/theatre visual components |

Shared UI must remain role- and domain-agnostic; feature rules belong in
`src/features`.

## `src/features` — domain interfaces

Each feature owns its components and any client-side formatting helpers:

```text
src/features/
├── alerts/               Alert centre and workspace
├── audit-logs/           Audit viewer
├── auth/                 Login, registration, auth shell
├── dashboard/            Role dashboards, admin panels, shared cards
├── departments/          Department management
├── doctors/              Directory and detail
├── docs/                 Public documentation content, search and components
├── equipment/            Register and management
├── landing/              Public landing variants and static preview data
├── operating-rooms/      Theatre management
├── patients/             Registry, detail, appointments portal
├── preview/              Static fixtures used by /preview
├── schedules/            Workspace, timeline, form, detail, status, conflicts
└── users/                Account list, filters, status badge
```

`src/features/schedules/lib/schedule-conflicts.ts` holds pure display-level
conflict/readiness derivation used by the workspace and covered by unit tests.
It is not the authoritative booking rule; that lives in the schedule service and
the database.

## `src/server` — domain and infrastructure

```text
src/server/
├── api/           auth wrapper, response envelope, request id, body parsing, me handlers
├── auth/          authorization guards, password, verification, reset, schedule access
├── db/            Prisma client singleton with pg adapter
├── email/         Nodemailer senders and branded HTML email templates
├── errors/        Database constraint → user message mapping
├── repositories/  Prisma queries for each aggregate
├── services/      Business rules per aggregate
└── validation/    Zod schemas per aggregate
```

## `src/lib`

- `api/client.ts` — browser `apiClient` and `ApiClientError`.
- `auth/permission.ts` — `ROLE_PERMISSIONS`, `Permission`, `hasPermission`.
- `operational-status.ts` — shared status labels, tones and rail colours.
- `clinical-media.ts` — curated clinical asset references.
- `env.ts` — server-only environment validation (`DATABASE_URL`).

## `src/generated/prisma`

Generated by `prisma generate` from the `prisma-client` generator. Do not edit.
Imports use `@/generated/prisma/client` and `@/generated/prisma/enums`.

## `prisma`

```text
prisma/
├── schema.prisma       15 models, 10 enums
├── migrations/         9 committed migrations
├── seed.ts             development seed entry (refuses NODE_ENV=production)
├── seed.production.ts  explicit production seed entry (confirmed host only)
├── demo-seed.ts        transactional demo dataset writer
├── seed-safety.ts      target, idempotency and conflict helpers
└── demo-data.ts        seed configuration and demo credentials
```

## `tests`

| File | Focus |
| --- | --- |
| `permissions.test.ts` | Permission map per role |
| `schedule-access.test.ts` | Status graph, OT read scope, redaction |
| `schedule-constraints.test.ts` | Real database conflict constraints |
| `schedule-status-concurrency.test.ts` | Concurrent status transitions |
| `schedule-audit-atomicity.test.ts` | Audit and write atomicity |
| `schedule-repository-audit.test.ts` | Repository-level audit records |
| `schedule-related-repository-audit.test.ts` | Staff/equipment/note audit records |
| `alerts-repository-audit.test.ts` | Alert audit behaviour |
| `privacy-boundary.test.ts` | Staff and patient scoped reads |
| `patient-approval-concurrency.test.ts` | Concurrent account approval |
| `me-read-handlers.test.ts` | `/api/me/*` handler contracts |
| `api-request-validation.test.ts` | Body/query validation helpers |
| `foundation-validation.test.ts` | Foundational validation contracts |
| `schedule-workspace*.test.*` | Workspace serialization and states |
| `accessibility.test.tsx` | Accessible names and landmarks |
| `unit/*` | Status semantics, formatting, navigation, badges, pool settings, seed safety and demo seed, mail configuration and registration mail |

Fixtures and setup live in `tests/fixtures`, `tests/helpers` and `tests/setup`.

## `e2e`

Playwright projects cover authentication, navigation, dashboards, API
authorization, patient alerts, equipment/room consistency and regressions. They
run against a production server pointed at an isolated test database.

## `scripts`

- `test-db-setup.mjs` — create/reuse the `_test` database and apply migrations.
- `start-test-server.mjs` — prepare the database and start the production server.
- `run-runtime-tests.mjs` — disposable database plus runtime authorization probes.
- `capture-page.mjs` and the `*-verify.mjs` scripts — optional visual/UI audit
  harnesses used during design work; they are developer tooling, not product code.
- `bootstrap-admin.ts` — promotes an existing account named by `ADMIN_EMAIL` to
  `ACTIVE` `ADMIN` after confirming `DATABASE_URL`, `SEED_EXPECTED_HOST` and
  `SEED_CONFIRM_PRODUCTION=true`; it never creates a user.

## What is intentionally not here

- No `middleware.ts`; guards live in layouts, pages and Route Handlers.
- No `tailwind.config.*`; Tailwind v4 is configured in `globals.css`.
- No `Dockerfile`, `vercel.json` or other deployment manifest.
- No state-management, form-library or component-library dependency.

## Related chapters

- [Frontend architecture](./06-Frontend-Architecture.md)
- [Backend and API architecture](./07-Backend-and-API-Architecture.md)
- [Developer reference](./28-Developer-Reference.md)
