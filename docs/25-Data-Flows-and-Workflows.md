# 25 — Data Flows and Workflows

## Sign-in

```mermaid
sequenceDiagram
    participant U as User
    participant L as /login
    participant A as Auth.js
    participant DB as PostgreSQL

    U->>L: email + password
    L->>A: POST /api/auth/callback/credentials
    A->>DB: find user by email
    A->>A: verify bcrypt hash
    A->>DB: count recent LOGIN_ATTEMPT rows
    alt invalid or throttled
        A->>DB: record LOGIN_ATTEMPT
        A-->>L: generic failure
    else patient unverified
        A-->>L: email_not_verified
    else not ACTIVE
        A-->>L: account_pending_approval
    else valid
        A->>A: JWT with id, role, status, sessionVersion
        A->>DB: audit LOGIN
        A-->>L: session cookie
        L->>U: /dashboard
    end
```

## Patient registration and approval

```mermaid
flowchart LR
    R["/register"] --> API["POST /api/auth/register"]
    API --> U["User PENDING + Patient + token hash"]
    U --> M["Email with raw token"]
    M --> V["/verify-email?token=…"]
    V --> API2["POST /api/auth/verify-email"]
    API2 --> E["emailVerifiedAt set"]
    E --> ADM["Admin /users → approve"]
    ADM --> ACT["status ACTIVE, approvedAt set"]
    ACT --> LOGIN["Patient can sign in"]
```

## Schedule creation

```mermaid
sequenceDiagram
    participant A as Admin
    participant F as ScheduleForm
    participant R as POST /api/schedules
    participant S as schedule.service
    participant DB as PostgreSQL

    A->>F: fill procedure, patient, team, theatre, time
    F->>R: JSON payload
    R->>R: authorize schedules:create
    R->>R: Zod createScheduleSchema
    R->>S: createScheduleWithValidation
    S->>DB: patient, department, theatre, surgeon lookups
    S->>DB: overlap query for room/surgeon/patient
    alt conflict
        S-->>R: domain code
        R-->>F: 409 specific message
        F-->>A: error shown, values preserved
    else valid
        S->>DB: INSERT Schedule
        S->>DB: INSERT AuditLog
        R-->>F: 200 schedule
        F-->>A: dialog closes, workspace refreshes
    end
```

## Conflict rejection at the database

```mermaid
sequenceDiagram
    participant T1 as Transaction A
    participant T2 as Transaction B
    participant DB as PostgreSQL

    T1->>DB: pre-check finds no overlap
    T2->>DB: pre-check finds no overlap
    T1->>DB: INSERT (09:00–11:00, Room 1)
    DB-->>T1: committed
    T2->>DB: INSERT (10:00–12:00, Room 1)
    DB-->>T2: 23P01 exclusion violation
    T2->>T2: map Schedule_no_room_overlap
    T2-->>T2: 409 "theatre already booked"
```

## Schedule update

```mermaid
flowchart TD
    P["PATCH /api/schedules/:id"] --> AU["authorize schedules:manage"]
    AU --> V["Zod updateScheduleSchema"]
    V --> L["load existing schedule"]
    L --> T{"COMPLETED or CANCELLED?"}
    T -- yes --> X["409 SCHEDULE_IMMUTABLE"]
    T -- no --> M["merge supplied + existing values"]
    M --> R["validate references and range"]
    R --> C["conflict query excluding this id"]
    C -->|conflict| CF["409 specific conflict"]
    C -->|clear| TX["transaction: update + audit"]
    TX --> OK["200 schedule"]
```

## Status change

```mermaid
flowchart LR
    A["PATCH /api/schedules/:id/status"] --> P["schedules:manage"]
    P --> G{"transition in graph?"}
    G -- no --> I["409 invalid transition"]
    G -- yes --> CAS["updateMany id + expectedStatus"]
    CAS -->|count 0| C["409 concurrent change or 404"]
    CAS -->|count 1| AU["audit COMPLETE/CANCEL/UPDATE"]
    AU --> R["200 updated schedule"]
```

## Staff assignment

```mermaid
flowchart TD
    A["POST /api/schedules/:id/staff"] --> P["schedules:staff:manage (ADMIN)"]
    P --> S["schedule exists?"]
    S --> U["user exists and ACTIVE?"]
    U --> R{"role compatible?"}
    R -- SURGEON/ANESTHETIST --> D["must be DOCTOR with profile"]
    R -- NURSE/TECHNICIAN/OTHER --> O["must be OT_STAFF"]
    D --> C["create assignment + audit"]
    O --> C
    C --> OK["200"]
    C -. unique violation .-> DUP["409 already assigned"]
```

## Equipment assignment and release

```mermaid
flowchart TD
    A["POST /api/schedules/:id/equipment"] --> P["schedules:equipment:manage (ADMIN)"]
    P --> E["equipment exists?"]
    E --> AV{"status AVAILABLE?"}
    AV -- no --> U["409 unavailable"]
    AV -- yes --> CL["transaction: claim updateMany AVAILABLE→IN_USE"]
    CL --> L["create assignment + audit"]
    L --> OK["200"]

    R["PATCH /api/schedules/:id/equipment/:assignmentId"] --> RP["schedules:equipment:manage"]
    RP --> F["find assignment for this schedule"]
    F --> AL{"already released?"}
    AL -- yes --> AR["409"]
    AL -- no --> SET["set releasedAt + audit"]
    SET --> CNT{"other active assignments?"}
    CNT -- none --> FREE["equipment AVAILABLE"]
    CNT -- some --> KEEP["leave IN_USE"]
```

## Note lifecycle

```mermaid
flowchart LR
    C["POST notes (ADMIN/DOCTOR)"] --> DB["ScheduleNote + audit"]
    DB --> L["GET notes (ADMIN/DOCTOR)"]
    L --> E["author edits own note"]
    E --> DB2["UPDATE + audit"]
    L --> D["author deletes own note"]
    D --> DB3["DELETE + audit"]
```

## Alert lifecycle

```mermaid
flowchart LR
    N["No automatic generation"] --> M["Manual create"]
    M --> R{"admin?"}
    R -- yes --> ANY["recipient = chosen user"]
    R -- no --> SELF["recipient forced to caller"]
    ANY --> DB["Alert + audit"]
    SELF --> DB
    DB --> READ["recipient reads own alerts"]
    READ --> MR["mark read / read all"]
    READ --> ED["admin edit"]
    READ --> DIS["dismiss (delete)"]
    MR --> DB
    ED --> DB
    DIS --> DB
```

## Patient appointment view

```mermaid
sequenceDiagram
    participant P as Patient
    participant U as /dashboard or /patients/appointments
    participant R as GET /api/me/appointments
    participant S as patient.service
    participant DB as PostgreSQL

    P->>U: open portal
    U->>R: request
    R->>R: authorize schedules:read:own
    R->>S: getPatientPortalData(session.user.id)
    S->>DB: patient by userId + reduced schedules
    alt no linked patient
        R-->>U: 404 explicit message
    else found
        R-->>U: { id, name, patientCode, schedules, currentTime }
        U-->>P: appointments, status, theatre, notifications
    end
```

## Alert generation on the dashboard

The administrator dashboard's "operational attention" items are derived in the
browser from the current theatre, schedule, equipment, user and alert responses.
They are not written to the `Alert` table. Creating a persisted alert is a
separate, explicit action from the alert composer.

## Related chapters

- [Scheduling engine](./09-Scheduling-Engine.md)
- [Schedule management](./10-Schedule-Management.md)
- [Notes and alerts](./14-Notes-and-Alerts.md)
