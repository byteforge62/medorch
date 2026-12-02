# 18 — Validation and Error Handling

## Layers of validation

| Layer | What it checks | Where |
| --- | --- | --- |
| Database | Types, enums, uniqueness, foreign keys, schedule interval exclusion | `prisma/schema.prisma`, migrations |
| Zod schema | Shape, required fields, UUIDs, string lengths, enums, date order | `src/server/validation/*.ts` |
| Domain service | Related records, active/inactive state, role compatibility, conflicts, immutable states, transitions | `src/server/services/*.ts` |
| Client form | Required fields and obvious mistakes for fast feedback | feature components |
| UI rendering | Disabled actions and messages based on session role | feature components |

The client is never the authority. Every rule that matters is enforced again on
the server.

## Zod schemas

Each domain has a `*.validation.ts` file. Examples:

### Schedule creation

- UUIDs for patient, department, theatre and surgeon;
- `procedure` trimmed, 1–200 characters;
- `scheduledDate` matches `YYYY-MM-DD`, transformed to UTC midnight;
- `startTime`/`endTime` coerced to dates;
- priority in `ELECTIVE | URGENT | EMERGENCY`;
- clinical notes trimmed, max 5,000;
- refinement: `endTime > startTime`.

### Schedule update

- Every field optional;
- the time refinement applies only when both times are supplied.

### Status, staff, equipment, notes

- status enum;
- staff `userId` UUID + role enum;
- equipment `equipmentId` UUID;
- note content trimmed, 1–5,000.

### Other domains

Departments, doctors, patients, rooms, equipment, users and alerts have
equivalent schemas covering required text, UUIDs, enums, numeric bounds and date
fields. User creation requires a password of 12–128 characters; patient
registration uses the same minimum.

## Domain error codes

Services throw `Error("CODE")`. The important codes:

| Code | Meaning | Typical HTTP |
| --- | --- | --- |
| `SCHEDULE_NOT_FOUND` | No such schedule | 404 |
| `SCHEDULE_IMMUTABLE` | Completed/cancelled cannot be edited | 409 |
| `INVALID_STATUS_TRANSITION` | Transition not in the graph | 409 |
| `SCHEDULE_STATUS_CONFLICT` | Concurrent status change | 409 |
| `PATIENT_NOT_FOUND` | Missing patient | 404/400 |
| `DEPARTMENT_NOT_FOUND` / `DEPARTMENT_INACTIVE` | Missing/inactive department | 400 |
| `OT_ROOM_NOT_FOUND` / `OT_ROOM_INACTIVE` | Missing/inactive theatre | 400 |
| `OT_ROOM_DEPARTMENT_MISMATCH` | Theatre belongs elsewhere | 400 |
| `OT_ROOM_MAINTENANCE` / `OT_ROOM_DISABLED` / `OT_ROOM_UNAVAILABLE` | Theatre not usable | 400 |
| `SURGEON_NOT_FOUND` / `INVALID_SURGEON` / `SURGEON_INACTIVE` | Surgeon invalid | 400 |
| `INVALID_TIME_RANGE` | End not after start | 400 |
| `OT_ROOM_SCHEDULE_CONFLICT` | Room overlap | 409 |
| `SURGEON_SCHEDULE_CONFLICT` | Surgeon overlap | 409 |
| `PATIENT_SCHEDULE_CONFLICT` | Patient overlap | 409 |
| `STAFF_USER_NOT_FOUND` / `STAFF_USER_INACTIVE` / `STAFF_ROLE_MISMATCH` | Staff assignment invalid | 404/400 |
| `EQUIPMENT_NOT_FOUND` / `EQUIPMENT_UNAVAILABLE` | Equipment invalid | 404/409 |
| `EQUIPMENT_ASSIGNMENT_NOT_FOUND` / `EQUIPMENT_ALREADY_RELEASED` | Release invalid | 404/409 |
| `SCHEDULE_NOTE_NOT_FOUND` / `SCHEDULE_NOTE_FORBIDDEN` | Note missing/not author | 404/403 |
| `ALERT_NOT_FOUND` / `FORBIDDEN_ALERT_ACCESS` | Alert missing/not owner | 404/403 |
| `USER_NOT_FOUND`, `USER_NOT_DOCTOR`, `DOCTOR_PROFILE_EXISTS` | Doctor creation invalid | 400/404 |
| `USER_NOT_PATIENT`, `USER_NOT_PENDING`, `EMAIL_NOT_VERIFIED` | Approval invalid | 400 |

Handlers translate only the codes they know. An unknown error becomes a generic
`500`; the code and stack are logged server-side with the request id, not
returned to the client.

## Database error mapping

- Prisma `P2002` (unique) → `409` with a domain-specific message (duplicate user
  email, duplicated staff assignment, duplicate equipment assignment, duplicate
  department name).
- Prisma `P2025` (record not found during update/delete) → `404`.
- Prisma `P2003` (foreign key) → `400` in alert creation.
- PostgreSQL exclusion violations (`23P01`, or an error mentioning
  `Schedule_no_room_overlap`, `Schedule_no_surgeon_overlap`,
  `Schedule_no_patient_overlap`) → `409` with a specific conflict message.

The exclusion mapping exists because the service pre-check can lose a race. It is
the path that turns a database constraint violation into a user-comprehensible
conflict rather than a `500`.

## Conflict feedback in the UI

The schedule form:

- preserves every entered value when the request fails;
- displays the server's message in an inline `role="alert"` region;
- names the conflicting resource when the server does ("The selected operating
  theatre is already booked during this time." / "The selected surgeon is already
  scheduled during this time." / "This patient already has a procedure scheduled
  during this time.");
- never shows success for a rejected write;
- allows the user to change the time and resubmit without reloading the page.

If a mutation succeeds but the subsequent refresh fails, the screen states that
the change was saved and the view could not be refreshed. It does not imply the
write was lost.

## Authorization errors

| Situation | Response |
| --- | --- |
| No session, API | `401` `{ success: false, message: "Unauthorized" }` |
| Wrong role/permission, API | `403` `{ success: false, message: "Forbidden" }` |
| OT staff reading an unassigned schedule | `404` "Schedule not found." (does not disclose existence) |
| Patient without a linked record | `404` "No patient record is linked to this account." |
| Non-owner editing an alert or note | `403` or a not-found response from the service |

Page-level failures redirect: unauthenticated to `/login`, unauthorized to
`/unauthorized`.

## Loading, empty and error states

Every major screen has an explicit state rather than a blank region:

- route-level `loading.tsx` and `error.tsx` for the workspace and schedules;
- component-level `LoadingState`, `EmptyState`, `ErrorState`;
- dashboards treat a failed source as unavailable, not zero;
- the admin dashboard names missing sources and offers retry;
- the OT dashboard reports partial equipment failures without hiding the rest;
- the alerts workspace keeps the last loaded list visible when a refresh fails
  and marks it as stale.

## Logging

- Handlers log unexpected failures as
  `[<requestId>] <METHOD> <path> error: <error>`.
- The request id is returned in error envelopes where the helper receives it, so
  a user report can be matched to a server log line.
- Expected domain failures that are mapped to 4xx are not logged as errors;
  however several handlers currently log every caught error before mapping,
  which produces noisy logs for validation failures. This is a known cleanup
  item, not a correctness issue.
- Audit logging is separate and records domain actions, not HTTP failures.

## Related chapters

- [Backend and API architecture](./07-Backend-and-API-Architecture.md)
- [Scheduling engine](./09-Scheduling-Engine.md)
- [Security](./19-Security.md)
