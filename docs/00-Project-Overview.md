# 00 — Project Overview

## Purpose

MedOrch is an operating-theatre (OT) management and surgical-scheduling
application. It models the operational side of a hospital theatre suite:

- which procedures are booked, for which patient, surgeon, department and theatre;
- when they start and end, and in what state they are;
- which staff and equipment are attached to each case;
- what the theatre, equipment and workforce picture looks like right now;
- which alerts and audit records exist.

It is a portfolio demonstration project. The data model and workflows are
realistic enough to exercise production-shaped engineering concerns — overlap
constraints, role-scoped reads, concurrency, audit trails — but it is not a
clinical record system, a medical device, or a regulated product.

## Problem it addresses

Theatre suites fail operationally when the same room, surgeon or patient is
booked twice, when equipment is assumed available but is not, and when different
roles see different versions of the day. MedOrch addresses the demonstrable
subset of that problem:

- schedules are the centre of the product, not an attachment to a generic
  hospital dashboard;
- booking conflicts are rejected by both application logic and PostgreSQL
  exclusion constraints;
- each role sees a scoped view: administrators operate, doctors read and manage
  clinical schedules, OT staff see only assigned cases, patients see only their
  own appointments and alerts;
- changes are audited, and schedule state follows an explicit transition graph.

## Target users

| Role | Realistic user | What they do in MedOrch |
| --- | --- | --- |
| `ADMIN` | Theatre manager / operations lead | Book and edit cases, run the theatre day, manage rooms, equipment and accounts, review audit |
| `DOCTOR` | Surgeon / clinician | Review the schedule, edit clinical detail and status, read patient records, add notes, raise alerts |
| `OT_STAFF` | Nurse, anaesthetist, technician | See assigned cases and theatre readiness, read limited patient identity, read alerts |
| `PATIENT` | Person with a booked procedure | See their own appointments and alerts only |

## Scope of the domain model

The implemented domain covers:

- **Schedules** — patient, department, theatre, surgeon, procedure, date and time,
  status, priority, clinical notes.
- **Theatres** — code, name, department, capacity, availability status, active flag.
- **Departments** — name, description, head doctor, active flag.
- **Doctors** — a `User` with a doctor profile: department, specialisation, licence.
- **Patients** — synthetic identity record, optionally linked to a patient account.
- **Staff assignments** — a user attached to a schedule in a staff role.
- **Equipment assignments** — an equipment item attached to a schedule, with a
  release timestamp.
- **Notes** — authored operational notes attached to a schedule.
- **Alerts** — typed, severity-ranked messages addressed to a user, optionally
  linked to a schedule.
- **Audit records** — actor, action, entity and metadata for selected operations.

## Core workflows

1. **Schedule a procedure.** An administrator selects patient, department,
   surgeon, theatre, date, start and end time, priority and notes. The server
   validates every reference, checks the theatre belongs to the department,
   checks the theatre is usable, and rejects room/surgeon/patient overlaps.
2. **Run the theatre day.** The schedule workspace shows a day timeline, a week
   strip, an inspector and conflict/readiness signals for the selected day.
3. **Move a case through its lifecycle.** `SCHEDULED → CONFIRMED → IN_PROGRESS →
   COMPLETED`, with `DELAYED` and `CANCELLED` branches. Invalid transitions are
   rejected.
4. **Assign the team and equipment.** An administrator attaches staff (role-checked
   against the user account) and available equipment, and releases equipment
   when it leaves the case.
5. **Record context.** Doctors and administrators add, edit and delete their own
   case notes.
6. **Raise and clear signals.** Alerts are created, read, edited and dismissed
   under ownership rules.
7. **Review operations.** Administrators see a live dashboard assembled from the
   actual registers, plus the audit trail.
8. **Patient self-service.** A patient registers, verifies email, waits for
   administrator approval, then sees only their own appointments and alerts.

## Features present in the codebase

- Credentials sign-in, optional Google OAuth, email verification, password reset,
  administrator approval, session invalidation on account changes.
- Server-enforced role and permission checks on pages and API routes.
- Schedule creation, editing, status transitions, staff and equipment assignment,
  notes, and a schedule detail management screen.
- Theatre-day workspace with timeline, week navigation, filters/search, an
  inspector, and derived conflict/readiness notices.
- Management screens for accounts, departments, theatres, doctors, patients and
  equipment, and an audit viewer.
- Role-specific dashboards using real register data.
- Alert centre with read state, editing, dismissal, and per-role scoping.
- Public documentation portal at `/docs` with searchable role and workflow
  guides.
- Playwright browser journeys and Node test suites for permissions, constraints,
  concurrency, privacy and accessibility contracts.

## Explicit non-goals

- No real patient data, clinical decision support, prescribing, imaging or
  billing.
- No claim of HIPAA, GDPR or clinical-grade compliance.
- No multi-tenant hospital hierarchy; one deployment represents one organisation.
- No background worker, queue, push channel or automatic alert generation.
- No dedicated analytics warehouse; dashboard figures are computed from the
  operational registers.

## Synthetic data

`prisma/seed.ts` runs the transactional seed in `prisma/demo-seed.ts` using
`prisma/demo-data.ts` to create deterministic demonstration data: twelve demo
accounts (one administrator, five doctor accounts, four OT-staff accounts and
two patient accounts; ten active and two pending), four departments, five doctor
profiles, ten patients, seven theatres, ten equipment items, ten schedules
spanning completed, cancelled, delayed, in-progress and upcoming states, plus
four alerts and three audit entries. Names, phone numbers, addresses and medical
histories are fictional. Demo account credentials are defined in
`prisma/demo-data.ts` and are deliberately not reproduced in these documents.
A gitignored local helper, `LOCAL_DEMO_ACCOUNTS.txt`, may list them for local
sign-in; it must never be committed.

## Related chapters

- [Technology stack](./01-Technology-Stack.md)
- [Scheduling engine](./09-Scheduling-Engine.md)
- [Known limitations](./26-Known-Limitations.md)
