import type { DocPage } from '../docs-types';

export const gettingStartedPages: DocPage[] = [
  {
    slug: 'introduction',
    category: 'getting-started',
    title: 'Introduction to MedOrch',
    description:
      'MedOrch is an operating-theatre workspace for booking surgical cases, coordinating theatres, teams and equipment, and keeping an attributable record of every change.',
    keywords: ['overview', 'about', 'value', 'roles', 'hospital', 'theatre'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'What MedOrch does',
      },
      {
        type: 'paragraph',
        text: 'MedOrch brings the operating theatre into one controlled record. It tracks **schedules** (surgical cases), the **theatres** and **departments** that host them, the **surgeons**, **theatre staff** and **equipment** attached to each case, and the **alerts** and **audit trail** around them.',
      },
      {
        type: 'list',
        items: [
          '**Book a case** with patient, department, theatre, surgeon, date, start and end time, priority and clinical notes.',
          '**Reject double bookings** for the theatre, surgeon or patient in application logic and in PostgreSQL exclusion constraints.',
          '**Move a case through its lifecycle** — scheduled, confirmed, in progress, delayed, completed or cancelled.',
          '**Assign the team and equipment**, add authored case notes, and release equipment when it leaves the case.',
          '**Support patient care**: doctors write before-visit and after-visit notes, issue prescriptions, and answer online consultation requests that patients start from their dashboard.',
          '**Show each role a scoped view**: administrators operate, doctors manage clinical schedules, theatre staff see assigned cases, and patients see only their own appointments, notes, prescriptions and consultations.',
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Portfolio demonstration',
        body: 'MedOrch is a portfolio demonstration project. All seeded names, contact details and medical histories are synthetic. It is **not** a clinical record system, a medical device, or a regulated product, and it makes no HIPAA, GDPR or clinical-compliance claim.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Who it is for',
      },
      {
        type: 'table',
        headers: ['Role', 'Typical user', 'What they do in MedOrch'],
        rows: [
          [
            '`ADMIN`',
            'Theatre manager or operations lead',
            'Book and edit cases, run the theatre day, manage accounts, departments, theatres and equipment, and review the audit trail.',
          ],
          [
            '`DOCTOR`',
            'Surgeon or clinician',
            'Review the schedule, edit cases and statuses, read patient records, add case notes, write patient instructions and prescriptions, answer online consultations and switch online availability.',
          ],
          [
            '`OT_STAFF`',
            'Nurse, anaesthetist or technician',
            'See assigned cases and theatres, read limited patient identity, and read or raise alerts.',
          ],
          [
            '`PATIENT`',
            'Person with a booked procedure or health concern',
            'See only their own appointments, visit notes, prescriptions, online consultations and alerts. Can change own theme and privacy in Settings.',
          ],
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Core workflow',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Get access',
            body: 'Sign in to an approved account. New patients register, verify their email, and wait for an administrator to approve the account.',
          },
          {
            title: 'Book a procedure',
            body: 'An administrator selects the patient, department, surgeon, theatre, date and time. The server checks references and rejects any overlapping open booking.',
          },
          {
            title: 'Resource the case',
            body: 'On the case record, an administrator assigns staff and available equipment, and doctors or administrators add case notes.',
          },
          {
            title: 'Run the theatre day',
            body: 'Use the Schedules workspace to read the day timeline, filter the loaded day, review conflict warnings, and move cases through their statuses.',
          },
          {
            title: 'Review and close',
            body: 'Mark the case completed or cancelled. Terminal cases stay readable but can no longer be edited or block new bookings.',
          },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Workspace at a glance',
      },
      {
        type: 'screenshot',
        src: '/docs/workspace-overview.png',
        alt: 'Administrator dashboard in MedOrch with the dark left sidebar, top metric cards, theatre operations board, alert decision queue and activity feed.',
        caption:
          'The administrator dashboard after sign-in: every figure is computed from the operational registers.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'What MedOrch does not do',
      },
      {
        type: 'list',
        items: [
          'There is no background worker. Most alerts are seeded or created by hand; patient care events (visit notes, prescriptions, online consultations) also create alerts automatically.',
          'There is no email, SMS or push notification delivery for alerts; alerts are in-app records. Online consultations use a meeting link supplied by the doctor; there is no built-in video service.',
          'There is no multi-factor authentication and no print/export of a theatre day.',
          'There is no schedule deletion. Completed and cancelled are the terminal states.',
          'There is no staff overlap blocking and no interval-based equipment conflict detection.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Quickstart guide',
            body: 'Go from first sign-in to a fully booked and staffed case in about five minutes.',
            href: '/docs/quickstart',
          },
          {
            title: 'Workspace tour',
            body: 'Learn what each page, dashboard panel and sidebar destination contains.',
            href: '/docs/interface-tour',
          },
          {
            title: 'Schedules deep dive',
            body: 'Understand inputs, conflict rules and edge cases for booking a case.',
            href: '/docs/schedules',
          },
          {
            title: 'FAQ & troubleshooting',
            body: 'Find answers to common errors and limits.',
            href: '/docs/faq',
          },
        ],
      },
    ],
  },
  {
    slug: 'quickstart',
    category: 'getting-started',
    title: 'Quickstart guide',
    description:
      'Follow this five-minute walkthrough to sign in, book a surgical case, assign the team, and confirm the case record.',
    keywords: ['start', 'setup', 'first', 'register', 'sign in', 'book'],
    blocks: [
      {
        type: 'callout',
        tone: 'note',
        title: 'Before you begin',
        body: 'Use an account that an administrator created for you, or the demo account supplied with your local MedOrch setup. You need a reachable PostgreSQL database and SMTP settings if you want verification or password-reset emails to arrive.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Step 1 — Sign in or request access',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the sign-in page',
            body: 'Go to `/login`, enter your email address and password, and click **Sign in**. If Google sign-in is configured, **Sign in with Google** is also available.',
          },
          {
            title: 'Request a patient account (new patients only)',
            body: 'Open `/register`, enter your full name, email address, optional phone number, and a password between 12 and 128 characters, then click **Request access**.',
          },
          {
            title: 'Verify your email',
            body: 'Open the verification link from your inbox. The link token is single-use and expires after 30 minutes. Click **Verify email** on the page.',
          },
          {
            title: 'Wait for administrator approval',
            body: 'An administrator approves pending patient accounts from **Accounts** (`/users`). Until the account is active and the email is verified, sign-in is refused with a pending-approval message.',
          },
        ],
      },
      {
        type: 'screenshot',
        src: '/docs/register-account.png',
        alt: 'MedOrch registration page with full name, email address, optional phone, password and confirm password fields.',
        caption: 'Patient registration requests access; an administrator still approves the account.',
        annotations: [
          { x: 54, y: 34, label: 'Full name, email and optional phone' },
          { x: 54, y: 55, label: 'Password must be 12–128 characters' },
          { x: 54, y: 76, label: 'Submit with Request access' },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Staff accounts are created by an administrator',
        body: 'Doctors, theatre staff and administrators do not self-register. An administrator creates them from the **Accounts** page with a role and password. Verification and approval apply to patient accounts.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Step 2 — Read your dashboard',
      },
      {
        type: 'paragraph',
        text: 'After sign-in you land on `/dashboard`. The page shows a different board for each role: administrators see operational metrics and a theatre board, doctors see their day plan, theatre staff see assigned theatres and cases, and patients see their appointments and alerts.',
      },
      {
        type: 'list',
        items: [
          'Check the top metric row for open cases, theatres ready, equipment ready and unread alerts.',
          'Open **Alerts** from the sidebar or the bell icon to review any signal addressed to you.',
          'Click **Refresh picture** on the administrator dashboard to refetch every source after a change in another tab.',
        ],
      },
      {
        type: 'screenshot',
        src: '/docs/dashboard-after-signin.png',
        alt: 'Administrator dashboard right after sign-in, showing metric cards, the theatre operations board and the alert decision queue.',
        caption: 'The administrator dashboard is the operational starting point.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Step 3 — Book a surgical case',
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Administrator access required',
        body: 'Only `ADMIN` can create a schedule. Doctors can edit and move existing cases, and theatre staff can read assigned cases.',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the Schedules workspace',
            body: 'Click **Schedules** in the sidebar. The workspace opens on today and loads the visible week.',
          },
          {
            title: 'Start a new case',
            body: 'Click **New schedule**. The form opens with four sections: Procedure, Patient and surgical team, Theatre and time, and Clinical notes.',
          },
          {
            title: 'Enter the procedure and priority',
            body: 'Type the procedure name (1–200 characters) and choose **Elective**, **Urgent** or **Emergency**.',
          },
          {
            title: 'Choose the patient, surgeon and department',
            body: 'Pick an existing patient, an active doctor as surgeon, and an active department.',
          },
          {
            title: 'Choose a theatre and time',
            body: 'Select a theatre that belongs to the department, then set the theatre date, start time and end time. End time must be after start time.',
          },
          {
            title: 'Add clinical notes and submit',
            body: 'Clinical notes are optional (up to 5,000 characters). Click **Create schedule**. If the theatre, surgeon or patient already has an overlapping open case, the form stays open and shows the specific conflict message.',
          },
        ],
      },
      {
        type: 'screenshot',
        src: '/docs/schedule-form.png',
        alt: 'Create schedule dialog showing the four form sections: procedure, patient and surgical team, theatre and time, and clinical notes.',
        caption: 'The booking dialog keeps your values if the server rejects a conflict.',
        annotations: [
          { x: 30, y: 30, label: 'Procedure name and priority' },
          { x: 30, y: 46, label: 'Patient and surgeon selection' },
          { x: 30, y: 64, label: 'Department, theatre and time range' },
          { x: 30, y: 82, label: 'Optional clinical notes' },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Step 4 — Assign the team and equipment',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the case record',
            body: 'Select the new case on the timeline and open its full detail, or go directly to `/schedules/{id}`.',
          },
          {
            title: 'Add the theatre team',
            body: 'In **Theatre team**, choose an active user and a staff role, then click **Assign**. `SURGEON` and `ANESTHETIST` require a doctor account with a doctor profile. `NURSE`, `TECHNICIAN` and `OTHER` require a theatre-staff account.',
          },
          {
            title: 'Assign equipment',
            body: 'In **Equipment**, choose an item whose status is **Available** and click **Assign**. The item becomes **In use** until you release it. Click **Release** on the assignment when the item leaves the case.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Equipment uses a global claim',
        body: 'An assigned item cannot be claimed by any other case until it is released, even if the booked times do not overlap. Release equipment promptly from the case record.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Step 5 — Confirm and run the case',
      },
      {
        type: 'list',
        items: [
          'In **Case controls**, click **Confirm** to move the case from Scheduled to Confirmed.',
          'Click **Start procedure** when the case begins in the theatre.',
          'Click **Mark delayed** to record a delay, then **Reconfirm** or **Resume** as the case recovers.',
          'Click **Mark complete** to close the case. **Mark complete** and **Cancel** ask for confirmation and cannot be reversed.',
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'What to check next',
        body: 'Open the **Audit trail** (administrators only) to confirm that the booking, assignment and status changes were recorded with your account as the actor.',
      },
    ],
  },
];
