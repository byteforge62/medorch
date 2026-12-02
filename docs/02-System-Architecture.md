# 02 — System Architecture

## Shape

MedOrch is one Next.js 16 application with two entry surfaces over one domain
layer:

- **App Router pages** under `src/app`, rendered on the server, hydrated by
  client components where interaction is needed.
- **Route Handlers** under `src/app/api`, returning a JSON envelope.

Both call the same services and repositories. PostgreSQL is the only stateful
dependency, apart from SMTP for outbound mail.

```mermaid
flowchart TB
    Browser["Browser"]
    Pages["App Router pages<br/>server components + guards"]
    Client["Client feature components<br/>forms, tables, dashboards"]
    API["Route Handlers<br/>/api/**"]
    Auth["Auth.js<br/>src/auth.ts"]
    Services["Domain services<br/>src/server/services"]
    Repos["Repositories<br/>src/server/repositories"]
    DB[("PostgreSQL 17")]
    SMTP["SMTP<br/>Nodemailer"]

    Browser --> Pages
    Browser --> Client
    Pages --> Auth
    Pages --> Services
    Client -->|apiClient fetch| API
    API --> Auth
    API --> Services
    Services --> Repos
    Repos --> DB
    Services --> SMTP
```

## Layering

| Layer | Location | Responsibility |
| --- | --- | --- |
| Presentation | `src/app/(workspace)`, `src/features/*/components` | Layout, screens, forms, tables, dashboards |
| Transport | `src/app/api/**/route.ts` | HTTP parsing, authorization, status codes, response envelope |
| API support | `src/server/api/` | Session authorization, body parsing, request ids, response helpers |
| Domain | `src/server/services/` | Cross-record rules, transactions, audit orchestration |
| Persistence | `src/server/repositories/` | Prisma queries and writes |
| Data rules | `prisma/schema.prisma`, `prisma/migrations/` | Relations, uniqueness, exclusion constraints |
| Identity | `src/auth.ts`, `src/server/auth/` | Sign-in, sessions, page guards, schedule access policy |

The layering is mostly consistent but not mechanically enforced. A few Route
Handlers call Prisma-backed services directly without a separate repository
call, and a few pages call a service rather than an API. The rule for a new
feature is: HTTP concerns in the route, rules in the service, queries in the
repository.

## Request lifecycle: rendered page

```mermaid
sequenceDiagram
    participant B as Browser
    participant L as Workspace layout
    participant P as Page (server component)
    participant S as Service
    participant DB as PostgreSQL
    participant C as Client component

    B->>L: GET /schedules
    L->>L: requireAuth()
    L-->>B: redirect /login if no session
    L->>P: render child
    P->>P: requireRole([ADMIN, DOCTOR, OT_STAFF])
    P->>S: getScheduleWorkspace(user, week range)
    S->>DB: schedules, rooms, departments, patients, doctors
    DB-->>S: rows
    S-->>P: serialized workspace DTO
    P-->>B: HTML + hydrated client component
    C->>B: interactive day/week selection, forms
```

Page guards are not a substitute for API guards. A page can refuse to render,
but the JSON endpoints behind it independently authorize every request.

## Request lifecycle: JSON mutation

```mermaid
sequenceDiagram
    participant C as Client
    participant R as Route Handler
    participant A as authorizeApiPermission
    participant V as Zod schema
    participant S as Service
    participant T as Prisma transaction
    participant DB as PostgreSQL

    C->>R: PATCH /api/schedules/:id
    R->>A: require "schedules:manage"
    A-->>R: 401/403 or session
    R->>V: parse and validate body
    V-->>R: 400 with field details on failure
    R->>S: updateScheduleWithValidation(id, data, actor)
    S->>DB: load existing + referenced records
    S->>DB: conflict query (open states only)
    alt conflict
        S-->>R: domain error code
        R-->>C: 409 with conflict-specific message
    else valid
        S->>T: update schedule + audit log
        T->>DB: commit
        R-->>C: 200 { success: true, data }
    end
```

## Authentication boundary

`src/app/(workspace)/layout.tsx` calls `requireAuth()` before rendering the
application shell. Each page then applies its own `requireRole` or
`requirePermission` check for the resource it exposes. There is no
`middleware.ts`; protection is per layout/page and per Route Handler.

Consequences:

- an unauthenticated browser request to a workspace page redirects to `/login`;
- an authenticated user without the role reaches `/unauthorized` rather than the
  resource;
- an unauthenticated API request receives `401` JSON, never a redirect.

## Data reading strategy

- **Server-rendered workspace data.** The schedules page loads its week through
  `getScheduleWorkspace` and passes a serializable DTO to the client. This
  avoids a request waterfall on first paint and lets the server redact
  OT-restricted fields before they reach the browser.
- **Client-fetched registers.** Dashboards, management tables and detail screens
  read from `/api/*` with `apiClient`, using `Promise.allSettled` where one
  failed source should not blank the page.
- **No global cache or store.** React state is local to each feature. Some pages
  refresh after mutations by re-requesting the affected resource.
- **No push channel.** There is no websocket, SSE or polling loop except the
  admin dashboard's one-minute clock for relative time labels.

## Error boundaries and loading

- Root: `src/app/error.tsx`, `loading.tsx`, `not-found.tsx`.
- Workspace: `src/app/(workspace)/loading.tsx`.
- Schedules: `schedules/loading.tsx` and `schedules/error.tsx` provide a
  route-specific busy state and retry.
- Feature components render `LoadingState`, `EmptyState` and `ErrorState`
  explicitly rather than relying on suspense alone.

## Architectural trade-offs

| Decision | Consequence |
| --- | --- |
| Client-side aggregation for dashboards | No extra aggregate API, but several list requests per dashboard load |
| Service-level conflict checks plus database constraints | Readable 409s and race safety, at the cost of duplicated rule definitions |
| JWT sessions with a `sessionVersion` check per token use | Account changes revoke sessions without a session table, but every token use performs a user lookup |
| Global equipment `IN_USE` status | Simple and safe, but one assignment makes an item unavailable everywhere until released |
| Room/surgeon/patient constraints only | Staff and equipment overlaps across different cases are not database-enforced |
| No settings module | Nothing to misconfigure, but also no user or application preferences |

## Related chapters

- [Backend and API architecture](./07-Backend-and-API-Architecture.md)
- [Database design](./08-Database-Design.md)
- [Scheduling engine](./09-Scheduling-Engine.md)
- [Security](./19-Security.md)
