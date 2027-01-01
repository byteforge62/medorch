import type { DocPage } from '../docs-types';

export const interfaceTourPages: DocPage[] = [
  {
    slug: 'interface-tour',
    category: 'getting-started',
    title: 'Workspace & interface tour',
    description:
      'A walkthrough of every main page, sidebar destination, dashboard widget and header control, with guidance on when to use each one.',
    keywords: ['navigation', 'sidebar', 'dashboard', 'pages', 'layout', 'header', 'settings', 'theme', 'consultations'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'The application frame',
      },
      {
        type: 'paragraph',
        text: 'Every signed-in screen uses the same frame: a dark left sidebar, a sticky top header, and a light porcelain canvas for the active page. The sidebar is filtered by your role, so you only see destinations your account can open.',
      },
      {
        type: 'screenshot',
        src: '/docs/sidebar-navigation.png',
        alt: 'MedOrch sidebar showing the Theatre operations, Administration and Support groups, active item highlight and signed-in user footer.',
        caption: 'The sidebar groups destinations by purpose and shows your identity at the bottom.',
        annotations: [
          { x: 16, y: 26, label: 'Theatre operations group' },
          { x: 16, y: 68, label: 'Administration group (ADMIN only)' },
          { x: 16, y: 82, label: 'Support group (Documentation for all roles)' },
          { x: 16, y: 93, label: 'Signed-in name and role' },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Sidebar destinations',
      },
      {
        type: 'table',
        headers: ['Destination', 'Route', 'Visible to', 'Use it to'],
        rows: [
          [
            '**Dashboard**',
            '`/dashboard`',
            'All roles',
            'See the role-specific operational summary and move into today’s work.',
          ],
          [
            '**Schedules**',
            '`/schedules`',
            'ADMIN, DOCTOR, OT_STAFF',
            'Read the theatre-day timeline, filter cases, inspect a case and manage statuses.',
          ],
          [
            '**Theatres**',
            '`/ot-rooms`',
            'ADMIN, DOCTOR, OT_STAFF',
            'Inspect theatre state, capacity and today’s bookings; administrators add or edit theatres.',
          ],
          [
            '**Departments**',
            '`/departments`',
            'ADMIN, DOCTOR, OT_STAFF',
            'Read the clinical divisions and their footprint; administrators create, edit or pause departments.',
          ],
          [
            '**Patients**',
            '`/patients`',
            'ADMIN, DOCTOR',
            'Search the patient registry, open patient records, and (administrators) register or edit patients.',
          ],
          [
            '**Doctors**',
            '`/doctors`',
            'ADMIN, DOCTOR, OT_STAFF',
            'Browse clinicians by specialty, search the directory and open profiles; administrators edit profiles and account status.',
          ],
          [
            '**Equipment**',
            '`/equipment`',
            'ADMIN, DOCTOR, OT_STAFF',
            'Check availability, maintenance dates and status; administrators add, edit or change equipment status.',
          ],
          [
            '**Alerts**',
            '`/alerts`',
            'All roles',
            'Read alerts addressed to you, mark them read or dismiss them; administrators and clinical staff can dispatch alerts.',
          ],
          [
            '**My appointments**',
            '`/patients/appointments`',
            'PATIENT',
            'See your upcoming and past procedures and open a visit record.',
          ],
          [
            '**Accounts**',
            '`/users`',
            'ADMIN',
            'Create accounts, approve pending patients, change roles and statuses, and review account access.',
          ],
          [
            '**Audit trail**',
            '`/audit`',
            'ADMIN',
            'Filter and read the chronological ledger of who changed what and when.',
          ],
          [
            '**Consultations**',
            '`/consultations`',
            'PATIENT',
            'Tap a body part or an organ on the body map, choose symptoms and send a consultation request.',
          ],
          [
            '**Visit notes**',
            '`/visit-notes`',
            'PATIENT',
            'Read before and after visit notes from your doctor.',
          ],
          [
            '**Prescriptions**',
            '`/prescriptions`',
            'PATIENT',
            'Read all your prescriptions with medicines and advice.',
          ],
          [
            '**Consultations**',
            '`/consultations`',
            'ADMIN, DOCTOR',
            'Triage requests and refer patients to another department.',
          ],
          [
            '**Triage queue**',
            '`/consultations`',
            'OT_STAFF',
            'Assign departments and doctors to consultation requests without a department.',
          ],
          [
            '**Settings**',
            '`/settings`',
            'All roles',
            'Change theme, motion, layout, contrast, clock, privacy and your own password.',
          ],
          [
            '**Documentation**',
            '`/docs`',
            'All roles',
            'Open the public documentation portal with searchable user guides; it opens outside the workspace.',
          ],
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'The sidebar is a convenience, not the security boundary',
        body: 'A user who types a restricted URL still meets the page guard and, for data, the API guard. Hidden controls are never the enforcement.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Header controls',
      },
      {
        type: 'list',
        items: [
          '**Menu** (small screens): opens the sidebar as a slide-out drawer. On large screens the sidebar is always visible.',
          '**Breadcrumb**: shows your current route, for example `Schedules / Case record`.',
          '**Local theatre clock**: shows the browser’s local time.',
          '**Alert bell**: opens a compact alert centre with recent alerts and the unread count, and links to the full **Alerts** register.',
          '**Account block**: shows your initials, name and role. Click **Sign out** (the exit icon) to end the session and return to `/login`.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Dashboard widgets by role',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Administrator dashboard',
      },
      {
        type: 'paragraph',
        text: 'The administrator dashboard is the theatre control view. It loads only real register data; a failed source is named in a **Partial operational picture** notice instead of being filled with a guess.',
      },
      {
        type: 'list',
        items: [
          '**Metric row** — open cases with today and next-seven-day context, a seven-day load chart, theatres ready, unread alerts, and equipment ready.',
          '**Operational attention** — derived items that need action: out-of-service theatres, maintenance due, inactive surgeons, unassigned staff and unread critical alerts.',
          '**Theatre operations board** — today’s cases per theatre, recorded room state and the next case.',
          '**Alert decision queue** — unread alerts with a mark-read action and a link to the full register.',
          '**Surgical schedule timeline** — upcoming and in-progress cases with detail context.',
          '**Workforce overview** — account and doctor counts with assignment context.',
          '**Equipment readiness** — equipment status and maintenance pressure.',
          '**Operational activity feed** — the most recent audit records with the total count.',
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'When to use it',
        body: 'Start the day here to spot theatre and equipment pressure, then open **Schedules** for detailed booking work. Use **Refresh picture** after changes made in another tab.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Doctor dashboard',
      },
      {
        type: 'paragraph',
        text: 'The doctor dashboard is the personal day plan. It shows your clinician strip (specialisation, department, licence and contact), metrics for open cases, in-theatre cases, priority cases and completed cases, a **next case** focus panel, a run sheet ordered by time with finished cases moved to the foot, notifications, and **Consultations** in the sidebar (`/consultations`) for triaged consultation requests and referrals.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'OT staff dashboard',
      },
      {
        type: 'paragraph',
        text: 'The theatre staff dashboard is called **Theatre command**. It shows assigned theatres first, then the day timeline, with metrics for live theatres, open cases, priority cases and theatres on your list.',
      },
      {
        type: 'list',
        items: [
          '**Theatre board** — one card per theatre you are assigned in, with a derived state (In theatre, Next up, Booked or Free today).',
          '**Equipment in your theatres** — items attached to your assigned cases with category, serial, room, case and status.',
          '**Today in theatre** — one lane per theatre with hour marks, a now line and proportional case blocks.',
          '**My assignments** — your role on each case, today first, then later dates.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Patient dashboard',
      },
      {
        type: 'paragraph',
        text: 'The patient dashboard greets you, shows a next-appointment card with date block, procedure, time, department, theatre and status, later upcoming and past appointments, notifications with mark-read controls, and your record summary. Visit notes, prescriptions and consultations are on their own pages.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Main pages in detail',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Schedules workspace',
      },
      {
        type: 'paragraph',
        text: 'The workspace at `/schedules` is the busiest operational screen. From top to bottom it contains a day header (previous day, date picker, next day, **Today**, **New schedule** for administrators, **Refresh**, and day counters), a Monday–Sunday week strip with per-day counts, a search and filter toolbar, the theatre-lane timeline, a conflict panel and a sticky case inspector.',
      },
      {
        type: 'list',
        items: [
          '**Procedures, Theatres, In use, Pending, Flags** counters summarise the selected day.',
          '**Filters** narrow the loaded day by status, priority, department and theatre; search matches procedure, patient name or code, surgeon, theatre and department.',
          '**Select a case block** to open its case brief in the inspector, with links to the full case record and permitted actions.',
          '**The conflict panel** lists confirmed conflicts and advisory warnings; it is advisory only — the server is authoritative.',
        ],
      },
      {
        type: 'screenshot',
        src: '/docs/schedules-workspace.png',
        alt: 'Schedules workspace on the timeline view with day header, week strip, filter toolbar, theatre lanes and the case inspector on the right.',
        caption: 'The Schedules workspace plots recorded start and end times on theatre lanes.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Case record',
      },
      {
        type: 'paragraph',
        text: '`/schedules/{id}` is the full record for one case: header identity, **Case facts**, restricted **Clinical notes** (ADMIN and DOCTOR only), authored **Case notes**, links to the separate **Patient instructions** (`/schedules/{id}/instructions`) and **Prescriptions** (`/schedules/{id}/prescriptions`) pages, **Case controls** for edit and status actions, **Theatre team** and **Equipment**. Use it whenever you need to change case detail or manage allocations.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Theatres, Departments, Doctors, Patients and Equipment',
      },
      {
        type: 'paragraph',
        text: 'These are the management registers. **Theatres** (`/ot-rooms`) is titled **Theatre floor** and shows a status plan, each theatre’s details and today’s cases. **Departments** (`/departments`) is titled **Clinical divisions** and shows division counts, the directory, filters and a detail plate. **Doctors** (`/doctors`) has a specialty rail, clinician index, search and profile panel. **Patients** (`/patients`) is the **Patient index** with a searchable list and record plate. **Equipment** (`/equipment`) shows inventory, status filters, maintenance dates and assignment state.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Alerts and Audit trail',
      },
      {
        type: 'paragraph',
        text: '**Alerts** (`/alerts`) is the alert register, ordered unread first and newest first, with All/Unread filters, mark-read, dismiss, administrative edit and a dispatch composer. **Audit trail** (`/audit`) is the **Audit ledger**: server-filtered events, 25 per page, with a detail panel for the selected event.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Accounts',
      },
      {
        type: 'paragraph',
        text: '`/users` is the access register. It shows account totals, a role distribution bar, a searchable roster (pending first) with role and status filters, a detail panel for the selected account, and an administrative **Create account** form. Use it to approve patient accounts and grant or restrict access.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Patient portal',
      },
      {
        type: 'paragraph',
        text: 'Patients use **My appointments** (`/patients/appointments`) and each visit record (`/patients/appointments/{id}`). They never see the general schedule, patient or doctor registers.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Theme and appearance',
      },
      {
        type: 'paragraph',
        text: 'Open **Settings** (`/settings`) to pick the theme: **Light**, **Dark** or **Device** (follow the computer setting). The selected theme uses one set of colour variables across the landing page, sign-in screens, workspace, documentation and Settings page itself. Settings also holds reduce motion, compact sidebar, high contrast, 24-hour clock, clock seconds, identity and notification preview options, and the password form. Changes save with one **Save changes** button and follow your account on every device. See [Settings & preferences](/docs/settings).',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Responsive behaviour',
      },
      {
        type: 'list',
        items: [
          'Below the large breakpoint, the sidebar becomes a slide-out drawer opened with **Menu** in the header (or the menu button inside the app).',
          'The week strip is hidden on very small screens so the timeline stays usable.',
          'Tables and timelines scroll horizontally instead of shrinking controls.',
          'Dialogs are limited to the viewport height and scroll internally, with actions fixed at the bottom.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Account, privacy & settings',
            body: 'Account lifecycle, security controls and the settings that exist as operational records.',
            href: '/docs/account-privacy',
          },
          {
            title: 'Roles & permissions',
            body: 'See exactly what each role can read and change.',
            href: '/docs/roles-permissions',
          },
        ],
      },
    ],
  },
];
