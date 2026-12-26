# MedOrch Documentation Book

This directory is the technical documentation for the MedOrch application as it
exists in this repository. It describes implemented behaviour, not intended or
aspirational behaviour. Where a capability is absent or unverified, the relevant
chapter says so explicitly.

MedOrch is a portfolio demonstration of an operating-theatre management and
surgical-scheduling platform. It is not a clinical system and must not be used
for real patient information. All seeded people, procedures and records are
synthetic.

## In-app documentation portal

The running application also serves a public documentation portal at `/docs`
(15 guides). Its structured content and components live in
`src/features/docs/`, with routes in `src/app/docs/`. Screenshots are read from
`public/docs/`; a missing image renders a labelled placeholder. The portal is
the user-facing companion to this book and sits outside the authenticated
workspace.

For local development, the gitignored root file `LOCAL_DEMO_ACCOUNTS.txt` (when
present) lists the seeded accounts for direct sign-in. It must never be
committed.

## Reading order

| # | Chapter | What it answers |
| --- | --- | --- |
| — | [Project overview](./00-Project-Overview.md) | What MedOrch is, who uses it, what it does |
| 01 | [Technology stack](./01-Technology-Stack.md) | Exact versions and how the pieces fit |
| 02 | [System architecture](./02-System-Architecture.md) | Request lifecycle and layering |
| 03 | [Repository structure](./03-Repository-Structure.md) | Where every kind of code lives |
| 04 | [Authentication and authorization](./04-Authentication-and-Authorization.md) | Sign-in, sessions, route guards |
| 05 | [Role-based permissions](./05-Role-Based-Permissions.md) | Role matrix and server enforcement |
| 06 | [Frontend architecture](./06-Frontend-Architecture.md) | App Router, server/client split, state |
| 07 | [Backend and API architecture](./07-Backend-and-API-Architecture.md) | Handlers, services, repositories |
| 08 | [Database design](./08-Database-Design.md) | Every model, relation and constraint |
| 09 | [Scheduling engine](./09-Scheduling-Engine.md) | Conflict rules and concurrency safety |
| 10 | [Schedule management](./10-Schedule-Management.md) | List, create, edit, detail, status |
| 11 | [Doctors and patients](./11-Doctors-and-Patients.md) | Clinical registers and portals |
| 12 | [Departments and operating rooms](./12-Departments-and-Operating-Rooms.md) | Theatre structure and availability |
| 13 | [Staff and equipment](./13-Staff-and-Equipment.md) | Assignment workflows and constraints |
| 14 | [Notes and alerts](./14-Notes-and-Alerts.md) | Operational context and signals |
| 15 | [Dashboard and analytics](./15-Dashboard-and-Analytics.md) | What each role's dashboard measures |
| 16 | [Settings and configuration](./16-Settings-and-Configuration.md) | What settings exist (and do not) |
| 17 | [UI/UX and design system](./17-UI-UX-and-Design-System.md) | Tokens, components, responsive rules |
| 18 | [Validation and error handling](./18-Validation-and-Error-Handling.md) | Zod, domain errors, HTTP mapping |
| 19 | [Security](./19-Security.md) | Implemented controls and honest limits |
| 20 | [Testing](./20-Testing.md) | Suites, commands, what is covered |
| 21 | [Installation and local development](./21-Installation-and-Local-Development.md) | Run it from zero |
| 22 | [Environment configuration](./22-Environment-Configuration.md) | Every variable and where it is read |
| 23 | [Docker and database setup](./23-Docker-and-Database-Setup.md) | Local PostgreSQL, migrations, seed |
| 24 | [Deployment](./24-Deployment.md) | What is committed and what is not |
| 25 | [Data flows and workflows](./25-Data-Flows-and-Workflows.md) | End-to-end sequences |
| 26 | [Known limitations](./26-Known-Limitations.md) | Bugs, gaps and unverified behaviour |
| 27 | [Roadmap](./27-Roadmap.md) | Prioritised future work |
| 28 | [Developer reference](./28-Developer-Reference.md) | Recipes for extending the system |

## Existing topic documents

The chapters above are the complete book. The repository also contains older
topic notes that remain useful for depth and history:

- [`architecture.md`](./architecture.md), [`api-reference.md`](./api-reference.md),
  [`data-model.md`](./data-model.md), [`workflows.md`](./workflows.md)
- [`development.md`](./development.md), [`TESTING.md`](./TESTING.md),
  [`security-and-limitations.md`](./security-and-limitations.md)
- [`decisions.md`](./decisions.md), [`roadmap.md`](./roadmap.md),
  [`product-overview.md`](./product-overview.md), [`file-index.md`](./file-index.md)
- [`design-system/`](./design-system/) and [`audits/`](./audits/)

Where an older note conflicts with a chapter, the chapter and the source code
take precedence.

## Source-of-truth rule

For any operation, the authoritative answers are:

1. the route handler in `src/app/api/**/route.ts` for HTTP permissions and shape;
2. the service in `src/server/services/` for business rules;
3. `prisma/schema.prisma` and `prisma/migrations/` for data rules;
4. the page in `src/app/(workspace)/` for screen-level access.

This book was written from those files, not from memory or intention.
