# 16 — Settings and Configuration

## Summary

**MedOrch has no user-facing settings module.** There is no `/settings` route, no
preferences screen, no theme toggle, no notification preferences and no
administrator configuration form. This chapter documents that absence explicitly
so it is not mistaken for a missing screen that exists but is broken.

The audit deliberately did not add decorative toggles. A switch that only changes
its own visual state would be worse than no switch.

## What exists instead

### Application configuration (environment)

Configuration that affects behaviour is supplied through environment variables
and read at process start or on the server:

| Concern | Mechanism | Effect |
| --- | --- | --- |
| Database connection | `DATABASE_URL` | Prisma connects to this PostgreSQL |
| Session signing | `AUTH_SECRET` | Auth.js signs cookies/JWTs |
| Public origin | `NEXTAUTH_URL` | Auth.js origin and verification/reset link base |
| Google sign-in | `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Enables the provider when present |
| Outbound email | `SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_FROM` | Verification and reset mail |
| Tests | `TEST_DATABASE_URL` | Isolated test database |

See [Environment configuration](./22-Environment-Configuration.md) for details
and the known stale `RESEND_API_KEY` example entry.

There is no runtime settings API. Changing these requires a restart.

### Operational state as configuration

Some "settings" are modelled as operational records rather than preferences:

| Control | Where | Who | Persistence |
| --- | --- | --- | --- |
| Theatre availability | `/ot-rooms` status | ADMIN | `OTRoom.status` |
| Theatre active/inactive | `/ot-rooms` | ADMIN | `OTRoom.isActive` |
| Equipment status | `/equipment` | ADMIN | `Equipment.status` |
| Equipment maintenance date | `/equipment` edit | ADMIN | `Equipment.maintenanceDueAt` |
| Department active/inactive | `/departments` | ADMIN | `Department.isActive` |
| Doctor account status | `/doctors` | ADMIN | `User.status` + session invalidation |
| User account status/role | `/users` | ADMIN | `User` fields |
| Patient account approval | `/users` | ADMIN | `User.status`, `approvedAt` |

These are real records with real effects: a maintenance theatre cannot be
booked, an inactive department cannot host a new case, an inactive doctor cannot
be selected as surgeon.

### Profile information

A doctor's own profile (department, specialisation, licence, contact) is shown on
the dashboard and detail page, but is **read-only** for the doctor. Only an
administrator can change it through `PATCH /api/doctors/{id}`.

A patient's profile is not editable in the portal. There is no self-service
contact or password change; password reset is available through the
forgot-password flow, which is not a settings screen.

### Theme

There is one theme. `src/app/globals.css` defines the Clinical Cobalt and
Bio-Teal tokens and declares `color-scheme: light`. There is no dark mode, no
theme selector and no per-user appearance preference. The public site and the
authenticated workspace share the same token set.

### Notifications

There are no notification preferences. Alerts are records in the database, not
emails or push messages. Reading or dismissing an alert changes only that alert.
There is no digest, quiet hours or channel selection.

## What a future settings module would need

If settings were added, the minimum honest implementation would be:

1. a `UserPreference` (or similar) model with a user relation and a migration;
2. an authenticated `GET`/`PATCH /api/me/preferences` endpoint scoped to
   `session.user.id`;
3. Zod validation and defaults applied server-side;
4. every consumer reading the stored value, not a local component state;
5. tests for persistence, scope and defaulting;
6. documentation of the effect of each setting.

Until those exist, this chapter should continue to say "no settings module".

## Related chapters

- [Environment configuration](./22-Environment-Configuration.md)
- [Departments and operating rooms](./12-Departments-and-Operating-Rooms.md)
- [Known limitations](./26-Known-Limitations.md)
