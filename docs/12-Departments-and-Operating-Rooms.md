# 12 — Departments and Operating Rooms

## Departments

A department groups doctors, theatres, equipment and schedules. It has a unique
name, optional description, optional head doctor and an active flag.

### API

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/api/departments` | `departments:read` |
| POST | `/api/departments` | `departments:manage` |
| GET | `/api/departments/{id}` | `departments:read` |
| PATCH | `/api/departments/{id}` | `departments:manage` |
| DELETE | `/api/departments/{id}` | `departments:manage` |

The list projection includes the head doctor (with user identity),
`doctors` for the detail projection, and counts of doctors, theatres, equipment
and schedules.

### Behaviour

- Creating or updating with a duplicate name returns `409`.
- `DELETE` is a **deactivation**: it sets `isActive = false`, writes an audit
  record, and returns the department. It returns `409` if the department is
  already inactive. It never hard-deletes, because theatres and schedules
  restrict deletion.
- Inactive departments remain readable and remain attached to historical
  schedules, but cannot be used for a new booking (`DEPARTMENT_INACTIVE`).
- A doctor can head at most one department and a department has at most one
  head (`headDoctorId` is unique). Deleting the profile sets the head to null.
- The department page (`/departments`) is guarded by `departments:read`; write
  controls are shown only to ADMIN and the API enforces it.

### Operational meaning

A schedule's theatre must belong to the schedule's department
(`OT_ROOM_DEPARTMENT_MISMATCH`). This keeps a cardiac case out of a
neurosurgical theatre. Changing only the theatre on an existing schedule is
therefore constrained by the schedule's department; to move a case across
departments, change the department and theatre together.

## Operating rooms (theatres)

An `OTRoom` belongs to one department and has a unique code, a name, optional
capacity, a status and an active flag.

### Status values

| Status | Meaning | Can a new case be booked? |
| --- | --- | --- |
| `AVAILABLE` | In service | Yes |
| `OCCUPIED` | Currently in use | Yes by the current rules (status is descriptive; conflicts are time-based) |
| `MAINTENANCE` | Out of service | No (`OT_ROOM_MAINTENANCE`) |
| `DISABLED` | Decommissioned | No (`OT_ROOM_DISABLED`) |

An inactive theatre (`isActive = false`) cannot be booked
(`OT_ROOM_INACTIVE`). The seed includes a maintenance theatre and a disabled,
inactive reserve theatre to exercise these paths.

`OCCUPIED` does not itself reject a booking; overlap detection uses the schedule
interval. A stale `OCCUPIED` flag therefore cannot block a future case, and a
mis-set flag cannot admit an overlapping one.

### API

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/api/ot-rooms` | `otRooms:read` |
| POST | `/api/ot-rooms` | `otRooms:manage` |
| GET | `/api/ot-rooms/{id}` | `otRooms:read` |
| PATCH | `/api/ot-rooms/{id}` | `otRooms:manage` |
| PATCH | `/api/ot-rooms/{id}/status` | `otRooms:manage` |
| PATCH | `/api/ot-rooms/{id}/active` | `otRooms:manage` |

Read access is granted to ADMIN, DOCTOR and OT_STAFF, matching the page guard on
`/ot-rooms`. Mutations are ADMIN-only.

### Register and management

`/ot-rooms` renders `OTRoomManagement`:

- register of theatres with code, name, department, capacity, status and active
  flag;
- search and filters over the loaded set;
- status change and active toggle for administrators;
- creation and editing through a drawer;
- links into related schedules where the screen exposes them.

The status and active endpoints are separate from the general update so each
change has a clear audit description ("status changed to X", "active state
changed to Y").

### Availability in the product

There is no stored "available now" computation. Availability is a combination
of:

- the theatre's `status` and `isActive`;
- whether the current interval overlaps an open case (from the schedule
  register);
- the workspace's derived readiness warnings.

The doctor and OT dashboards do not invent a utilisation percentage. The
administrator dashboard shows counts of theatres by recorded status and the
theatre operations board shows today's cases per room.

### Constraints

- `OTRoom.code` is unique.
- `departmentId` is required and `Restrict` on delete; a department with theatres
  cannot be deleted.
- Deleting a theatre with schedule history is restricted; disable it instead.

## Relationships at a glance

```text
Department 1 ── * DoctorProfile
Department 1 ── 0..1 head DoctorProfile
Department 1 ── * OTRoom
Department 1 ── * Equipment
Department 1 ── * Schedule
```

## Known gaps

- No theatre closure periods or maintenance windows; maintenance is a single
  status flag, not a calendar.
- No room attribute model beyond capacity.
- No per-room utilisation chart.
- No department hierarchy (a department cannot have a parent department).

## Related chapters

- [Doctors and patients](./11-Doctors-and-Patients.md)
- [Scheduling engine](./09-Scheduling-Engine.md)
- [UI/UX and design system](./17-UI-UX-and-Design-System.md)
