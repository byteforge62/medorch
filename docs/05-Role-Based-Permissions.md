# 05 — Role-Based Permissions

Roles are defined by the `UserRole` enum in `prisma/schema.prisma`:

| Role | Meaning |
| --- | --- |
| `ADMIN` | Administrator / theatre operations lead |
| `DOCTOR` | Doctor, including surgeons |
| `OT_STAFF` | Operating-theatre staff |
| `PATIENT` | Patient portal account |

The permission map is `ROLE_PERMISSIONS` in `src/lib/auth/permission.ts`.
`hasPermission(role, permission)` is the only function that reads it.

## Permission map

| Permission | ADMIN | DOCTOR | OT_STAFF | PATIENT |
| --- | :-: | :-: | :-: | :-: |
| `users:read` | ✓ | — | — | — |
| `users:manage` | ✓ | — | — | — |
| `departments:read` | ✓ | ✓ | ✓ | — |
| `departments:manage` | ✓ | — | — | — |
| `doctors:read` | ✓ | ✓ | ✓ | — |
| `doctors:manage` | ✓ | — | — | — |
| `otRooms:read` | ✓ | ✓ | ✓ | — |
| `otRooms:manage` | ✓ | — | — | — |
| `equipment:read` | ✓ | ✓ | ✓ | — |
| `equipment:manage` | ✓ | — | — | — |
| `schedules:read` | ✓ | ✓ | ✓ | — |
| `schedules:read:own` | — | — | — | ✓ |
| `schedules:create` | ✓ | — | — | — |
| `schedules:manage` | ✓ | ✓ | — | — |
| `schedules:staff:manage` | ✓ | — | — | — |
| `schedules:equipment:manage` | ✓ | — | — | — |
| `schedules:notes:manage` | ✓ | ✓ | — | — |
| `patients:read` | ✓ | ✓ | — | — |
| `patients:manage` | ✓ | — | — | — |
| `patients:clinical:read` | ✓ | ✓ | — | — |
| `audit:read` | ✓ | — | — | — |
| `alerts:read` | ✓ | ✓ | ✓ | ✓ |
| `alerts:manage` | ✓ | — | — | — |
| `alerts:create` | ✓ | ✓ | ✓ | — |
| `alerts:update` | ✓ | — | — | — |
| `alerts:update:own` | — | ✓ | ✓ | ✓ |
| `alerts:delete` | ✓ | — | — | — |
| `alerts:delete:own` | — | ✓ | ✓ | ✓ |

## API enforcement by operation

Each Route Handler names the permission it requires. This table reflects the
actual `authorizeApiPermission(...)` call in each file.

| Operation | Required permission | Effective roles |
| --- | --- | --- |
| `GET /api/users`, `GET /api/users/{id}` | `users:read` | ADMIN |
| `POST /api/users`, `POST /api/users/{id}/approve` | `users:manage` | ADMIN |
| `GET /api/departments`, `/api/departments/{id}` | `departments:read` | ADMIN, DOCTOR, OT_STAFF |
| `POST /api/departments`, `PATCH`/`DELETE /api/departments/{id}` | `departments:manage` | ADMIN |
| `GET /api/doctors`, `/api/doctors/{id}` | `doctors:read` | ADMIN, DOCTOR, OT_STAFF |
| `POST /api/doctors`, `PATCH /api/doctors/{id}`, `PATCH /api/doctors/{id}/status` | `doctors:manage` | ADMIN |
| `GET /api/ot-rooms`, `/api/ot-rooms/{id}` | `otRooms:read` | ADMIN, DOCTOR, OT_STAFF |
| `POST /api/ot-rooms`, `PATCH /api/ot-rooms/{id}`, `.../status`, `.../active` | `otRooms:manage` | ADMIN |
| `GET /api/equipment`, `/api/equipment/{id}` | `equipment:read` | ADMIN, DOCTOR, OT_STAFF |
| `POST /api/equipment`, `PATCH /api/equipment/{id}`, `.../status` | `equipment:manage` | ADMIN |
| `GET /api/schedules` | `schedules:read` | ADMIN, DOCTOR, OT_STAFF |
| `POST /api/schedules` | `schedules:create` | ADMIN |
| `GET /api/schedules/{id}` | `schedules:read` + OT assignment check | ADMIN, DOCTOR; OT_STAFF only if assigned |
| `PATCH /api/schedules/{id}` | `schedules:manage` | ADMIN, DOCTOR |
| `PATCH /api/schedules/{id}/status` | `schedules:manage` | ADMIN, DOCTOR |
| `GET /api/schedules/{id}/staff` | `schedules:read` + OT assignment check | ADMIN, DOCTOR; OT_STAFF only if assigned |
| `POST /api/schedules/{id}/staff`, `DELETE .../staff/{staffId}` | `schedules:staff:manage` | ADMIN |
| `GET /api/schedules/{id}/equipment` | `schedules:read` + OT assignment check | ADMIN, DOCTOR; OT_STAFF only if assigned |
| `POST /api/schedules/{id}/equipment`, `PATCH .../equipment/{assignmentId}` | `schedules:equipment:manage` | ADMIN |
| `GET`/`POST /api/schedules/{id}/notes` | `schedules:notes:manage` | ADMIN, DOCTOR |
| `PATCH`/`DELETE /api/schedules/{id}/notes/{noteId}` | `schedules:notes:manage` + author check | ADMIN, DOCTOR (author only) |
| `GET /api/me/schedules` | `schedules:read` (doctor's own rows) | ADMIN, DOCTOR, OT_STAFF (usually DOCTOR) |
| `GET /api/me/staff-schedules` | `schedules:read` + role `OT_STAFF` | OT_STAFF |
| `GET /api/me/appointments` | `schedules:read:own` | PATIENT |
| `GET /api/alerts` | `alerts:read` | All four; non-admins scoped to self |
| `POST /api/alerts` | `alerts:create` | ADMIN, DOCTOR, OT_STAFF |
| `GET /api/alerts/{id}` | `alerts:read` + ownership | All four; non-admins own only |
| `PATCH`/`DELETE /api/alerts/{id}` | `alerts:update`/`update:own`, `alerts:delete`/`delete:own` + ownership | All four; non-admins own only |
| `PATCH /api/alerts/{id}/read`, `/api/alerts/read-all` | alert update permission + ownership/self | All four |
| `GET /api/audit` | `audit:read` | ADMIN |

## Important distinctions

### `schedules:manage` is not ownership-scoped

A doctor may edit and change the status of **any** schedule. This is the current
documented policy (`docs/api-reference.md`) and the tested permission contract.
It is not an oversight, but it is broader than "own cases"; see
[Known limitations](./26-Known-Limitations.md).

### OT staff read scope

`OT_STAFF` holds `schedules:read`, but two separate mechanisms narrow it:

- the schedules workspace queries only schedules where the user has a
  `ScheduleStaff` row;
- the individual schedule, staff and equipment endpoints return `404` unless the
  user is assigned, via `canReadIndividualSchedule(role, isAssigned)`.

OT responses also redact clinical notes, all schedule notes, and patient email,
phone, date of birth and gender (`redactScheduleDetailsForOT`).

### Patient scope

Patients never use the general schedule endpoints. They hold only
`schedules:read:own` and read `/api/me/appointments`, which resolves their
`Patient` row by the authenticated user id. The response contains the patient
code, name and a reduced schedule projection — no clinical notes, no other
patients.

### Alert ownership

Alert list, read, update and delete all apply a service-level ownership check for
non-administrators. Alert creation additionally forces the recipient to the
caller unless the caller is an administrator. Hiding the recipient selector in
the UI is not what enforces this.

## Role-based interface

The sidebar (`src/components/layout/Sidebar.tsx`) filters destinations by a
`roles` array per item:

| Destination | ADMIN | DOCTOR | OT_STAFF | PATIENT |
| --- | :-: | :-: | :-: | :-: |
| Dashboard | ✓ | ✓ | ✓ | ✓ |
| Schedules | ✓ | ✓ | ✓ | — |
| Theatres | ✓ | ✓ | ✓ | — |
| Departments | ✓ | ✓ | ✓ | — |
| Patients | ✓ | ✓ | — | — |
| Doctors | ✓ | ✓ | ✓ | — |
| Equipment | ✓ | ✓ | ✓ | — |
| Alerts | ✓ | ✓ | ✓ | ✓ |
| My appointments | — | — | — | ✓ |
| Accounts | ✓ | — | — | — |
| Audit trail | ✓ | — | — | — |

The `/alerts` destination was absent from the sidebar in an earlier revision
even though every role holds `alerts:read` and the page exists. It is now listed
for all four roles. The test suite asserts the required destinations and the
forbidden ones per role.

The sidebar is a convenience, not a security boundary. A user who types a URL
still meets the page guard and, for data, the API guard.

## Permission tests

`tests/permissions.test.ts` asserts the important positive and negative cases:

- ADMIN has schedule creation, staff/equipment management and clinical reads.
- DOCTOR has `schedules:manage` and note management but not schedule creation,
  equipment management, room management or equipment management.
- OT_STAFF cannot manage notes, equipment or clinical patient data.
- PATIENT has `schedules:read:own` and not general schedule read.
- Role-restricted schedule mutations behave as the matrix says.

`tests/schedule-access.test.ts` covers status transitions, OT read scope and
redaction. `e2e/api-authorization.spec.ts` exercises the HTTP boundary with real
sessions.

## Related chapters

- [Authentication and authorization](./04-Authentication-and-Authorization.md)
- [Security](./19-Security.md)
- [Testing](./20-Testing.md)
