# 13 — Staff and Equipment

Staff and equipment are assigned from the schedule detail screen. The create
dialog does not include assignment; a case is booked first, then staffed.

## Staff assignment

### Model

`ScheduleStaff` links a `User` to a `Schedule` in a `StaffRole`:

`SURGEON`, `NURSE`, `ANESTHETIST`, `TECHNICIAN`, `OTHER`.

Unique `(scheduleId, userId, role)` means one person cannot hold the same role
twice on a case, but may hold two different roles.

### API

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/api/schedules/{id}/staff` | `schedules:read` + OT assignment |
| POST | `/api/schedules/{id}/staff` | `schedules:staff:manage` (ADMIN) |
| DELETE | `/api/schedules/{id}/staff/{staffId}` | `schedules:staff:manage` (ADMIN) |

### Validation

`assignScheduleStaffById`:

1. the schedule exists (`SCHEDULE_NOT_FOUND`);
2. the user exists (`STAFF_USER_NOT_FOUND`);
3. the user is `ACTIVE` (`STAFF_USER_INACTIVE`);
4. role compatibility:
   - `SURGEON` and `ANESTHETIST` require `role = DOCTOR` **and** an existing
     doctor profile (`STAFF_ROLE_MISMATCH`);
   - `NURSE`, `TECHNICIAN` and `OTHER` require `role = OT_STAFF`
     (`STAFF_ROLE_MISMATCH`).

Consequences: an administrator account cannot be assigned as theatre staff; a
doctor cannot be assigned as a nurse; a doctor without a profile cannot be
assigned as surgeon or anaesthetist.

Duplicate assignment is rejected by the unique constraint; the route maps Prisma
`P2002` to `409` with "This user is already assigned to the schedule with this
role."

The assignment and its audit record are written in one transaction.

### Read scope

OT staff may read the staff list only for a schedule they are assigned to.
The endpoint performs `isScheduleAssignedToUser` and returns `404` otherwise, so
it does not reveal whether an unassigned case exists.

`findScheduleStaff` returns the assignment with the user's id, name, email,
account role and status. The schedule detail screen shows name, role and email.

### UI

The detail screen's "Theatre team" section:

- lists current assignments with a remove action for administrators;
- offers an assign control (staff select + role select) to administrators;
- filters the select to active users not already on the case (by user id);
- calls `POST`/`DELETE` and refreshes the schedule.

The removal endpoint is keyed by `ScheduleStaff.id`.

### Staff conflict detection

There is **no** staff overlap constraint in the database or the booking service.
A staff member can be assigned to two overlapping cases through the API. The
workspace's derived conflict panel reports this as a warning using the loaded
week, but nothing blocks it. This is a deliberate current limitation; see
[Known limitations](./26-Known-Limitations.md).

## Equipment assignment

### Model

`ScheduleEquipment` links an `Equipment` item to a `Schedule`, with
`assignedAt` and nullable `releasedAt`. Unique `(scheduleId, equipmentId)` means
an item can be attached to a case once; after release it may be assigned again.

### API

| Method | Path | Permission |
| --- | --- | --- |
| GET | `/api/schedules/{id}/equipment` | `schedules:read` + OT assignment |
| POST | `/api/schedules/{id}/equipment` | `schedules:equipment:manage` (ADMIN) |
| PATCH | `/api/schedules/{id}/equipment/{assignmentId}` | `schedules:equipment:manage` (ADMIN) |

The path segment is historically named `equipmentId`, but the handler validates
it as an id and passes it to `releaseScheduleEquipmentById` as the
`ScheduleEquipment` **assignment id**. The correct value is `assignment.id`.

### Assignment behaviour

`assignScheduleEquipmentById`:

1. schedule exists;
2. equipment exists;
3. `equipment.status === "AVAILABLE"`, otherwise
   `EQUIPMENT_UNAVAILABLE` (`409`);
4. claim the item with a conditional `updateMany` on
   `{ id, status: "AVAILABLE" }` → `IN_USE`, then create the link and audit row
   in the same transaction.

This is a global claim, not a per-interval one. Once assigned, an item is
`IN_USE` and cannot be assigned to any other case until released, even if the
booked windows do not overlap.

### Release behaviour

`releaseScheduleEquipment`:

1. load the assignment; require it to belong to the schedule
   (`EQUIPMENT_ASSIGNMENT_NOT_FOUND`);
2. reject an already released assignment (`EQUIPMENT_ALREADY_RELEASED`, `409`);
3. set `releasedAt` with a conditional `updateMany` on `releasedAt: null`;
4. count remaining active assignments for that equipment;
5. if none remain and the item is `IN_USE`, set it back to `AVAILABLE`;
6. write the audit row, in the same transaction.

### UI and the fixed defect

The detail screen lists equipment with category, serial number and
assigned/released timestamps, and shows "Release" for active assignments to
administrators.

Earlier, the release action passed `assignment.equipmentId` to the endpoint,
which expects the assignment id. Both are UUIDs, so the request compiled and
sent but always answered `404`. The screen now passes `assignment.id`. This was
the only broken assignment workflow found in the audit.

### Equipment conflict detection

There is no interval conflict check. The global `IN_USE` claim acts as a coarse
lock:

- safe against two simultaneous claims (conditional update in a transaction);
- conservative — an item is unavailable for every case once claimed;
- released items do not check whether a future case also needs them.

The workspace's derived panel reports unreleased equipment on overlapping cases
as a warning when such data exists.

## Permissions summary

| Operation | ADMIN | DOCTOR | OT_STAFF |
| --- | :-: | :-: | :-: |
| Read staff/equipment for an assigned case | ✓ | ✓ | ✓ (assigned only) |
| Assign/remove staff | ✓ | — | — |
| Assign/release equipment | ✓ | — | — |

The workspace capabilities mirror this: staff and equipment controls are ADMIN
only; doctors can edit the case but not its allocations.

## Related chapters

- [Schedule management](./10-Schedule-Management.md)
- [Scheduling engine](./09-Scheduling-Engine.md)
- [Known limitations](./26-Known-Limitations.md)
