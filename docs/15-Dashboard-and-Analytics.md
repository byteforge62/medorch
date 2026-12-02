# 15 — Dashboard and Analytics

## One route, four dashboards

`/dashboard` is guarded by `requireAuth()` and dispatches on the session role:

| Role | Component |
| --- | --- |
| `ADMIN` | `AdminDashboard` |
| `DOCTOR` | `DoctorDashboard` |
| `OT_STAFF` | `OTStaffDashboard` |
| `PATIENT` | `PatientDashboard` |

`/admin` is a historical path that redirects to `/dashboard`. It previously
rendered a parallel dashboard built from hardcoded figures; that screen was
removed rather than maintained.

There is no analytics endpoint. Every figure is computed in the browser from
operational API responses. There is no cached aggregate, no time-series store
and no fabricated percentage.

## Administrator dashboard

### Sources

Loaded with `Promise.allSettled`:

| Source | Endpoint | Used for |
| --- | --- | --- |
| Theatres | `/api/ot-rooms` | Status counts, readiness |
| Schedules | `/api/schedules` | Open/today/upcoming cases, week load |
| Case details | `/api/schedules/{id}` (up to 14 days of open cases, allSettled) | Staff/equipment context in panels |
| Equipment | `/api/equipment` | Status counts, maintenance |
| Alerts | `/api/alerts` | Unread/critical/warning/info, decision queue |
| Doctors | `/api/doctors` | Workforce panel |
| Accounts | `/api/users` | Workforce panel |
| Audit | `/api/audit?limit=12` | Activity feed |

### Computed figures

- **Open cases** — schedules whose status is not `COMPLETED` or `CANCELLED`;
  supporting line shows today's count and the next seven days' bookings.
- **Seven-day load** — one column per day, counting non-cancelled schedules by
  start date. Empty days are drawn as empty columns.
- **Theatres ready** — active theatres with status `AVAILABLE`, out of active
  theatres, with a breakdown of ready / in use / out of service.
- **Unread alerts** — unread alert count with critical/warning/info breakdown.
- **Equipment ready** — available items out of all items, with available / in
  use / maintenance / retired breakdown.

No utilisation percentage, headcount or readiness score is invented. Figures are
counts over the returned rows and the panel says so ("Recorded state per
theatre", "Source: … APIs").

### Panels

| Panel | Content |
| --- | --- |
| Operational attention | Derived items needing action: out-of-service theatres, maintenance due, inactive surgeons, unassigned staff, unread critical alerts |
| Theatre operations board | Today's cases per theatre, room state, next case |
| Alert decision queue | Unread alerts with mark-read, link to the register |
| Surgical schedule timeline | Upcoming/in-progress cases with detail context |
| Workforce overview | Account/doctor counts and assignment context |
| Equipment readiness | Status and maintenance pressure |
| Operational activity feed | Recent audit records with total count |

### States

- Skeleton while loading.
- Per-source error capture; a missing source renders as unavailable (`—`) and is
  named in a "Partial operational picture" notice.
- If every core source fails, an explicit panel says no conclusion can be drawn.
- Empty registers render explanatory empty states, not zeroed charts.
- "Refresh picture" re-fetches everything; relative times update every minute.

### Quick actions

Navigation is provided by the masthead ("Open schedules"), the panels' links to
`/schedules`, `/ot-rooms`, `/equipment`, `/alerts`, and the sidebar. There is no
separate decorative quick-action tile grid; the previous unused components were
removed during cleanup.

## Doctor dashboard

Sources: `/api/me/schedules` (the signed-in doctor's surgeon rows) and
`/api/doctors` (to locate the doctor's own profile inside the readable
directory).

Content:

- clinician strip: name, specialisation, department, licence, contact, profile
  link (or "no profile linked");
- metrics: open cases, in theatre, urgent/emergency priority, completed;
- **next case** focus panel with priority, status, procedure, department, time,
  patient and theatre, plus a link to the full schedule;
- run sheet of all assigned procedures, terminal cases pushed to the foot and
  dimmed, with "Today" markers and links.

No other clinician's private detail is rendered; the profile lookup matches the
session user id inside the directory the doctor may already read.

## OT staff dashboard

Sources: `/api/me/staff-schedules` and, for up to twelve of today's distinct
cases, `/api/schedules/{id}` to read real equipment allocations.

Content:

- metrics: live theatres, open cases, priority count, theatres on the list;
- **theatre board**: one card per theatre the user is assigned in, with a state
  derived from today's cases (`In theatre`, `Next up`, `Booked`, `Free today`)
  and a proportional segment bar for the day;
- **equipment in your theatres**: item, category, serial, room, case, register
  status, released flag, link to the case; partial failures are named;
- **today in theatre**: one lane per theatre on a time axis, hour marks, a
  now-line, and blocks proportional to duration with status rails;
- **my assignments**: role on each case, today first, then later dates.

The theatre state is derived from case status, not from a stored room flag, so
the board cannot contradict the schedule. Equipment failures degrade to a
partial result instead of blanking the page.

## Patient dashboard

Sources: `/api/me/appointments` and `/api/alerts`.

Content:

- greeting and portal identity;
- next appointment with countdown, date block, procedure, time, department,
  theatre and status;
- later upcoming appointments;
- recent completed/past appointments;
- notifications with severity, read state and mark-read;
- account strip showing the signed-in identity and that clinical notes and
  contact details are not exposed by the portal endpoints.

The portal only renders what its endpoints return. It does not invent results,
reports or messages.

## Empty, loading and error behaviour summary

| Dashboard | Loading | Empty | Error |
| --- | --- | --- | --- |
| Admin | Skeleton | Empty states per panel | Per-source notice, core-failure panel, retry |
| Doctor | Loading state | "No active procedures" / "No assigned procedures" | Error state with message |
| OT staff | Loading state | No theatres / no assignments / no equipment | Error state; equipment partial notice |
| Patient | Loading | Empty appointment and alert states | Per-source error and retry |

## What the dashboards do not claim

- No hospital-wide KPI, financial figure, patient outcome or safety score.
- No utilisation percentage, because the data model has no capacity-time
  denominator.
- No predictive or smoothed projection; the seven-day chart counts actual booked
  rows.
- No live push; "Updated HH:MM" reflects the last fetch.

Dashboard figures are only as current as the last request. After a mutation in
another tab, the dashboard does not update until refreshed.

## Related chapters

- [Frontend architecture](./06-Frontend-Architecture.md)
- [Alerts](./14-Notes-and-Alerts.md)
- [Known limitations](./26-Known-Limitations.md)
