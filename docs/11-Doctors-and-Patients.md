# 11 — Doctors and Patients

## Doctors

A doctor is a `User` with `role = DOCTOR` and an optional `DoctorProfile`. The
profile carries department, specialisation and licence number. A department may
name one doctor as its head.

### Read

- `GET /api/doctors` — `doctors:read` (ADMIN, DOCTOR, OT_STAFF). Returns the
  directory projection with user identity, department and status.
- `GET /api/doctors/{id}` — same permission. Returns the profile plus the
  doctor's schedule history, ordered by date.
- `/doctors` renders `DoctorDirectory`; `/doctors/[id]` renders `DoctorDetail`.
  Both are guarded by `requirePermission("doctors:read")`.

The directory supports search by name, email, specialisation and department, and
a department filter, over the loaded set. It links each doctor to their detail
view and to their cases.

### Write

All doctor mutations require `doctors:manage` (ADMIN):

- `POST /api/doctors` creates a profile for an existing `DOCTOR` user. It rejects
  a missing user, a user who is not a doctor, and a user who already has a
  profile.
- `PATCH /api/doctors/{id}` updates department, specialisation and licence.
- `PATCH /api/doctors/{id}/status` changes the account status
  (`PENDING`, `ACTIVE`, `SUSPENDED`, `REJECTED`). A status change that removes
  `ACTIVE` invalidates existing sessions through the `sessionVersion`/status
  check in the JWT callback on the next token use.

Creating a doctor account itself (`POST /api/users` with role `DOCTOR`) is a
separate account-administration action.

### Validation and constraints

- `DoctorProfile.userId` is unique; one profile per user.
- `licenseNumber` is unique when present.
- `departmentId` is optional and `SetNull` if the department is removed.
- A department head is unique across departments (`Department.headDoctorId`
  unique).
- A schedule's surgeon must be an `ACTIVE` user with role `DOCTOR`; a profile is
  not strictly required for the schedule relation, but staff assignment as
  `SURGEON` or `ANESTHETIST` requires the profile.

## Patients

A patient has a synthetic identity record with a unique `patientCode`, name,
optional contact details, date of birth, gender and medical history. A patient
record may be linked to exactly one `PATIENT` user account.

### Read

- `GET /api/patients` — `patients:read` (ADMIN, DOCTOR). Registry projection.
- `GET /api/patients/{id}` — `patients:clinical:read` (ADMIN, DOCTOR). Clinical
  detail.
- `/patients` is guarded by `patients:read`; `/patients/[id]` by
  `patients:clinical:read`.
- OT staff have no patient register access. They see limited patient identity
  (name and patient code) only inside an assigned schedule, with contact details
  and demographics redacted.

### Write

All patient mutations require `patients:manage` (ADMIN):

- `POST /api/patients` creates a record with a client-supplied `patientCode` and
  optional account link.
- `PATCH /api/patients/{id}` updates name, contact details, date of birth,
  gender and medical history.

There is no patient delete. Patient records referenced by a schedule are
protected by `onDelete: Restrict`.

### Patient portal

A patient account does not use the registry endpoints. It uses:

- `GET /api/me/appointments` — requires `schedules:read:own`, resolves the
  patient by the authenticated user id, returns `{ id, name, patientCode,
  schedules, currentTime }` with a reduced schedule projection: procedure, date,
  start, end, status, priority, department and theatre. No clinical notes, no
  other patient's data.
- `GET /api/alerts` — scoped to the caller.
- `PATCH /api/alerts/{id}/read` and `/api/alerts/read-all` — own alerts.

Screens: `/patients/appointments` (`MyAppointments`) and
`/patients/appointments/[id]` (`AppointmentDetail`), both guarded by
`schedules:read:own`. A patient without a linked `Patient` row receives `404`
with an explicit message.

### Registration and approval

1. `/register` posts to `/api/auth/register`; a `PENDING` patient user and a
   synthetic patient record are created.
2. A verification link is emailed (requires SMTP configuration).
3. `/verify-email?token=…` marks the email verified. The account stays pending.
4. An administrator approves it from `/users` (`POST /api/users/{id}/approve`).
5. Only then can the patient sign in.

Google sign-in creates the same pending patient shape and does not bypass
approval.

### Privacy conventions for a portfolio demo

- All records are synthetic; the seed marks medical history as fictional.
- The UI labels clinical notes as restricted and hides them from OT staff.
- Patient contact data is not exposed in the OT workspace or API responses.
- The patient portal shows only the signed-in patient's appointments.
- There is no claim of regulatory compliance; see [Security](./19-Security.md).

## Permissions summary

| Operation | ADMIN | DOCTOR | OT_STAFF | PATIENT |
| --- | :-: | :-: | :-: | :-: |
| Doctor directory and detail | ✓ | ✓ | ✓ | — |
| Doctor create/update/status | ✓ | — | — | — |
| Patient registry | ✓ | ✓ | — | — |
| Patient clinical detail | ✓ | ✓ | — | — |
| Patient create/update | ✓ | — | — | — |
| Own appointments | — | — | — | ✓ |
| Approve patient account | ✓ | — | — | — |

## Known gaps

- No doctor self-service profile editing.
- No patient self-service profile editing.
- No patient merge, archive or delete.
- Doctor schedule history is loaded on the detail API but the directory itself
  does not show per-doctor workload.
- No pagination on the registries.

## Related chapters

- [Departments and operating rooms](./12-Departments-and-Operating-Rooms.md)
- [Role-based permissions](./05-Role-Based-Permissions.md)
- [Patient flows in chapter 25](./25-Data-Flows-and-Workflows.md)
