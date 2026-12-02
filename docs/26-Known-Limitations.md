# 26 — Known Limitations

This chapter distinguishes defects, missing functionality, technical debt and
environment limits. Nothing here is presented as working.

## Bugs and defects

### Fixed during this pass

- **Equipment release was always 404.** The schedule detail screen sent the
  equipment id where the endpoint expects the `ScheduleEquipment` assignment id.
  Fixed in `src/features/schedules/components/ScheduleDetails.tsx`; the endpoint
  itself was correct.
- **Alerts could be addressed to anyone by non-admins.** The UI hid the recipient
  selector but the service accepted any `userId`. The service now forces the
  caller unless the role is `ADMIN`.
- **Alerts had no sidebar destination.** The page existed, every role held
  `alerts:read`, and the dashboard linked to it, but the navigation did not.
  Added for all four roles.

### Open

- **`/api/schedules/{id}/equipment/{equipmentId}` is misnamed.** The segment is
  the assignment id. The documentation and the UI now use the correct value, but
  the route parameter name is still misleading. Renaming it is a breaking path
  change and was not done.
- **No idempotency for schedule or alert creation.** A repeated request creates
  another row. The UI disables the in-flight submit, but the API does not
  deduplicate.
- **`scheduledDate` and the interval are not cross-validated.** A direct API
  caller can store a calendar date that disagrees with `startTime`. The UI keeps
  them consistent, but the server does not enforce it.
- **Many handlers log expected 4xx failures as errors.** This is noisy but does
  not change responses.
- **Two lint warnings remain**: an unused `sessionId` in
  `scripts/capture-page.mjs:94` and an `<img>` in
  `src/features/landing/components/clinical/landing-visuals.tsx:53`. Neither
  affects runtime behaviour.
- **`.env.example` still lists `RESEND_API_KEY`**, which the code does not read.
  The email implementation uses `SMTP_USER`, `SMTP_APP_PASSWORD` and
  `EMAIL_FROM`. The template could not be corrected by the tooling used in this
  pass; update it manually.

## Missing functionality

- **No settings module.** No preferences, theme switch, notification settings or
  admin configuration; see [chapter 16](./16-Settings-and-Configuration.md).
- **No automatic alert generation.** Alerts are seeded or created manually.
- **No staff conflict enforcement.** A staff member can be assigned to
  overlapping cases. The workspace reports it as an advisory warning.
- **No equipment interval conflict detection.** Equipment availability is a
  single global `IN_USE` flag, not a per-window allocation.
- **No schedule deletion.** Completed/cancelled are the terminal states.
- **No bulk actions, drag-and-drop rescheduling or copying a case.**
- **No pagination or server-side search** on schedules, patients, doctors,
  theatres, equipment, users or alerts. `/api/audit` is the only paginated list.
- **No patient or doctor self-service profile editing.**
- **No password change for a signed-in user** (reset by email only).
- **No multi-factor authentication.**
- **No notification delivery** by email, SMS or push; alerts are in-app records.
- **No `/health` endpoint.**
- **No print or export** of a theatre day.
- **No dark or high-contrast theme.**

## Technical debt

- Dashboard data is aggregated in the browser from several full-register
  requests. This is simple and transparent but does not scale; an aggregate
  endpoint would be the next step.
- The schedule conflict rules exist in two places (service query and database
  exclusion constraints). They are intentionally redundant; changing one requires
  reviewing the other.
- Some services contain repeated validation blocks between create and update
  (for example the room/department/surgeon checks). They are kept explicit for
  readable errors.
- A few components still carry dense 10–10.5px numeric labels in timelines.
- The schedule entity and its `scheduledDate`/time modelling would benefit from a
  single interval type or a constrained composite.
- The landing area contains several historical design variants
  (`cobalt`, `clinical`, `system`) and `/preview/*` fixtures that are not part of
  the operational product. They are kept as design references; only some are
  reachable.
- Audit retention, archival and immutability are not implemented.
- Generated Prisma files are committed; they must be regenerated after schema
  changes.

## External dependencies and environment

- **PostgreSQL is required.** No in-memory or SQLite mode exists.
- **Docker is required only for the bundled local database.** This environment's
  Docker daemon was unavailable, so database-backed tests could not run. See the
  testing report in [chapter 20](./20-Testing.md).
- **SMTP is required for verification and reset email.** The supported setup is a
  Gmail app password against `smtp.gmail.com:465`; the host is hardcoded.
- **Google OAuth requires external credentials** and was not exercised.
- **No deployment target is committed.**
- **Time zone of the server** affects server-side `Intl` formatting. Schedules
  themselves store absolute instants.

## Policy decisions that may look like gaps

- **A doctor may edit or change the status of any schedule.** This is the
  documented, tested permission policy (`schedules:manage`), not an oversight. It
  is broader than "only my cases". Narrowing it would be a product decision and a
  contract change.
- **`OCCUPIED` does not block bookings.** Room status is descriptive; conflicts
  are interval-based, so a stale occupancy flag cannot reject or admit a case.
- **A department `DELETE` deactivates.** Hard deletion is blocked by references,
  and history must remain readable.

## Verification not performed

- No browser session was driven against a running server in this pass; the
  application requires PostgreSQL and seeded accounts.
- No integration or Playwright suite was run (database unavailable).
- No screen-reader, keyboard-only or automated accessibility audit.
- No load, penetration or dependency-vulnerability testing.
- No clinical, legal or regulatory review. No compliance is claimed.

## Related chapters

- [Testing](./20-Testing.md)
- [Roadmap](./27-Roadmap.md)
- [Security](./19-Security.md)
