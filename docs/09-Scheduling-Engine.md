# 09 — Scheduling Engine

The scheduling engine is the most safety-sensitive part of MedOrch. It has two
layers that must both be preserved:

1. **Service rules** in `src/server/services/schedule.service.ts`, which produce
   readable domain errors.
2. **PostgreSQL exclusion constraints**, which make overlapping open bookings
   impossible even when two requests race.

## What a schedule is

A schedule row records:

- `patientId`, `departmentId`, `otRoomId`, `surgeonId`, `createdById`;
- `procedure` (1–200 characters, trimmed);
- `scheduledDate` (calendar key, UTC midnight);
- `startTime` and `endTime` (absolute instants);
- `status`, `priority`, `clinicalNotes`.

The authoritative interval for conflicts is `[startTime, endTime)` — half-open.
A case ending at 11:00 and another starting at 11:00 do **not** overlap.

## Creation path

`POST /api/schedules`:

1. `authorizeApiPermission("schedules:create")` — ADMIN only.
2. Parse JSON, then `createScheduleSchema`:
   - UUID for patient, department, theatre and surgeon;
   - trimmed procedure 1–200;
   - `scheduledDate` as `YYYY-MM-DD`;
   - coercible dates for start and end;
   - optional priority enum;
   - optional clinical notes up to 5,000 characters;
   - `endTime > startTime`.
3. `createScheduleWithValidation(data, actorUserId)`:
   - patient exists;
   - department exists and is active;
   - theatre exists, is active, belongs to the department, is not
     `MAINTENANCE` and not `DISABLED`;
   - surgeon exists, has role `DOCTOR`, and is `ACTIVE`;
   - `endTime > startTime` (defence in depth);
   - query open overlapping schedules for the same patient, theatre or surgeon;
   - throw a specific conflict code, in the order room → surgeon → patient;
   - create the row;
   - write a `CREATE` audit record.

```mermaid
flowchart TD
    A["POST /api/schedules"] --> B{"ADMIN?"}
    B -- no --> B1["403"]
    B -- yes --> C{"Zod valid?"}
    C -- no --> C1["400 + field details"]
    C -- yes --> D{"Patient exists?"}
    D -- no --> D1["404"]
    D -- yes --> E{"Department active?"}
    E -- no --> E1["400"]
    E -- yes --> F{"Theatre active,<br/>same department,<br/>not maintenance/disabled?"}
    F -- no --> F1["400"]
    F -- yes --> G{"Surgeon is an<br/>active doctor?"}
    G -- no --> G1["400"]
    G -- yes --> H["Query open overlaps"]
    H --> I{"Room overlap?"}
    I -- yes --> I1["409 theatre conflict"]
    I -- no --> J{"Surgeon overlap?"}
    J -- yes --> J1["409 surgeon conflict"]
    J -- no --> K{"Patient overlap?"}
    K -- yes --> K1["409 patient conflict"]
    K -- no --> L["Create + audit"]
    L --> M["200"]
    L -. race .-> N{"Database exclusion"}
    N -- violation --> O["409 via constraint mapping"]
```

## Conflict query

```ts
status: { notIn: ["CANCELLED", "COMPLETED"] },
startTime: { lt: requestedEnd },
endTime:   { gt: requestedStart },
OR: [
  { otRoomId }, { surgeonId }, { patientId }
]
```

This is the standard half-open overlap predicate. It excludes exactly the two
terminal states that should not block a resource, as the product rules require.

## Update path

`PATCH /api/schedules/{id}`:

1. `schedules:manage` — ADMIN or DOCTOR.
2. Zod `updateScheduleSchema`, all fields optional, with a conditional
   `endTime > startTime` refinement when both are supplied.
3. `updateScheduleWithValidation` loads the existing row and refuses to edit a
   `COMPLETED` or `CANCELLED` case (`SCHEDULE_IMMUTABLE`, `409`).
4. Effective values are the supplied field or the existing one.
5. The same reference rules run: patient, active department, theatre in that
   department and usable, active doctor surgeon, valid range.
6. The conflict query re-runs with `excludeScheduleId` so the case does not
   conflict with itself.
7. The update and audit row are written in a transaction.

Changing only the procedure, priority or notes still re-validates all references
and timing. Changing the theatre without changing the department will fail
`OT_ROOM_DEPARTMENT_MISMATCH`, which is intended: a theatre belongs to one
department.

## Status transition graph

Defined in `src/server/auth/schedule-access.ts`:

```text
SCHEDULED   → CONFIRMED, CANCELLED
CONFIRMED   → IN_PROGRESS, DELAYED, CANCELLED
IN_PROGRESS → COMPLETED, DELAYED
DELAYED     → CONFIRMED, IN_PROGRESS, CANCELLED
COMPLETED   → (terminal)
CANCELLED   → (terminal)
```

`updateScheduleStatusById` loads the current status, checks the graph, then calls
the repository's compare-and-set update. The repository:

- `updateMany({ where: { id, status: expectedStatus }, data: { status } })`;
- if no row changed, distinguishes `SCHEDULE_NOT_FOUND` from
  `SCHEDULE_STATUS_CONFLICT` (a concurrent transition);
- reads back the updated row;
- writes an audit action: `COMPLETE` for completion, `CANCEL` for cancellation,
  otherwise `UPDATE`.

The status API maps an invalid transition to `409`, a concurrent change to `409`
with "refresh and retry", and a missing schedule to `404`.

## Cancelled and completed cases

- They are excluded from conflict detection by the query and by the database
  constraint predicate.
- They cannot be edited (`SCHEDULE_IMMUTABLE`).
- They have no outgoing status transitions.
- Staff and equipment rows remain attached; equipment release is a separate
  action and is not automatic on completion or cancellation.

## Adjacent cases

Because the interval is `[)`, `09:00–11:00` and `11:00–12:00` are valid for the
same theatre, surgeon or patient. `tests/unit/operational-status.test.ts` and
`tests/schedule-constraints.test.ts` assert this boundary.

## Database enforcement

```sql
EXCLUDE USING gist (
  "otRoomId" WITH =,
  (tsrange("startTime", "endTime", '[)')) WITH &&
) WHERE ("status" NOT IN ('CANCELLED', 'COMPLETED'))
```

Two more constraints cover `surgeonId` and `patientId`. The three are the last
line of defence:

- the pre-check can pass for two concurrent transactions;
- both attempt to insert;
- PostgreSQL detects the exclusion violation for the second;
- `getScheduleConstraintConflictMessage` inspects the error and map the
  constraint name to a readable `409`.

The mapper also recognises SQLSTATE `23P01` and the phrase "exclusion
constraint" as a generic conflict fallback.

## Duplicate submissions

There is no idempotency key. Two identical successful requests produce two
schedules if their intervals do not overlap. A double-clicked submit is normally
prevented by the disabled in-flight state in `ScheduleForm`, but the server does
not deduplicate identical payloads. This is documented as a limitation, not
claimed as solved.

## Staff and equipment in the engine

- Staff assignments do not participate in room/surgeon/patient exclusion. A
  nurse can be assigned to two overlapping cases; the UI's derived conflict panel
  reports double allocation as an advisory warning.
- Equipment assignment claims a globally `AVAILABLE` item inside a transaction,
  so the same item cannot be claimed by two cases at once. It is therefore
  stricter than an interval check: an item is unavailable until explicitly
  released, not merely for the booked window.
- Neither staff nor equipment overlaps are database-enforced intervals.

## Time zone and date boundaries

- `scheduledDate` is stored at UTC midnight from a date-only string.
- `startTime` and `endTime` come from the browser's date/time controls and are
  absolute instants.
- The service does not assert that the calendar portion of `startTime` equals
  `scheduledDate`. A direct API caller can therefore create a row whose stored
  calendar key disagrees with the interval. The UI keeps them consistent. This
  is a documented gap rather than a hidden guarantee.
- Week queries pad by one day on each side to avoid clipping cases at the local
  week boundary.

## What must not be weakened

Any change to scheduling must preserve these tested behaviours:

- room, surgeon and patient overlap rejection;
- adjacent bookings allowed;
- cancelled and completed bookings do not block;
- invalid ranges rejected;
- completed/cancelled schedules immutable;
- invalid status transitions rejected;
- concurrent status changes detected;
- OT staff schedule scoping and redaction.

`npm run test:schedule-constraints` and `npm run test:integration` are the
relevant suites. They require a PostgreSQL test database.

## Related chapters

- [Database design](./08-Database-Design.md)
- [Schedule management](./10-Schedule-Management.md)
- [Testing](./20-Testing.md)
- [Known limitations](./26-Known-Limitations.md)
