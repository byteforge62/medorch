import type { DocPage } from '../docs-types';

export const recordPages: DocPage[] = [
  {
    slug: 'audit-trail',
    category: 'core-features',
    title: 'Audit trail',
    description:
      'Filter and read the chronological record of who acted, what changed and when. The audit ledger is available to administrators.',
    keywords: ['audit', 'ledger', 'history', 'events', 'log', 'actor', 'security', 'compliance'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'When to use the audit ledger',
      },
      {
        type: 'paragraph',
        text: 'Open **Audit trail** in the sidebar (or `/audit`). The page is titled **Audit ledger** and is available to `ADMIN` only. Use it to reconstruct what happened to a record, confirm that a sensitive change was attributed to the right person, or review sign-in activity.',
      },
      {
        type: 'screenshot',
        src: '/docs/audit-ledger.png',
        alt: 'Audit ledger page with Matching events and Current page counters, the filter form, paginated recorded activity list and selected event details panel.',
        caption: 'The audit ledger filters on the server across the full retained history.',
        annotations: [
          { x: 54, y: 24, label: 'Matching events and current page counters' },
          { x: 40, y: 38, label: 'Server-side filters' },
          { x: 55, y: 62, label: 'Recorded activity, 25 events per page' },
          { x: 84, y: 62, label: 'Selected event details' },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'What the page contains',
      },
      {
        type: 'list',
        items: [
          '**Header counters** — matching events across the full filtered history and the current page number.',
          '**Filter the ledger** — a collapsible filter form with **Action**, **Entity type**, **Record ID**, **Actor user ID**, **From date** and **To date**.',
          '**Apply filters / Reset** — applying a filter returns to the first page. Reset clears both the form and the applied filters.',
          '**Recorded activity** — chronological events, 25 per page, with **Previous** and **Next** pagination and a **Refresh ledger** control.',
          '**Event details** — select an event to inspect its actor, action, entity, record id, description, metadata and timestamp.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Filtering the ledger',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Choose an action',
            body: 'Pick one of `CREATE`, `UPDATE`, `DELETE`, `LOGIN`, `LOGOUT`, `APPROVE`, `REJECT`, `CANCEL` or `COMPLETE`, or leave **All actions**.',
          },
          {
            title: 'Narrow by record or actor',
            body: 'Enter an entity type (for example `Schedule` or `User`), an exact record ID, or the actor’s user ID.',
          },
          {
            title: 'Set a date window',
            body: 'Use **From date** and **To date** to bound the history. Apply filters to query the server across all retained rows.',
          },
          {
            title: 'Page through results',
            body: 'Use **Previous** and **Next** below the list. The footer shows the event range and page size.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Only this list is paginated',
        body: 'The audit endpoint is the only paginated list in MedOrch. Schedules, patients, doctors, theatres, equipment, users and alerts load without pagination.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'What gets recorded',
      },
      {
        type: 'list',
        items: [
          '**Sign-in and sign-out** — `LOGIN` and `LOGOUT` events. The login audit stores the email, not the password or token.',
          '**Schedules** — create, update, status changes (`COMPLETE` and `CANCEL` use their own actions), staff and equipment assignment or release.',
          '**Notes and alerts** — note create, edit and delete; alert create, edit, read and dismiss actions.',
          '**Registers** — account, doctor, department, theatre and equipment changes, plus approve and reject actions.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Rules and edge cases',
      },
      {
        type: 'list',
        items: [
          'Mutations write their audit row in the same database transaction as the change, so a failed mutation leaves no audit row.',
          'Failed sign-in attempts are not listed as audit events; they are recorded for rate limiting instead. Expected 4xx API failures do not roll back unrelated audit rows.',
          'The page exposes no edit or delete action. However, rows are ordinary database records: the application does not enforce immutability, retention or archival at the database level.',
          'There is no export, saved filter or automatic retention policy. Plan for archival as the table grows.',
          'If the selected event is no longer in the current result set after filtering or paging, the detail selection clears.',
          'If a user has been deleted, the actor displays as a deleted or unavailable user.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Account, privacy & settings',
            body: 'Security controls, session invalidation and privacy boundaries.',
            href: '/docs/account-privacy',
          },
          {
            title: 'Roles & permissions',
            body: 'Who can perform the actions recorded in the ledger.',
            href: '/docs/roles-permissions',
          },
        ],
      },
    ],
  },
  {
    slug: 'patient-portal',
    category: 'core-features',
    title: 'Patient portal',
    description:
      'How patients request access, verify their email, get approved, and view only their own appointments and alerts.',
    keywords: ['patient', 'portal', 'appointments', 'register', 'approval', 'verify', 'my appointments', 'prescriptions', 'online consultation', 'visit notes'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Getting access as a patient',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Request access',
            body: 'Open `/register` and complete **Full name**, **Email address**, optional **Phone**, **Password** and **Confirm**. Passwords must be 12–128 characters. Click **Request access**.',
          },
          {
            title: 'Verify your email',
            body: 'Open the emailed verification link. The token is single-use and expires after 30 minutes. On `/verify-email`, click **Verify email**.',
          },
          {
            title: 'Wait for approval',
            body: 'Verification does not activate the account. An administrator approves the pending patient account from **Accounts** (`/users`).',
          },
          {
            title: 'Sign in',
            body: 'Go to `/login` and sign in with your email and password. Pending, suspended or rejected accounts cannot sign in.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'No email delivery without SMTP',
        body: 'Verification and password-reset emails require configured SMTP settings. If mail is not configured, the account flow still completes but the message cannot be delivered. An administrator can resend or help you recover access.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'The patient dashboard',
      },
      {
        type: 'paragraph',
        text: 'After sign-in, the patient dashboard shows a greeting, your next appointment with a date block, procedure, time, department, theatre and status, later upcoming appointments, past appointments, notifications with mark-read, and your record summary. Visit notes (`/visit-notes`), prescriptions (`/prescriptions`) and online consultation (`/consultancy`) each have their own page in the sidebar.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'My appointments',
      },
      {
        type: 'paragraph',
        text: 'Open **My appointments** in the sidebar or `/patients/appointments`. The page resolves your patient record from your signed-in account and lists your visits.',
      },
      {
        type: 'screenshot',
        src: '/docs/patient-portal.png',
        alt: 'Patient portal page showing the next visit card with date block, procedure and theatre details, followed by upcoming and past appointment lists.',
        caption: 'Patients see only their own reduced appointment record, with no clinical notes or contact details.',
        annotations: [
          { x: 28, y: 34, label: 'Next visit card with date, procedure and theatre' },
          { x: 30, y: 62, label: 'Upcoming visits' },
          { x: 30, y: 84, label: 'Past or completed visits' },
        ],
      },
      {
        type: 'list',
        items: [
          '**Next visit** — the nearest upcoming appointment with date, time, procedure, department, operating theatre and status, plus **View visit**.',
          '**Upcoming visits** — later scheduled appointments.',
          '**Past visits** — completed or past appointments.',
          '**Visit record** — open `/patients/appointments/{id}` for the full reduced projection: procedure, date, start and end time, status, priority, department and theatre, with links to your visit notes and prescriptions pages.',
          '**Visit notes** — the dedicated page at `/visit-notes` lists all before and after visit notes from your doctor.',
          '**Prescriptions** — the dedicated page at `/prescriptions` lists all your prescriptions with medicines and advice.',
          '**Online consultation** — the dedicated page at `/consultancy`. Choose the problem area, choose an available doctor, describe the problem, discuss it in a message thread, read the scheduled time, open the meeting link, or cancel an open request.',
          '**Prescriptions** — read medicines, dosage, frequency, duration, timing note and advice, with the doctor and date.',
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'If no patient record is linked',
        body: 'The page shows **Patient record unavailable** when your account does not have a linked patient record. Ask an administrator to check your account.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'What the portal does not show',
      },
      {
        type: 'list',
        items: [
          'No internal clinical notes, case notes, other patients, staff lists, equipment lists or audit records. Patients see only the notes and prescriptions their doctor shares with them.',
          'No patient registry or general schedule endpoints. The portal calls `/api/me/appointments`, `/api/me/instructions`, `/api/me/prescriptions`, `/api/me/consultancies` and `/api/me/doctors`, all scoped to the signed-in user id with no caller-supplied patient id.',
          'No name, email or phone editing and no appointment cancellation. Patients change their own password and appearance or privacy preferences in **Settings** (`/settings`). Password reset is also available through the forgot-password flow.',
          'No general chat with staff. A patient can write messages only inside an open online consultation discussion. Alerts are otherwise read and marked read; patients cannot create alerts.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Notifications and appointments',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Review alert notifications',
            body: 'Open **Alerts** or the bell icon to read alerts addressed to you. Click **Mark read** or **Mark all read**.',
          },
          {
            title: 'Dismiss an alert',
            body: 'Click **Dismiss** to delete it from your register. Dismissal cannot be undone.',
          },
          {
            title: 'Review a visit',
            body: 'From **My appointments** or the dashboard, click **View visit** to see the appointment record, your doctor\u2019s before and after visit notes, and any prescriptions for that visit.',
          },
          {
            title: 'Request an online consultation',
            body: 'Open **Online consultation** in the sidebar (`/consultancy`), click **New request**, choose the problem area, choose an available doctor, describe the problem and send. Then discuss the problem with the doctor in the message thread. The doctor answers with a time and a meeting link, or declines. See [Patient notes, prescriptions & online consultation](/docs/patient-care).',
          },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Edge cases',
      },
      {
        type: 'list',
        items: [
          'Appointments appear only after an administrator books a schedule for your linked patient record.',
          'Appointment statuses use the shared case states: Scheduled, Confirmed, In progress, Delayed, Completed and Cancelled.',
          'Times are stored as absolute instants and displayed in the browser’s local time.',
          'Google sign-in creates a pending patient account with a verified email; it never bypasses administrator approval.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Account, privacy & settings',
            body: 'Password reset, verification limits and privacy boundaries.',
            href: '/docs/account-privacy',
          },
          {
            title: 'FAQ & troubleshooting',
            body: 'Common sign-in, verification and approval issues.',
            href: '/docs/faq',
          },
        ],
      },
    ],
  },
];
