# 07 — Backend and API Architecture

## Layers

```text
src/app/api/**/route.ts      HTTP: params, auth, validation, status, envelope
src/server/api/              auth wrapper, request id, body parsing, responses
src/server/services/         business rules and multi-step operations
src/server/repositories/     Prisma queries and writes
src/server/validation/       Zod schemas
src/server/db/prisma.ts      shared Prisma client with pg adapter
```

A handler should not contain business rules that depend on other records. It may
contain transport decisions: which permission, which status code, which error
text for a known domain code.

## Shared helpers

| File | Responsibility |
| --- | --- |
| `src/server/api/auth.ts` | `authorizeApiPermission(permissions, requestId, allowedRoles?)` |
| `src/server/api/session-authorization.ts` | Session/role/permission decision and 401/403 responses |
| `src/server/api/request-id.ts` | Reads or generates a request id |
| `src/server/api/response.ts` | `apiSuccess(data, status)`, `apiError(message, status, details?, requestId?)` |
| `src/server/api/validation.ts` | `readJsonBody` returning `{ success, data }` |
| `src/server/api/me-read-handlers.ts` | Shared handlers for `/api/me/*` |
| `src/server/auth/schedule-access.ts` | Status graph, OT read scope, redaction helpers |
| `src/server/errors/schedule-conflict-error.ts` | Maps PostgreSQL exclusion violations to readable messages |

### Response envelope

Success:

```json
{ "success": true, "data": {} }
```

Failure:

```json
{
  "success": false,
  "message": "The selected operating theatre is already booked during this time.",
  "details": { "fieldErrors": {} },
  "requestId": "…"
}
```

`details` and `requestId` are optional. Handlers log unexpected failures with the
request id and return a generic message; internal error text and stack traces are
not sent to the client.

## Route inventory

| Method | Path | Permission | Notes |
| --- | --- | --- | --- |
| GET/POST | `/api/auth/[...nextauth]` | Public | Auth.js |
| POST | `/api/auth/register` | Public | Patient registration |
| POST | `/api/auth/verify-email` | Public | Single-use token |
| POST | `/api/auth/resend-verification` | Public | Rate limited |
| POST | `/api/auth/forgot-password` | Public | Rate limited, non-enumerating |
| POST | `/api/auth/reset-password` | Public | Email plus single-use 6-digit code |
| GET | `/api/users` | `users:read` | Account list |
| POST | `/api/users` | `users:manage` | Create account |
| GET | `/api/users/{id}` | `users:read` | One account |
| POST | `/api/users/{id}/approve` | `users:manage` | Pending patient approval |
| GET | `/api/doctors` | `doctors:read` | Directory |
| POST | `/api/doctors` | `doctors:manage` | Create profile for a doctor user |
| GET | `/api/doctors/{id}` | `doctors:read` | Profile + schedule history |
| PATCH | `/api/doctors/{id}` | `doctors:manage` | Department, specialisation, licence |
| PATCH | `/api/doctors/{id}/status` | `doctors:manage` | Account status |
| GET | `/api/patients` | `patients:read` | Registry projection |
| POST | `/api/patients` | `patients:manage` | Create patient record |
| GET | `/api/patients/{id}` | `patients:clinical:read` | Clinical detail |
| PATCH | `/api/patients/{id}` | `patients:manage` | Update demographics/history |
| GET | `/api/departments` | `departments:read` | With counts and head |
| POST | `/api/departments` | `departments:manage` | Create |
| GET | `/api/departments/{id}` | `departments:read` | Detail with doctors |
| PATCH | `/api/departments/{id}` | `departments:manage` | Update |
| DELETE | `/api/departments/{id}` | `departments:manage` | **Deactivates**, does not delete |
| GET | `/api/ot-rooms` | `otRooms:read` | Theatre register |
| POST | `/api/ot-rooms` | `otRooms:manage` | Create |
| GET | `/api/ot-rooms/{id}` | `otRooms:read` | Detail |
| PATCH | `/api/ot-rooms/{id}` | `otRooms:manage` | Name, department, capacity |
| PATCH | `/api/ot-rooms/{id}/status` | `otRooms:manage` | Availability status |
| PATCH | `/api/ot-rooms/{id}/active` | `otRooms:manage` | Active flag |
| GET | `/api/equipment` | `equipment:read` | Register |
| POST | `/api/equipment` | `equipment:manage` | Create |
| GET | `/api/equipment/{id}` | `equipment:read` | Detail |
| PATCH | `/api/equipment/{id}` | `equipment:manage` | Update |
| PATCH | `/api/equipment/{id}/status` | `equipment:manage` | Status |
| GET | `/api/schedules` | `schedules:read` | Full list; OT staff receives assigned rows with notes redacted |
| POST | `/api/schedules` | `schedules:create` | Validated creation |
| GET | `/api/schedules/{id}` | `schedules:read` + OT assignment | Detail, redacted for OT |
| PATCH | `/api/schedules/{id}` | `schedules:manage` | Validated update |
| PATCH | `/api/schedules/{id}/status` | `schedules:manage` | Transition graph |
| GET | `/api/schedules/{id}/staff` | `schedules:read` + OT assignment | Assignments |
| POST | `/api/schedules/{id}/staff` | `schedules:staff:manage` | Add assignment |
| DELETE | `/api/schedules/{id}/staff/{staffId}` | `schedules:staff:manage` | Remove assignment |
| GET | `/api/schedules/{id}/equipment` | `schedules:read` + OT assignment | Assignments |
| POST | `/api/schedules/{id}/equipment` | `schedules:equipment:manage` | Claim available item |
| PATCH | `/api/schedules/{id}/equipment/{assignmentId}` | `schedules:equipment:manage` | Release assignment |
| GET | `/api/schedules/{id}/notes` | `schedules:notes:manage` | Notes |
| POST | `/api/schedules/{id}/notes` | `schedules:notes:manage` | Add note |
| PATCH | `/api/schedules/{id}/notes/{noteId}` | `schedules:notes:manage` + author | Update note |
| DELETE | `/api/schedules/{id}/notes/{noteId}` | `schedules:notes:manage` + author | Delete note |
| GET | `/api/me/schedules` | `schedules:read` | Signed-in user's surgeon rows |
| GET | `/api/me/staff-schedules` | `schedules:read` + OT role | Signed-in staff assignments |
| GET | `/api/me/appointments` | `schedules:read:own` | Patient portal payload |
| GET | `/api/alerts` | `alerts:read` | Non-admin scoped to self |
| POST | `/api/alerts` | `alerts:create` | Non-admin recipient forced to self |
| GET | `/api/alerts/{id}` | `alerts:read` + ownership | One alert |
| PATCH | `/api/alerts/{id}` | `alerts:update` / `update:own` + ownership | Edit |
| DELETE | `/api/alerts/{id}` | `alerts:delete` / `delete:own` + ownership | Dismiss |
| PATCH | `/api/alerts/{id}/read` | alert update + ownership | Mark read |
| PATCH | `/api/alerts/read-all` | alert update + self/admin | Mark all read |
| GET | `/api/audit` | `audit:read` | Paginated audit query |

The `/api/schedules/{id}/equipment/{equipmentId}` segment is **named**
`equipmentId` but the handler validates and uses it as the
`ScheduleEquipment` **assignment id**. Clients must pass `assignment.id`. This
was a real defect in the schedule detail screen and is now fixed there; see
chapter 13.

## Services

| Service | Main responsibilities |
| --- | --- |
| `schedule.service.ts` | Create/update validation, reference checks, conflicts, status transitions, staff/equipment/notes, audit orchestration |
| `schedule-workspace.service.ts` | Server read boundary for the workspace; role scoping and redaction |
| `alerts.service.ts` | Scoping, ownership, recipient restriction, read-state |
| `user.service.ts` | Account creation, registration, verification, approval, reset |
  * Imports `passwordResetEmail` from `src/server/email/email-templates.ts` for password reset code emails| `doctor.service.ts` | Profile creation, update, status, schedule history |
| `patient.service.ts` | Registry, clinical detail, patient portal projection |
| `department.service.ts` | Create, update, deactivate |
| `ot-room.service.ts` | Create, update, status, active flag |
| `equipment.service.ts` | Create, update, status |
| `audit.service.ts` | Audit writes |

## Repositories

Repositories own Prisma query shapes and transactions:

- projection selection (which relations and fields are returned);
- ordering and filtering;
- conditional `updateMany` for compare-and-set operations;
- audit rows inside the same transaction where the operation warrants it.

The schedule repository is the largest; it includes `findScheduleConflicts`, the
status compare-and-set, equipment claim/release and note operations.

## Error mapping

Domain services throw `Error("CODE")`. Handlers translate the codes they know:

- `SCHEDULE_NOT_FOUND`, `PATIENT_NOT_FOUND`, `EQUIPMENT_NOT_FOUND`,
  `ALERT_NOT_FOUND` → `404`;
- `OT_ROOM_SCHEDULE_CONFLICT`, `SURGEON_SCHEDULE_CONFLICT`,
  `PATIENT_SCHEDULE_CONFLICT`, `SCHEDULE_IMMUTABLE`, `SCHEDULE_STATUS_CONFLICT`,
  `INVALID_STATUS_TRANSITION`, `EQUIPMENT_UNAVAILABLE`, duplicate assignment →
  `409`;
- validation and reference-rule failures (`OT_ROOM_DEPARTMENT_MISMATCH`,
  `INVALID_TIME_RANGE`, `SURGEON_INACTIVE`, …) → `400`;
- everything else → `500` with a generic message and a server-side log line.

Database exclusion violations are mapped by constraint name in
`getScheduleConstraintConflictMessage`, which inspects the error message, code
and metadata. This covers the race where the service check passes but another
transaction commits first.

## Transactions and concurrency

- Schedule update and status change write the schedule and audit row in one
  transaction.
- Status change uses `updateMany` with `id` + expected status, detecting a
  concurrent transition and returning `SCHEDULE_STATUS_CONFLICT`.
- Patient approval uses a conditional update on role/status/verified email.
- Equipment assignment claims the item with `updateMany` on
  `status = AVAILABLE` before creating the link; release counts remaining active
  assignments before returning the item to `AVAILABLE`.
- Alert and note writes pair the mutation with an audit row in a transaction.

## Pagination, filtering, search

Only `/api/audit` implements pagination (`limit`, `offset`, with a total count).
Other list endpoints return full registers and filtering/search happens in the
browser. Alert reads accept `userId`, `isRead`, `severity` and `type` filters;
non-admin `userId` is overridden to the caller.

## API surface not exposed in the UI

- `POST /api/users` exists and is used by the account management screen.
- `DELETE /api/departments/{id}` deactivates; it is labelled as deactivation in
  the interface.
- `PATCH /api/alerts/read-all` is used by the alert centre.
- `GET /api/me/schedules` is used by the doctor dashboard.
- `POST /api/doctors` is used by the doctor directory for profile creation.

See [Known limitations](./26-Known-Limitations.md) for the few endpoints without
a dedicated screen.

## Related chapters

- [Database design](./08-Database-Design.md)
- [Validation and error handling](./18-Validation-and-Error-Handling.md)
- [Security](./19-Security.md)
