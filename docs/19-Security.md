# 19 — Security

MedOrch is a portfolio demonstration, not a regulated clinical product. This
chapter separates what is implemented from what has not been verified. It makes
no claim of HIPAA, GDPR, ISO 27001 or clinical-grade security.

## Implemented controls

### Authentication

- Passwords are hashed with bcrypt; plaintext is never stored.
- Credentials sign-in returns a generic failure for an unknown email or wrong
  password; it does not reveal which.
- Patient accounts require a verified email before sign-in.
- Accounts require `ACTIVE` status; pending, suspended and rejected accounts
  cannot sign in.
- Google sign-in maps to the MedOrch user by email and still enforces status,
  verification and approval. It never grants access by itself.
- Login attempts are throttled by hashed email and hashed IP using
  `VerificationEmailRequest` rows and PostgreSQL advisory locks:
  **5 per email / 20 per IP per 15 minutes**.
- Verification and reset requests are throttled at **3 per email / 10 per IP
  per 15 minutes** and clean rows older than 24 hours.

### Sessions

- JWT sessions signed by `AUTH_SECRET`.
- Every token use re-reads the user's `status` and `sessionVersion`. A suspended
  account or an incremented session version invalidates the token immediately
  (the next request sees no session user).
- Session cookies are Auth.js defaults (HttpOnly, SameSite, Secure in HTTPS).

### Registration and recovery

- Verification tokens are random and stored only as SHA-256 hashes. Password
  reset codes are random 6-digit values stored only as bcrypt hashes. Both are
  single-use and time-limited (30 and 15 minutes respectively). Reset attempts
  are limited to 3 per email and 10 per IP per 15 minutes.
- The password-reset request always returns an accepted response, so it cannot
  enumerate accounts.
- Approval requires role `PATIENT`, status `PENDING` and a verified email, and
  uses a conditional update so concurrent approvals cannot both succeed.

### Authorization

- Server-side permission checks on every protected Route Handler
  (`authorizeApiPermission`).
- Server-side page guards (`requireAuth`, `requireRole`, `requirePermission`).
- Ownership checks for alerts and schedule notes.
- OT staff read scope: assigned cases only, with `404` for unassigned ids.
- Patient scope: resolved by authenticated user id; no caller-supplied patient id.
- Alert creation recipient is forced to the caller for non-administrators.
- Hiding a button is never the control; the API re-checks.

### Input validation

- Zod validates route ids, bodies and query parameters before domain logic.
- Malformed JSON returns `400`.
- Strings are trimmed and length-bounded; enums are closed sets; UUIDs are
  format-checked.
- Prisma parameterises queries; no raw SQL is built from user input. The only
  raw SQL fragments are advisory-lock calls with hashed values.

### Data integrity

- Foreign keys and `Restrict`/`Cascade` rules protect referential integrity.
- Unique constraints prevent duplicate accounts, profiles, licences, room codes,
  staff-role assignments and equipment assignments.
- PostgreSQL exclusion constraints make overlapping room/surgeon/patient
  bookings impossible for open states.
- Schedule status changes use compare-and-set to detect concurrent transitions.
- Equipment claims use a conditional update inside a transaction.
- Audit rows are written in the same transaction as the mutation they describe.

### Sensitive data handling

- OT staff responses redact clinical notes, schedule notes and patient email,
  phone, date of birth and gender.
- Patient portal responses contain only the patient's own reduced schedule
  projection.
- Error responses do not include stack traces, SQL or internal identifiers.
- Secrets are read from environment variables; `.env` is ignored by git
  (`.env.example` is the committed template).
- The login audit stores the email, not the password or token.

### Audit trail

- `AuditLog` records actor, action, entity, entity id, description, metadata and
  time for selected operations: login/logout, schedule create/update/status,
  staff/equipment assignment, notes, alerts, user/doctor/department/room/equipment
  changes.
- Administrators can read it through `/api/audit` (with pagination).

## Not implemented or not verified

| Area | Status |
| --- | --- |
| Multi-factor authentication | Not implemented |
| CSRF tokens on JSON APIs | Not implemented explicitly; Auth.js session cookies use SameSite defaults. Mutations are same-origin `fetch` calls, but there is no per-request CSRF token |
| Security headers (CSP, HSTS, frame-ancestors) | Not configured in `next.config.ts` |
| Rate limiting on general API routes | Only auth/verification flows are throttled |
| Password strength policy beyond length | Minimum 12 characters; no breach-list or complexity rules |
| Account lockout | Throttled sign-in, no permanent lock |
| Audit immutability | Rows are ordinary database rows; an administrator with database access can alter them |
| Encryption at rest | Depends entirely on the PostgreSQL deployment; not configured by the app |
| Secret rotation | Manual; changing `AUTH_SECRET` invalidates sessions |
| Dependency vulnerability scanning | Not configured in CI |
| Penetration test / threat model | Not performed |
| Backup and disaster recovery | Not implemented |
| HIPAA/GDPR compliance | Not established and not claimed |

## Deployment responsibilities

Security also depends on the environment:

- serve over HTTPS;
- set a strong, unique `AUTH_SECRET`;
- restrict database network access;
- use a least-privilege database user;
- keep `.env` out of version control and image layers;
- back up the database;
- configure SMTP credentials as secrets, not source;
- add security headers at the reverse proxy or in `next.config.ts`.

## Reporting a concern

This is a demonstration repository. Do not report real patient data here; none
should ever be entered.

## Related chapters

- [Authentication and authorization](./04-Authentication-and-Authorization.md)
- [Role-based permissions](./05-Role-Based-Permissions.md)
- [Known limitations](./26-Known-Limitations.md)
