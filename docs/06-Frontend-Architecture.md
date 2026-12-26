# 06 — Frontend Architecture

## App Router layout

- `src/app/layout.tsx` is the root layout: fonts (Plus Jakarta Sans for display,
  Inter for body), global CSS, metadata.
- `src/app/(workspace)/layout.tsx` is the authenticated layout. It calls
  `requireAuth()`, wraps children in `SessionProvider`, and renders `AppShell`.
- `AppShell` is a client component. It owns the mobile sidebar state, renders
  `Sidebar` and `Header`, and keys the page content by pathname so page
  transitions replay without remounting the shell.
- Public routes (`/`, `/docs`, `/docs/[slug]`, `/login`, `/register`,
  `/forgot-password`, `/reset-password`, `/verify-email`,
  `/resend-verification`, `/unauthorized`) sit outside the workspace group.
- `/docs` is the public documentation portal. Its thin server routes in
  `src/app/docs/` select structured guide content from
  `src/features/docs/docs-content.ts`. `DocsPortal` is the client shell (sidebar,
  search and mobile drawer); `DocsPage` renders blocks through `DocBlocks`,
  `DocToc` and `DocScreenshot`. A screenshot with no file under `public/docs/`
  renders a labelled placeholder.
- `/design-system/*` and `/preview/[module]` are internal catalogue/demo routes.
  They are not part of the operational product.

## Server and client boundaries

| Concern | Server | Client |
| --- | --- | --- |
| Authentication | `auth()` in layouts, pages, handlers | `useSession()` for display only |
| Authorisation | `requireRole` / `requirePermission` / API guards | No authoritative check |
| Initial schedule workspace data | `getScheduleWorkspace` | Receives a serialized DTO |
| Dashboards and registers | — | `apiClient` calls on mount |
| Forms and dialogs | — | Local React state, API submit |
| Redaction | Workspace serialization and API responses | Renders whatever it receives |

Session data in the browser is used for **presentation** (which buttons to show,
which fields to label as restricted). The server re-checks every operation. A
modified client cannot grant itself a mutation.

## Feature component pattern

Most feature screens follow the same shape:

1. a client component holds `data`, `loading`, `error` and a busy/action flag;
2. a `useEffect` loads from one or more API endpoints;
3. failures are converted from `ApiClientError` into a readable message;
4. an explicit `LoadingState`, `EmptyState` or `ErrorState` is rendered;
5. mutations call `apiClient`, then either update local state from the response
   or re-request the affected resource;
6. an inline `role="alert"` region reports action failures without discarding
   the loaded data.

`ScheduleDetail` is the clearest example: it loads the schedule, loads users and
equipment only for administrators, keeps staff/equipment/note actions local, and
refreshes the schedule after a successful mutation. If the refresh fails after a
successful write it says so rather than claiming the change was lost.

## The schedule workspace

`SchedulesWorkspace` is the centrepiece. Its data is loaded on the server:

- `src/app/(workspace)/schedules/page.tsx` parses an optional `?date=YYYY-MM-DD`,
  computes a padded Monday-to-Monday range, and calls
  `getScheduleWorkspace({ id, role }, range)`.
- `getScheduleWorkspace` selects only the fields the screen needs, redacts
  clinical notes for OT staff, narrows OT staff to assigned cases, and loads
  patient/doctor options only for roles that can edit.
- The client receives `schedules`, `rooms`, `departments`, `patients`, `doctors`,
  `capabilities`, `scope`, `todayKey` and `generatedAt`.

Client-side pieces:

| Component | Responsibility |
| --- | --- |
| `ScheduleWeekStrip` | Monday–Sunday selection with per-day counts |
| `ScheduleDayHeader` | Selected day summary and actions |
| `ScheduleToolbar` | Search, status/priority/department/theatre filters; collapsible filter panel on small screens |
| `ScheduleTimeline` | Time-axis lanes per theatre, with case blocks |
| `ScheduleInspector` | Selected case summary and actions |
| `ScheduleConflictPanel` | Derived conflicts, warnings and coverage |
| `ScheduleForm` | Create/edit dialog with grouped sections |
| `ScheduleStatusActions` | Transition buttons from the shared status graph |
| `ScheduleDetails` | Full management screen at `/schedules/[id]` |

`ScheduleList` and `ScheduleCard` are older list components mounted only by the
`/preview` fixture route; the operational workspace renders the timeline,
inspector and detail screen.

`src/features/schedules/lib/schedule-conflicts.ts` derives **display** conflicts
and warnings (double allocation, unavailable theatre, inactive surgeon, no staff,
invalid range). These are advisory; the server remains authoritative for
accepting a booking.

## Forms

There is no form library. Forms use controlled inputs and explicit validation:

- required markers and `aria-describedby` hints via the `Field` primitive;
- client-side checks for obvious problems (required fields, end after start);
- server-side Zod validation and domain rules as the real gate;
- submit disabled while a request is in flight;
- the server's conflict message is displayed verbatim and the entered values are
  preserved so the user can correct the time rather than retype the case.

`ScheduleForm` is organised into four sections — Procedure; Patient and surgical
team; Theatre and time; Clinical notes — inside a scrollable dialog with a fixed
header and footer. It does not change any hook, payload or API contract from the
underlying schedule workflow.

## Navigation and shell

- `Sidebar` lists role-filtered destinations in three groups, "Theatre
  operations", "Administration" and "Support". Support holds the Documentation
  link to `/docs` and is visible to every role. The active route is marked with
  `aria-current="page"`.
- `Header` provides the mobile navigation toggle, the current time, the signed-in
  identity and the alert centre.
- `CobaltHeader` on the public landing page links to `/docs` alongside the
  in-page section anchors, on both desktop and mobile. `CobaltFooter` also
  links to `/docs` in the Account column.
- The public `AuthShell` (sign in, registration, password recovery and email
  verification) and `AccessBoundary` (error, 404 and 403 screens) each link to
  `/docs`.
- `PRIMARY_NAVIGATION_ID` is shared between the toggle and the sidebar so
  `aria-controls` resolves; tests assert this.

## Styling

- Tailwind v4 utilities generated from the tokens in `src/app/globals.css`.
- Semantic classes such as `panel`, `panel-flush`, `control`, `text-ink`,
  `bg-sheet`, `border-rule-soft` are defined in CSS, not repeated ad hoc.
- Colour is always referenced through CSS custom properties or token-backed
  Tailwind utilities. The exception is a small number of brand/signal literals in
  the sidebar illustration, which are intentionally fixed against the dark rail.
- Responsive behaviour uses mobile-first breakpoints; the sidebar becomes a
  drawer below `lg`, grids collapse, and tables switch to stacked/scrollable
  presentations.

## Motion and accessibility

- Motion is limited to short page-enter and modal-enter transitions and the
  tab indicator.
- `prefers-reduced-motion: reduce` disables transitions and animations globally
  in `globals.css`.
- Interactive controls are native buttons, links, inputs and selects wherever
  possible, with visible focus rings from the token system.
- Repeated controls carry contextual accessible names (for example a status
  action includes the schedule label) so screen-reader users can distinguish
  rows; tests cover this contract.

## Error and empty states

| State | Component | Used by |
| --- | --- | --- |
| Loading | `LoadingState`, skeletons | Workspace, dashboards, detail screens |
| Empty | `EmptyState` | No schedules, no notes, no staff, no alerts |
| Error | `ErrorState` with optional retry | Registers and detail screens |
| Partial | Inline notice | Admin dashboard when some feeds fail |
| Route error | `error.tsx` | Root and `/schedules` |
| Root failure | `global-error.tsx` | Fatal errors in the root layout |

Dashboards deliberately distinguish "no data" from "the request failed". A
failed feed renders as unavailable rather than as zero, and the admin dashboard
lists which sources are missing.

## State management

- No Redux, Zustand, React Query or SWR.
- Server components own first-load data for the workspace.
- Client components own local UI state and fetched registers.
- Cross-screen freshness is achieved by re-fetching on mount or after a
  mutation; there is no cache invalidation layer.
- The admin dashboard re-fetches all sources when "Refresh picture" is used and
  updates relative time labels every minute.

## Known frontend limitations

- Lists are not paginated; they render the full register.
- Search and filtering are client-side over the loaded set.
- No optimistic updates; a mutation waits for the server response.
- The patient portal has no profile editing.
- `/docs` screenshot slots render labelled placeholders until image files exist
  under `public/docs/`.
- `/preview/*` and `/design-system/*` render static fixtures/catalogue content,
  not live data.

## Related chapters

- [UI/UX and design system](./17-UI-UX-and-Design-System.md)
- [Schedule management](./10-Schedule-Management.md)
- [Data flows and workflows](./25-Data-Flows-and-Workflows.md)
