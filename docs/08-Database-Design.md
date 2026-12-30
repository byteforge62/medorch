# 08 — Database Design

## Overview

PostgreSQL 17. Prisma 7 with the `prisma-client` generator and the
`@prisma/adapter-pg` driver adapter. The datasource has no inline URL; the
connection string is supplied by `prisma.config.ts` / `DATABASE_URL` at runtime.

The schema has 15 models and 10 enums. Identifiers are `uuid()` strings unless
noted.

## Entity-relationship diagram

```mermaid
erDiagram
    User ||--o| DoctorProfile : "has"
    User ||--o| Patient : "linked account"
    Department ||--o{ DoctorProfile : "doctors"
    Department ||--o| DoctorProfile : "head doctor"
    Department ||--o{ OTRoom : "theatres"
    Department ||--o{ Equipment : "owns"
    Department ||--o{ Schedule : "hosts"
    Patient ||--o{ Schedule : "undergoes"
    OTRoom ||--o{ Schedule : "booked in"
    User ||--o{ Schedule : "surgeon"
    User ||--o{ Schedule : "created"
    Schedule ||--o{ ScheduleStaff : "team"
    User ||--o{ ScheduleStaff : "assigned"
    Schedule ||--o{ ScheduleEquipment : "uses"
    Equipment ||--o{ ScheduleEquipment : "assigned"
    Schedule ||--o{ ScheduleNote : "notes"
    User ||--o{ ScheduleNote : "author"
    User ||--o{ Alert : "recipient"
    Schedule ||--o{ Alert : "about"
    User ||--o{ AuditLog : "actor"
    User ||--o{ EmailVerificationToken : "tokens"
    User ||--o{ PasswordResetToken : "tokens"
```

## Enums

| Enum | Values |
| --- | --- |
| `UserRole` | `ADMIN`, `DOCTOR`, `OT_STAFF`, `PATIENT` |
| `UserStatus` | `PENDING`, `ACTIVE`, `SUSPENDED`, `REJECTED` |
| `OTRoomStatus` | `AVAILABLE`, `OCCUPIED`, `MAINTENANCE`, `DISABLED` |
| `EquipmentStatus` | `AVAILABLE`, `IN_USE`, `MAINTENANCE`, `RETIRED` |
| `ScheduleStatus` | `SCHEDULED`, `CONFIRMED`, `IN_PROGRESS`, `COMPLETED`, `CANCELLED`, `DELAYED` |
| `SchedulePriority` | `ELECTIVE`, `URGENT`, `EMERGENCY` |
| `StaffRole` | `SURGEON`, `NURSE`, `ANESTHETIST`, `TECHNICIAN`, `OTHER` |
| `AlertType` | `SCHEDULE`, `RESOURCE`, `SYSTEM`, `MAINTENANCE` |
| `AlertSeverity` | `INFO`, `WARNING`, `CRITICAL` |
| `AuditAction` | `CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `LOGOUT`, `APPROVE`, `REJECT`, `CANCEL`, `COMPLETE` |

## Models

### User

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK, uuid |
| `email` | String | unique |
| `passwordHash` | String | bcrypt |
| `name` | String | required |
| `phone` | String? | optional |
| `role` | UserRole | default `PATIENT` |
| `status` | UserStatus | default `PENDING` |
| `approvedAt` | DateTime? | set on approval |
| `emailVerifiedAt` | DateTime? | patient sign-in requires it |
| `sessionVersion` | Int | default 0; increment revokes sessions |
| `createdAt`, `updatedAt` | DateTime | |

Relations: optional doctor profile and patient record; created schedules;
surgeon schedules; staff assignments; notes; alerts; audit logs; verification
and reset tokens. Indexes on `role`, `status`, `createdAt`.

### DoctorProfile

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `userId` | String | unique, FK → User, cascade |
| `departmentId` | String? | FK → Department, `SetNull` |
| `specialization` | String? | |
| `licenseNumber` | String? | unique |

Also the inverse side of `Department.headDoctorId`. Index on `departmentId`.

### Patient

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `patientCode` | String | unique, synthetic code such as `DEMO-P-001` |
| `userId` | String? | unique, FK → User, `SetNull` |
| `name` | String | |
| `email`, `phone`, `gender`, `medicalHistory` | String? | |
| `dateOfBirth` | DateTime? | |

Indexes on `name` and `phone`. A patient record can exist without an account.

### Department

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `name` | String | unique |
| `description` | String? | |
| `headDoctorId` | String? | unique, FK → DoctorProfile, `SetNull` |
| `isActive` | Boolean | default true |

Relations: doctors, head doctor, theatres, equipment, schedules. Index on
`isActive`. Deactivation is the supported removal; schedules and theatres
restrict deletion.

### OTRoom

| Field | Type | Notes |
| --- | --- | --- |
| `id`, `name` | String | |
| `code` | String | unique |
| `departmentId` | String | FK → Department, `Restrict` |
| `capacity` | Int? | |
| `status` | OTRoomStatus | default `AVAILABLE` |
| `isActive` | Boolean | default true |

Indexes on department, status and active flag.

### Equipment

| Field | Type | Notes |
| --- | --- | --- |
| `id`, `name`, `category` | String | |
| `serialNumber` | String? | unique |
| `status` | EquipmentStatus | default `AVAILABLE` |
| `departmentId` | String? | FK → Department, `SetNull` |
| `maintenanceDueAt` | DateTime? | |

Indexes on category, status, department and maintenance date.

### Schedule

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `patientId` | String | FK → Patient, `Restrict` |
| `departmentId` | String | FK → Department, `Restrict` |
| `otRoomId` | String | FK → OTRoom, `Restrict` |
| `surgeonId` | String | FK → User, `Restrict` |
| `createdById` | String | FK → User, `Restrict` |
| `procedure` | String | 1–200 characters |
| `scheduledDate` | DateTime | calendar date, stored at UTC midnight by the API schema |
| `startTime`, `endTime` | DateTime | half-open interval `[start, end)` |
| `status` | ScheduleStatus | default `SCHEDULED` |
| `priority` | SchedulePriority | default `ELECTIVE` |
| `clinicalNotes` | String? | up to 5,000 characters |

Indexes on patient, department, theatre, surgeon, creator, date, time range,
status and priority.

Database constraints (migration `20261010224215_schedule_overlap_constraints`):

```sql
CREATE EXTENSION IF NOT EXISTS btree_gist;

ALTER TABLE "Schedule" ADD CONSTRAINT "Schedule_no_room_overlap"
EXCLUDE USING gist (
  "otRoomId" WITH =,
  (tsrange("startTime", "endTime", '[)')) WITH &&
) WHERE ("status" NOT IN ('CANCELLED', 'COMPLETED'));

-- same shape for Schedule_no_surgeon_overlap (surgeonId)
-- and Schedule_no_patient_overlap (patientId)
```

Consequences:

- overlapping room, surgeon or patient bookings are impossible for open states;
- adjacent bookings that only touch at a boundary are allowed (`[)`);
- cancelled and completed cases do not block new bookings;
- the database is the final arbiter under concurrency, even if the service check
  races.

### ScheduleStaff

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `scheduleId` | String | FK → Schedule, cascade |
| `userId` | String | FK → User, `Restrict` |
| `role` | StaffRole | |
| `assignedAt` | DateTime | default now |

Unique `(scheduleId, userId, role)`; indexes on schedule and user. The same user
may hold two different roles on one case, but not the same role twice.

### ScheduleEquipment

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `scheduleId` | String | FK → Schedule, cascade |
| `equipmentId` | String | FK → Equipment, `Restrict` |
| `assignedAt` | DateTime | default now |
| `releasedAt` | DateTime? | null while active |

Unique `(scheduleId, equipmentId)`; indexes on schedule and equipment. An item
can be assigned to a case only once; it may be reassigned after release.

### ScheduleNote

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `scheduleId` | String | FK → Schedule, cascade |
| `authorId` | String | FK → User, `Restrict` |
| `content` | String | 1–5,000 characters |
| `createdAt`, `updatedAt` | DateTime | |

Indexes on schedule and author. Notes are returned newest first.

### Alert

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `userId` | String | FK → User, cascade (recipient) |
| `scheduleId` | String? | FK → Schedule, cascade (optional link) |
| `type` | AlertType | |
| `title` | String | 1–200 characters |
| `message` | String | 1–1,000 characters |
| `severity` | AlertSeverity | default `INFO` |
| `isRead` | Boolean | default false |
| `readAt` | DateTime? | |
| `createdAt` | DateTime | default now |

Indexes on `(userId, isRead)`, schedule, severity and creation time.

### AuditLog

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK |
| `userId` | String? | FK → User, `SetNull`; null for system actions |
| `action` | AuditAction | |
| `entity` | String | model name |
| `entityId` | String | affected id |
| `description` | String? | human-readable |
| `metadata` | Json? | structured context |
| `createdAt` | DateTime | default now |

Indexes on user, `(entity, entityId)`, action and creation time.

### EmailVerificationToken / PasswordResetToken

`PasswordResetToken.tokenHash` now stores a bcrypt hash of the 6-digit reset code
and is matched together with the user's email address. Both models store
`tokenHash` (unique), `userId`, `expiresAt`, `createdAt`, and cascade
with the user. Only hashes are persisted; the raw token exists only in the
outbound link.

### VerificationEmailRequest

| Field | Type | Notes |
| --- | --- | --- |
| `id` | String | PK, `cuid()` |
| `emailHash`, `ipHash` | String | SHA-256 |
| `purpose` | String | default `EMAIL_VERIFICATION`; also `PASSWORD_RESET`, `LOGIN_ATTEMPT` |
| `createdAt` | DateTime | default now |

Indexes on `(purpose, emailHash, createdAt)` and `(purpose, ipHash, createdAt)`.
Rows older than 24 hours are deleted opportunistically during rate-limit checks.

## Migration history

| Migration | Purpose |
| --- | --- |
| `20260926140643_init` | All core tables, enums, indexes and foreign keys |
| `20260926144114_add_audit_logging` | `AuditLog` table |
| `20261010224215_schedule_overlap_constraints` | `btree_gist` plus three exclusion constraints |
| `20261014065831_add_email_verification_tokens` | Verification tokens |
| `20261014071134_add_user_email_verified_at` | `User.emailVerifiedAt` |
| `20261014195231_add_verification_email_rate_limit` | Rate-limit request table |
| `20261015154412_add_password_reset_tokens` | Reset tokens |
| `20261015165347_add_verification_rate_limit_purpose` | Purpose column for shared throttling |
| `20261016055322_add_user_session_version` | Session invalidation counter |

## Referential behaviour

- Deleting a user cascades doctor profile, alert, and token rows, but schedule
  and staff references restrict deletion — a user with history cannot be removed.
- Deleting a schedule cascades staff, equipment links, notes and alerts.
- Deleting a department is restricted while theatres or schedules reference it;
  the API deactivates instead.
- Deleting equipment is restricted while assignment history exists.

## Time handling

- `scheduledDate` is a calendar key. The API schema accepts `YYYY-MM-DD` and
  transforms it to `T00:00:00.000Z`.
- `startTime` and `endTime` are absolute instants sent by the client as ISO
  strings.
- The workspace pads week queries by one day on each side so local timezone
  offsets cannot clip a boundary case.
- Server rendering formats times with `Intl.DateTimeFormat` in `en-IN`, which
  uses the server's local timezone. See [Known limitations](./26-Known-Limitations.md)
  for the implication on deployments with a different timezone.

## Connections and pooling

The application reaches PostgreSQL through Prisma 7's `@prisma/adapter-pg`, which
wraps the `pg` driver. `src/server/db/prisma.ts` creates the client once and
reuses it via `globalThis` in development; `src/server/db/pool.ts` sizes the
underlying pool.

Serverless deployments multiply pools: each warm instance has its own. The
resolve there is to keep the pool small per instance and let the database-side
pooler multiplex. `resolvePoolSettings()` therefore reads the connection string
and chooses a ceiling:

| Endpoint | Detected by | Pool size |
| --- | --- | --- |
| Pooled (Neon `-pooler`, PgBouncer on 6543) | `-pooler` in the host, or port 6543 | 10 (the pg default) |
| Direct | anything else | 1, so an instance cannot claim more than one database connection |

`DATABASE_POOL_MAX` overrides the choice. `connectionTimeoutMillis` is 10s so a
saturated pool fails the request instead of hanging until the function is killed,
and `idleTimeoutMillis` is 10s so idle instances release their connections
between bursts.

Migrations need the **direct** endpoint: `prisma migrate` takes advisory locks
and issues DDL that a transaction-mode pooler does not reliably support. Prisma
7's config exposes a single datasource URL, so `prisma.config.ts` uses `DIRECT_URL`
when it is set and falls back to `DATABASE_URL`, while the application always
reads `DATABASE_URL` (which can stay pooled). The adapter does not enable named
prepared statements, so transaction-mode pooling is safe at runtime.

## Related chapters

- [Scheduling engine](./09-Scheduling-Engine.md)
- [Testing](./20-Testing.md)
- [Docker and database setup](./23-Docker-and-Database-Setup.md)
