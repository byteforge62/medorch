import type { DocPage } from '../docs-types';

export const accountPages: DocPage[] = [
  {
    slug: 'account-privacy',
    category: 'account-access',
    title: 'Account, privacy & settings',
    description:
      'How accounts are created, verified and approved, how sessions and passwords are protected, how data is scoped, and which settings exist.',
    keywords: ['account', 'privacy', 'security', 'settings', 'password', 'session', 'email', 'role', 'approval', 'theme', 'dark mode', 'preferences'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Account lifecycle',
      },
      {
        type: 'paragraph',
        text: 'Every account has a role (`ADMIN`, `DOCTOR`, `OT_STAFF` or `PATIENT`) and a status. Sign-in is allowed only when the status is `ACTIVE`; patient accounts also need a verified email.',
      },
      {
        type: 'table',
        headers: ['Status', 'Meaning', 'Can sign in?'],
        rows: [
          ['`PENDING`', 'Awaiting approval or verification.', 'No.'],
          ['`ACTIVE`', 'Approved and in use.', 'Yes, provided a patient email is verified.'],
          ['`SUSPENDED`', 'Access withdrawn; sessions are invalidated on the next request.', 'No.'],
          ['`REJECTED`', 'Access refused.', 'No.'],
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Patient registration and approval',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Register',
            body: 'A patient submits **Request access** at `/register` with name, email, optional phone and a password of 12–128 characters. The account starts as a `PATIENT` with `PENDING` status and a linked patient record.',
          },
          {
            title: 'Verify the email',
            body: 'A verification link is sent. Only the SHA-256 hash of the token is stored. The token is single-use and expires after 30 minutes. Verification sets the email verified but does not activate the account.',
          },
          {
            title: 'Approve the account',
            body: 'An administrator opens **Accounts** (`/users`), selects the pending patient and approves it. Approval requires the `PATIENT` role, `PENDING` status and a verified email, and uses a conditional update so two concurrent approvals cannot both succeed.',
          },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Creating staff accounts',
      },
      {
        type: 'paragraph',
        text: 'Administrators click **Create account** on `/users`. The form takes **Full name** (2–100 characters), **Email**, **Temporary password** (12–128 characters), optional **Phone** (7–20 characters), **Role** and optional **Initial status**. The roster lists pending accounts first and supports search by name, email or phone plus role and status filters.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Sign-in, sessions and recovery',
      },
      {
        type: 'screenshot',
        src: '/docs/login-screen.png',
        alt: 'MedOrch sign-in page with email and password fields, Sign in button, Google option and links to register and recover access.',
        caption: 'Sign-in errors do not reveal whether an email address exists.',
      },
      {
        type: 'list',
        items: [
          '**Credentials** — passwords are hashed with bcrypt. A wrong email or password gives the same generic failure.',
          '**Rate limits** — sign-in allows at most 5 failed attempts per email and 20 per IP in a rolling 15-minute window. Verification and password-reset requests allow 3 per email and 10 per IP per 15 minutes.',
          '**Sessions** — JWT sessions signed with `AUTH_SECRET`. On each use the server re-reads the account status and session version. A suspended account or an incremented session version invalidates the token on the next request.',
          '**Google sign-in** — optional. An unknown Google email creates a pending patient account; it never grants access by itself. Status, verification and approval rules still apply.',
          '**Password reset** — open `/forgot-password`, enter your email and click **Send reset code**. The response never reveals whether an account exists. If the account exists, a 6-digit code is sent to that email; it is single-use and expires after 15 minutes. On `/reset-password`, enter the email, the code, and a new password of 12–128 characters, then click **Reset password**. The code proves you own the account, and the new password replaces the old one immediately.',
          '**Verification resend** — open `/resend-verification`, enter your email and click **Send verification link**. The response is deliberately neutral and rate limited.',
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Changing your password',
        body: 'Signed-in users change their own password in the **Password** panel on **Settings** (`/settings`). A successful change signs out every device, including the current one. There is still no self-service name, email or phone editing and no multi-factor authentication. Use the forgot-password flow when you do not know the current password.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Privacy and data handling',
      },
      {
        type: 'list',
        items: [
          '**Synthetic data** — the seeded demo contains fictional names, phone numbers, addresses and medical histories. Do not enter real patient data.',
          '**Role scoping** — every page and API route checks the server-side session and permission. Hiding a button is never the control.',
          '**OT staff scope** — theatre staff see only assigned cases; the API returns `404` for unassigned cases and redacts clinical notes, case notes, patient email, phone, date of birth and gender.',
          '**Patient scope** — patients see only their own reduced appointment record and own alerts, resolved from the authenticated user id.',
          '**Alert ownership** — non-administrators can read, update and dismiss only their own alerts, and alert creation forces the recipient to the caller.',
          '**Note ownership** — only the author can edit or delete a case note.',
          '**Sensitive fields** — passwords and reset codes are stored as bcrypt hashes; verification tokens are stored as SHA-256 hashes; verification links and reset codes are not logged in plain text.',
          '**Error responses** — do not include stack traces, SQL or internal identifiers.',
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Not a compliance product',
        body: 'MedOrch makes no HIPAA, GDPR, ISO 27001 or clinical-grade security claim. Security headers, audit immutability, encryption at rest, backups and dependency scanning are not implemented or verified in the application.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Settings and customization',
      },
      {
        type: 'paragraph',
        text: 'Every signed-in user has a **Settings** page at `/settings`. It stores account preferences on the profile, so the same theme and options follow the user to every device. The page covers appearance (Light, Dark or Device theme, reduce motion), workspace and display (compact sidebar, high contrast, 24-hour clock, clock seconds), privacy (hide your name in the header and sidebar, hide notification previews) and your own password. Changes stay in a local draft until you click **Save changes**. The password form is separate because it signs out every device. See [Settings & preferences](/docs/settings) for each control.',
      },
      {
        type: 'table',
        headers: ['Control you might expect', 'What exists instead', 'Who can change it'],
        rows: [
          ['Theatre availability', 'Theatre **Status** and **Active** on `/ot-rooms`.', 'ADMIN'],
          ['Equipment status and maintenance', '**Status** and maintenance due date on `/equipment`.', 'ADMIN'],
          ['Department active state', 'Department form and pause action on `/departments`.', 'ADMIN'],
          ['Doctor profile and status', 'Profile fields and account status on `/doctors`.', 'ADMIN'],
          ['Doctor online consultation availability', '**Available for online / Paused for online** switch on the **Consultancy** page (`/consultations`).', 'DOCTOR (own profile)'],
          ['Account role, status and approval', 'Account detail on `/users`.', 'ADMIN'],
          ['Own profile details', 'Name, email and phone stay read-only; an administrator updates them.', 'ADMIN'],
          ['Theme, motion, layout, contrast, clock', '**Appearance** and **Workspace & display** panels on `/settings`, saved with **Save changes**.', 'Own account'],
          ['Privacy display', '**Privacy** panel on `/settings`: hide your name and hide notification previews.', 'Own account'],
          ['Own password', '**Password** panel on `/settings`; signs out every device.', 'Own account'],
          ['Notifications', 'Alerts are in-app records. Notification previews can be hidden in Settings; there is no email, digest or quiet-hours setting.', 'Own account'],
          ['Appearance', 'Light, Dark or Device theme across all screens; high contrast and reduce motion are also available.', 'Own account'],
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Deployment configuration',
      },
      {
        type: 'paragraph',
        text: 'Behaviour that is not a user setting comes from server environment variables and requires a restart. These include the database connection, `AUTH_SECRET`, the public origin (`NEXTAUTH_URL` and `APP_URL`), SMTP mail settings for verification and reset mail, and optional Google OAuth credentials. Changing `AUTH_SECRET` invalidates every session.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Signing out and account restriction',
      },
      {
        type: 'list',
        items: [
          'Click the sign-out icon in the header to end the session and return to `/login`.',
          'An administrator can suspend, reject or return an account to pending from the register. Existing sessions stop working on the next request.',
          'The audit trail records sign-in, sign-out and administrative changes such as approve and reject.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Roles & permissions',
            body: 'Full permission matrix and ownership rules.',
            href: '/docs/roles-permissions',
          },
          {
            title: 'FAQ & troubleshooting',
            body: 'Solutions for sign-in, email and session problems.',
            href: '/docs/faq',
          },
        ],
      },
    ],
  },
  {
    slug: 'roles-permissions',
    category: 'account-access',
    title: 'Roles & permissions',
    description:
      'See what each role can read and change, which sidebar destinations it sees, and the ownership rules that narrow access.',
    keywords: ['role', 'permission', 'admin', 'doctor', 'ot staff', 'patient', 'access', 'ownership'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'The four roles',
      },
      {
        type: 'table',
        headers: ['Role', 'Scope in one line'],
        rows: [
          ['`ADMIN`', 'Full operational control: accounts, schedules, theatres, departments, doctors, patients, equipment and audit.'],
          ['`DOCTOR`', 'Clinical schedules, case editing and statuses, patient records, doctors, theatres, equipment, case notes and alerts. No account administration or schedule creation.'],
          ['`OT_STAFF`', 'Assigned cases only, theatres, departments, doctors, equipment and alerts. No patient registry, schedule editing or account administration.'],
          ['`PATIENT`', 'Own appointments, visit notes, prescriptions, online consultation requests and own alerts only. Can also change own theme and privacy preferences in Settings.'],
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Permission matrix',
      },
      {
        type: 'table',
        headers: ['Area', 'ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
        rows: [
          ['Accounts (read, create, approve, status)', 'Yes', '—', '—', '—'],
          ['Departments (read)', 'Yes', 'Yes', 'Yes', '—'],
          ['Departments (create, edit, pause)', 'Yes', '—', '—', '—'],
          ['Doctors directory and profiles (read)', 'Yes', 'Yes', 'Yes', '—'],
          ['Doctors (create profile, edit, change status)', 'Yes', '—', '—', '—'],
          ['Theatres (read)', 'Yes', 'Yes', 'Yes', '—'],
          ['Theatres (create, edit, status, active)', 'Yes', '—', '—', '—'],
          ['Equipment register (read)', 'Yes', 'Yes', 'Yes', '—'],
          ['Equipment (create, edit, status)', 'Yes', '—', '—', '—'],
          ['Schedules (list)', 'Yes', 'Yes', 'Assigned only', '—'],
          ['Schedules (create)', 'Yes', '—', '—', '—'],
          ['Schedules (edit, change status)', 'Yes', 'Yes (any case)', '—', '—'],
          ['Staff assignment and removal', 'Yes', '—', '—', '—'],
          ['Equipment assignment and release', 'Yes', '—', '—', '—'],
          ['Case notes (read, create)', 'Yes', 'Yes', '—', '—'],
          ['Case notes (edit, delete)', 'Own notes only', 'Own notes only', '—', '—'],
          ['Before and after visit notes (write)', 'Yes', 'Yes', '—', '—'],
          ['Prescriptions (write)', 'Yes', 'Own prescriptions', '—', '—'],
          ['Online consultations (list, answer, schedule, close)', 'All requests', 'Own requests only', '—', 'Cancel own open request only'],
          ['Online consultations (request)', '—', '—', '—', 'Yes'],
          ['Clinical notes and patient clinical detail', 'Yes', 'Yes', '—', '—'],
          ['Patient registry (read)', 'Yes', 'Yes', '—', '—'],
          ['Patient registry (create, edit)', 'Yes', '—', '—', '—'],
          ['Alerts (read)', 'All', 'Own', 'Own', 'Own'],
          ['Alerts (create)', 'For anyone', 'Self only', 'Self only', '—'],
          ['Alerts (edit)', 'Any alert', 'Own only', 'Own only', 'Own only'],
          ['Alerts (dismiss)', 'Any alert', 'Own only', 'Own only', 'Own only'],
          ['Audit trail', 'Yes', '—', '—', '—'],
          ['Own appointments portal', '—', '—', '—', 'Yes'],
          ['Own visit notes and prescriptions (read)', '—', '—', '—', 'Yes'],
          ['Own preferences (theme, motion, privacy, password)', 'Own', 'Own', 'Own', 'Own'],
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Doctors can manage any schedule',
        body: 'A doctor may edit and change the status of any schedule, not only cases where they are the surgeon. This is the documented permission policy (`schedules:manage`), not an oversight.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Ownership and scope rules',
      },
      {
        type: 'list',
        items: [
          '**Schedules for OT staff** — the workspace queries only cases where the user has a staff assignment. Individual case, staff and equipment endpoints return `404` unless the user is assigned.',
          '**OT redaction** — clinical notes, all case notes, and patient email, phone, date of birth and gender are removed from OT responses.',
          '**Alerts** — non-administrators can read, mark read, edit and dismiss only alerts where the recipient is their own account. Query filters cannot widen that scope.',
          '**Alert creation** — only an administrator can address an alert to another user. For every other role the server forces the recipient to the caller.',
          '**Schedule notes** — only the author can edit or delete a note, even if the caller is an administrator.',
          '**Patient portal** — appointments, visit notes, prescriptions and online consultations are resolved from the authenticated user id or the linked schedule or consultation. No caller-supplied patient id is accepted.',
          '**Patient care writes** — only ADMIN and DOCTOR write before and after visit notes. A doctor updates only their own prescriptions and answers only online consultations addressed to them.',
          '**Staff reads** — non-administrator staff reads are keyed to the authenticated user id.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Sidebar visibility',
      },
      {
        type: 'table',
        headers: ['Destination', 'ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
        rows: [
          ['Dashboard', 'Yes', 'Yes', 'Yes', 'Yes'],
          ['Schedules', 'Yes', 'Yes', 'Yes', '—'],
          ['Theatres', 'Yes', 'Yes', 'Yes', '—'],
          ['Departments', 'Yes', 'Yes', 'Yes', '—'],
          ['Patients', 'Yes', 'Yes', '—', '—'],
          ['Doctors', 'Yes', 'Yes', 'Yes', '—'],
          ['Equipment', 'Yes', 'Yes', 'Yes', '—'],
          ['Alerts', 'Yes', 'Yes', 'Yes', 'Yes'],
          ['My appointments', '—', '—', '—', 'Yes'],
          ['Accounts', 'Yes', '—', '—', '—'],
          ['Audit trail', 'Yes', '—', '—', '—'],
          ['Documentation', 'Yes', 'Yes', 'Yes', 'Yes'],
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'How access is enforced',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Page guard',
            body: 'Each workspace page calls a guard. A missing session redirects to `/login`; a missing role or permission redirects to `/unauthorized`.',
          },
          {
            title: 'API guard',
            body: 'Every protected route checks the session and required permission before reading input. No session returns `401`; insufficient permission returns `403`.',
          },
          {
            title: 'Service rules',
            body: 'Ownership, role compatibility and resource scope are checked again in the service layer, so a direct API call cannot bypass the interface.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'If a control is missing',
        body: 'Buttons and destinations are hidden when your role lacks the permission, but the action is also rejected by the API. If you believe a control is missing, compare your role with this page or ask an administrator to check your account status.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Account, privacy & settings',
            body: 'Account status, session invalidation and privacy rules.',
            href: '/docs/account-privacy',
          },
          {
            title: 'FAQ & troubleshooting',
            body: 'Why a page redirects to /unauthorized and other access questions.',
            href: '/docs/faq',
          },
        ],
      },
    ],
  },
];
