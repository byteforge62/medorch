# 10 — Schedule Management

## Screens

| Route | Component | Purpose |
| --- | --- | --- |
| `/schedules` | `SchedulesWorkspace` | Theatre-day workspace for a selected date and week |
| `/schedules/[id]` | `ScheduleDetail` | Full case record and management actions |

The workspace is server-loaded for its week; the detail screen is client-loaded
from `/api/schedules/{id}`.

## Workspace

### Data

`getScheduleWorkspace` returns:

- `schedules` for the visible week, ordered by start time;
- `rooms` (code-sorted), `departments` (name-sorted);
- `patients` and `doctors` only when the role can edit;
- `capabilities`: `canCreate`, `canEdit`, `canManageStatus`, `canManageStaff`,
  `canManageEquipment`, `canManageNotes`;
- `role`, `scope` (`ALL` or `ASSIGNED`), `todayKey`, `generatedAt`.

Capabilities in the workspace service:

| Role | Create | Edit | Status | Staff | Equipment | Notes |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| ADMIN | ✓ | ✓ | ✓ | ✓ | ✓ | ✓ |
| DOCTOR | — | ✓ | ✓ | — | — | ✓ |
| OT_STAFF | — | — | — | — | — | — |

These mirror the API permissions. A capability being false hides the control and
the API would reject the operation anyway.

### Views

- **Timeline**: theatre lanes on a time axis, with a case block positioned by
  start/end. Blocks show procedure, time, patient and status.
- **Week strip**: Monday–Sunday with per-day counts; selecting a day updates the
  workspace. Navigation is expressed as `?date=YYYY-MM-DD`, so a day is
  linkable.
- **Inspector**: summary of the selected case, with links to full detail and
  permitted actions.

The operational workspace has no list-view toggle. `ScheduleList` and
`ScheduleCard` are older list components used only by the `/preview` route; full
case records are available at `/schedules/[id]`.

### Search and filters

`ScheduleToolbar` filters the loaded week client-side by:

- free text (procedure, patient name/code, surgeon, theatre, department);
- status;
- department;
- theatre;
- priority.

Filtering operates on the actual loaded rows. There is no server-side paginated
search, and the counts reflect the filtered set. Clearing filters restores the
week.

### Conflict and readiness panel

`schedule-conflicts.ts` derives, from the loaded rows and reference data:

- confirmed double allocations for theatre, surgeon or patient;
- staff double allocation (same person on overlapping cases);
- unreleased equipment on overlapping cases;
- unavailable theatres, inactive surgeons, missing staff;
- invalid time ranges.

The panel labels whether an item is a confirmed conflict or a warning, and
distinguishes three states. It is advisory; the server is authoritative. A
schedule whose stored row was created by a direct caller can therefore surface
here even though a fresh booking would be rejected.

### Empty, loading and error states

- The route has `loading.tsx` and `error.tsx`.
- An empty day renders an explanatory empty inspector, not a blank canvas.
- No cases in the week produce an empty state with a link to create a case for
  administrators.
- A failure to load the week is a server error boundary; client refresh failures
  preserve the last loaded data and say so.

## Creation

`ScheduleForm` is a single dialog with four labelled sections:

1. **Procedure** — procedure name, priority.
2. **Patient and surgical team** — patient, surgeon, department.
3. **Theatre and time** — theatre (filtered to the chosen department), date,
   start, end.
4. **Clinical notes** — free text.

Behaviour:

- required fields are marked and described;
- selecting a department narrows the theatre list; a theatre from another
  department is not offered;
- the form keeps the entered values on failure, including a conflict;
- the submit button is disabled while in flight;
- a 409 shows the server's specific message ("The selected operating theatre is
  already booked during this time.") rather than a generic failure;
- successful creation closes the dialog and refreshes the workspace/day.

Creation is ADMIN-only. Doctors see the workspace and detail actions but no
create action.

## Editing

Two entry points:

- the workspace inspector's edit action (ADMIN/DOCTOR);
- the detail screen's "Edit schedule" button (ADMIN/DOCTOR, hidden for
  `COMPLETED`/`CANCELLED`).

The detail screen lazily loads patients, departments, theatres and doctors on
first edit, then opens the same `ScheduleForm` in edit mode. The form submits a
`PATCH`; the detail refreshes from the server after success.

Editing re-validates every reference and the interval, and re-runs conflicts with
the current schedule excluded. A completed or cancelled case returns
`SCHEDULE_IMMUTABLE`.

## Status management

`ScheduleStatusActions` derives the allowed next states from the shared graph and
renders only those actions. Pressing one sends
`PATCH /api/schedules/{id}/status`.

- `SCHEDULED → CONFIRMED | CANCELLED`
- `CONFIRMED → IN_PROGRESS | DELAYED | CANCELLED`
- `IN_PROGRESS → COMPLETED | DELAYED`
- `DELAYED → CONFIRMED | IN_PROGRESS | CANCELLED`
- terminal states offer nothing

The control is available to ADMIN and DOCTOR. A concurrent change produces a
409 asking the user to refresh. The detail screen updates local state from the
response and then re-fetches.

Cancelling or completing a case immediately removes it from conflict blocking
(open-state predicates), without deleting its staff, equipment or notes. The
list and dashboard reflect the new status on the next read; there is no push.

## Detail screen

`/schedules/[id]` shows:

- **Header** — procedure, status, priority, patient, date, theatre time,
  location.
- **Case facts** — patient and code, surgeon and email, department, theatre with
  a link to the register, start and end.
- **Clinical notes** — ADMIN/DOCTOR only, labelled restricted.
- **Case notes** — authored operational notes, newest first, with edit and delete
  for the author.
- **Case controls** — edit and status actions for ADMIN/DOCTOR.
- **Theatre team** — staff assignments with role and email; administrators can
  assign and remove.
- **Equipment** — assignments with category, serial, assigned/released time;
  administrators can assign available items and release active assignments.

Every action on this screen calls the corresponding endpoint and refreshes the
case. Failures are shown inline and do not erase the loaded record.

## Known gaps

- No pagination or server-side search.
- No bulk actions.
- No delete of a schedule; terminal states are the supported end of life.
- Staff/equipment assignment is on the detail screen, not in the create dialog.
- The workspace's first week is computed from the selected date, not from a
  configurable theatre calendar.
- Drag-and-drop rescheduling is not implemented.

## Related chapters

- [Scheduling engine](./09-Scheduling-Engine.md)
- [Staff and equipment](./13-Staff-and-Equipment.md)
- [Data flows and workflows](./25-Data-Flows-and-Workflows.md)
