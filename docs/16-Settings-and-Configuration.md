# 16 — Settings and Configuration

## Summary

Every signed-in account has a **Settings** page at `/settings`. It is available
to all roles: administrator, doctor, OT staff and patient. The page is reached
from the **Settings** entry in the sidebar **Support** group.

The page holds account-level preferences and password management. Deployment
configuration (database, mail, OAuth) stays in environment variables and is
still set at process start.

## Account preferences

Preferences are stored in the `UserPreference` model: one row per user, linked
by `userId` with cascade delete. A user with no row receives the defaults.

| Setting | Field | Default | Effect |
| --- | --- | --- | --- |
| Theme | `theme` | `SYSTEM` | Sets `data-theme` on the workspace shell to `light`, `dark` or `system`. Dark tokens and the `system` media query live in `src/app/globals.css`. |
| Reduce motion | `reduceMotion` | `false` | Sets `data-reduce-motion="true"` on the workspace shell. Global CSS cuts animations, transitions and moving accents. |
| Show my name in the header and sidebar | `showIdentityInHeader` | `true` | When off, the header and sidebar hide the user's name, role and initials. Sign out stays available. |
| Show notification previews | `showAlertPreviews` | `true` | When off, the header alert popup and the doctor, OT staff and patient dashboard feeds show a neutral message instead of alert titles, details and schedule links. The Alerts page still shows the full alerts. |
| Compact sidebar | `compactSidebar` | `false` | On desktop, the sidebar narrows to an icon rail (5rem) and the workspace content takes the free width. Mobile keeps the full drawer. |
| High contrast | `highContrast` | `false` | Strengthens text, borders and focus rings through the shared CSS token contract in light and dark themes. |
| 24-hour clock | `clock24Hour` | `true` | Sets the header clock to 24-hour time. Turn off for 12-hour AM/PM. |
| Show seconds in clock | `showClockSeconds` | `true` | Adds or removes seconds in the header clock. |

### First-load behaviour across devices

The workspace layout (`src/app/(workspace)/layout.tsx`) reads the signed-in
user's preferences on the server and passes them to `PreferencesProvider`
before rendering. The server HTML already carries the saved `data-theme` and
`data-reduce-motion` values, so a new device uses the stored theme on the first
screen without waiting for a client request.

Preference changes are saved through `PATCH /api/me/preferences`. The API is
scoped to `session.user.id`; a user cannot read or change another account's
preferences.

Endpoints:

- `GET /api/me/preferences` — return the current user's preferences.
- `PATCH /api/me/preferences` — update one or more preference fields. Unknown
  fields or invalid values return `400`.
- `PATCH /api/me/password` — change the current user's password.

All three require an authenticated session and work for every role.

## Password management

The Settings page has a password form with current password, new password and
confirmation. The server verifies the current password, requires 12 to 128
characters, rejects reuse of the current password and hashes the new password
with bcrypt. It then increments `sessionVersion`, deletes outstanding password
reset tokens and records an audit entry in one transaction. The session
version bump signs out every device, including the current one; the page sends
the user to the login screen with a confirmation notice.

Users who do not know their current password can request a reset link from
`/forgot-password`, which is linked from the Settings page.

## Deployment configuration (environment)

Configuration that affects the whole deployment is supplied through environment
variables and read at process start or on the server:

| Concern | Mechanism | Effect |
| --- | --- | --- |
| Database connection | `DATABASE_URL` | Prisma connects to this PostgreSQL |
| Session signing | `AUTH_SECRET` | Auth.js signs cookies/JWTs |
| Public origin | `NEXTAUTH_URL` | Auth.js origin and verification/reset link base |
| Google sign-in | `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET` | Enables the provider when present |
| Outbound email | `SMTP_USER`, `SMTP_APP_PASSWORD`, `EMAIL_FROM` | Verification and reset mail |
| Tests | `TEST_DATABASE_URL` | Isolated test database |

See [Environment configuration](./22-Environment-Configuration.md) for details.

There is no administrator form for these values; changing them requires a
restart.

## Operational state as configuration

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

## Related chapters

- [Environment configuration](./22-Environment-Configuration.md)
- [Departments and operating rooms](./12-Departments-and-Operating-Rooms.md)
- [Known limitations](./26-Known-Limitations.md)
