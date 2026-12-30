# 04 — Authentication and Authorization

MedOrch uses Auth.js (NextAuth v5) with a JWT session strategy. The
configuration is `src/auth.ts`; the exported `auth`, `handlers`, `signIn` and
`signOut` are consumed by pages, Route Handlers and the `/api/auth/[...nextauth]`
route.

## Providers

### Credentials

`Credentials` accepts `email` and `password`. The `authorize` callback:

1. rejects non-string input;
2. normalises the email (trim + lowercase);
3. derives a SHA-256 hash of the email and of the client IP (from
   `x-forwarded-for`, falling back to `unknown`);
4. calls `isLoginAttemptAllowed(emailHash, ipHash)` — at most **5 failed
   attempts per email** and **20 per IP** in a rolling 15-minute window;
5. loads the user and verifies the password with bcrypt;
6. on failure records a `LOGIN_ATTEMPT` row and returns `null` (generic failure);
7. for a `PATIENT`, requires `emailVerifiedAt` and otherwise throws
   `email_not_verified`;
8. requires `status === "ACTIVE"` and otherwise throws
   `account_pending_approval`;
9. returns `{ id, email, name, role, status, sessionVersion }`.

Failures deliberately do not reveal whether an email exists.

### Google (optional)

`Google` is registered with `AUTH_GOOGLE_ID` / `AUTH_GOOGLE_SECRET`. If those are
empty the provider cannot complete a flow, but the application still starts.

The `signIn` callback treats Google as an identity check, not an access grant:

- an unknown email creates a **pending patient** account with a verified email
  and a generated patient record, then returns the pending-approval error;
- an existing account must be `ACTIVE`;
- a patient must have a verified email;
- the session identity is remapped to the MedOrch user id, name, email, role,
  status and session version, so permissions and audit attribution never come
  from the Google subject.

## Sessions

- Strategy: `jwt`.
- The `jwt` callback stores `id`, `role`, `status` and `sessionVersion`, then on
  every subsequent use loads the current user and marks the token `invalidated`
  when the user is missing, not `ACTIVE`, or the `sessionVersion` differs.
- The `session` callback empties `session.user` for an invalidated token, so
  guards treat the request as unauthenticated.
- Consequences: suspending an account, changing its status, or incrementing
  `sessionVersion` revokes existing sessions without a session table. Every
  authenticated request performs one small user lookup.
- Cookies are issued by Auth.js (`authjs.session-token` / secure variant). The
  application does not read the cookie directly.

## Sign-in, sign-out and audit

- `/login` renders `LoginForm`; Auth.js posts to `/api/auth/[...nextauth]`.
- `/api/auth/[...nextauth]` exports the Auth.js handlers for GET and POST.
- `events.signIn` writes a `LOGIN` audit record; `events.signOut` writes
  `LOGOUT`. Audit failures are caught and logged, never allowed to block the
  sign-in or sign-out.
- `/api/auth/[...nextauth]` is the only Auth.js route; there is no custom
  sign-in endpoint.

## Registration and account lifecycle

```mermaid
flowchart LR
    A["Register<br/>/api/auth/register"] --> B["User PENDING<br/>patient record + token"]
    B --> C["Verification email"]
    C --> D["/verify-email?token=…"]
    D --> E["emailVerifiedAt set<br/>status still PENDING"]
    E --> F["Administrator approves<br/>/api/users/:id/approve"]
    F --> G["status ACTIVE"]
    G --> H["Credentials or Google sign-in"]
```

- Registration accepts name, email, password (minimum 12 characters) and
  optional phone. It creates a `PATIENT` user with `PENDING` status, a linked
  `Patient` record, and a hashed verification token.
- Verification tokens are random 32-byte values; only the SHA-256 hash is stored.
  They expire after 30 minutes and are single-use. Verification marks the email
  verified but **does not activate the account**.
- Verification emails use branded templates from `src/server/email/email-templates.ts`.
  The `verificationEmail` function is imported by `registration-mail.ts` to send
  the verification mail with consistent branding.
- Approval requires `role = PATIENT`, `status = PENDING` and a verified email.
  It uses a conditional `updateMany` so concurrent approvals cannot both succeed.
- Password reset uses a 6-digit code sent to the account email. Only a bcrypt
  hash of the code is stored. The code expires after 15 minutes, is consumed
  atomically on success, and requires the matching email address on
  `/reset-password`. The request endpoint always returns an accepted response,
  so it cannot be used to enumerate accounts.
- Resend-verification and password-reset requests are rate limited to **3 per
  email** and **10 per IP** per 15 minutes, using the same
  `VerificationEmailRequest` mechanism as login throttling.

Auth endpoints and their permissions:

| Endpoint | Access |
| --- | --- |
| `POST /api/auth/register` | Public |
| `POST /api/auth/verify-email` | Public, requires token |
| `POST /api/auth/resend-verification` | Public, rate limited |
| `POST /api/auth/forgot-password` | Public, rate limited |
| `POST /api/auth/reset-password` | Public, requires email and 6-digit code |
| `GET/POST /api/auth/[...nextauth]` | Public (Auth.js) |

## Page protection

`src/server/auth/authorization.ts` provides:

| Helper | Behaviour |
| --- | --- |
| `requireAuth()` | Redirects to `/login` when there is no session |
| `requireRole(role or roles)` | `requireAuth` then redirect to `/unauthorized` |
| `requirePermission(permission)` | `requireAuth` then `hasPermission`, else `/unauthorized` |
| `getApiSession()` | Returns the session or `null`; never redirects |

`src/app/(workspace)/layout.tsx` calls `requireAuth()` for the whole
authenticated area. Pages then use the narrowest check for their resource.
There is no middleware file, so a new page **must** call a guard itself; the
layout only proves authentication, not authorization.

Page guards in the current application:

| Page | Guard |
| --- | --- |
| `/dashboard` | `requireAuth` (role dispatch inside) |
| `/schedules` | `requireRole([ADMIN, DOCTOR, OT_STAFF])` |
| `/schedules/[id]` | `requireRole([ADMIN, DOCTOR, OT_STAFF])` |
| `/ot-rooms` | `requireRole([ADMIN, DOCTOR, OT_STAFF])` |
| `/departments` | `requirePermission("departments:read")` |
| `/patients` | `requirePermission("patients:read")` |
| `/patients/[id]` | `requirePermission("patients:clinical:read")` |
| `/doctors`, `/doctors/[id]` | `requirePermission("doctors:read")` |
| `/equipment` | `requireRole([ADMIN, DOCTOR, OT_STAFF])` |
| `/alerts` | `requirePermission("alerts:read")` |
| `/users` | `requireRole("ADMIN")` |
| `/audit` | `requireRole("ADMIN")` |
| `/patients/appointments`, `/patients/appointments/[id]` | `requirePermission("schedules:read:own")` |

## API protection

Every protected handler calls `authorizeApiPermission(...)` from
`src/server/api/auth.ts`, which wraps `authorizeApiSession`:

1. `getApiSession()` — `auth()` result or `null`;
2. no session → `401 Unauthorized`;
3. optional `allowedRoles` check → `403`;
4. at least one required permission for the role → otherwise `403`.

The guard uses `.some(...)` over an array of permissions, so a route that needs
either an administrative or an ownership-scoped permission can pass both
(`["alerts:update", "alerts:update:own"]`) and then apply the ownership rule in
the service.

## Ownership rules

| Resource | Rule |
| --- | --- |
| Alerts | Non-admins can read, update, mark read and delete only their own alerts (`alert.userId === session.user.id`) |
| Alert creation | Only an administrator may address an alert to another user; for everyone else the service forces the recipient to the caller |
| Schedule notes | Only the author can update or delete a note |
| OT schedules | OT staff can read an individual schedule, its staff and its equipment only when assigned to it; otherwise the API answers `404` |
| Patient portal | `/api/me/appointments` resolves the patient through the authenticated user id; no caller-supplied patient id is accepted |
| Staff assignments | Non-admin staff reads are keyed to the authenticated user id |

## Unauthorized behaviour

- Browser page without a session → redirect to `/login`.
- Browser page with a session but without the role → `/unauthorized`, which
  offers a route back to the dashboard.
- API without a session → `401` JSON.
- API with a session but without permission → `403` JSON.
- A hidden button is never the control; every operation re-checks on the server.

## Explicit limits

- No multi-factor authentication.
- No account lockout beyond the 15-minute throttling window.
- No email change or self-service profile editing.
- Google sign-in requires external credentials and is untested without them.
- There is no OAuth account table; the MedOrch user row is the identity.

## Related chapters

- [Role-based permissions](./05-Role-Based-Permissions.md)
- [Security](./19-Security.md)
- [Environment configuration](./22-Environment-Configuration.md)
