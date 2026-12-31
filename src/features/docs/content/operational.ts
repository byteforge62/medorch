import type { DocPage } from '../docs-types';

export const operationalPages: DocPage[] = [
  {
    slug: 'alerts',
    category: 'core-features',
    title: 'Alerts',
    description:
      'Read, mark, dismiss, edit and dispatch in-app alerts, and understand who can address an alert to whom.',
    keywords: ['alert', 'signal', 'notify', 'unread', 'severity', 'dismiss', 'dispatch'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'What alerts are',
      },
      {
        type: 'paragraph',
        text: 'An alert is a persisted in-app message addressed to one user, optionally linked to a schedule. It has a signal type (`SCHEDULE`, `RESOURCE`, `SYSTEM` or `MAINTENANCE`), a severity (`INFO`, `WARNING` or `CRITICAL`), a title (up to 200 characters), a message (up to 1,000 characters), and read state. All four roles can read alerts addressed to them.',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Alerts are never generated automatically',
        body: 'No schedule, theatre or equipment event creates an alert, and there is no trigger, job or service hook. Alerts come only from the deterministic seed or from a user dispatching one manually. Alerts are not emails, SMS or push notifications.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Opening the register',
      },
      {
        type: 'paragraph',
        text: 'Open **Alerts** in the sidebar or `/alerts`. The **Alert register** is ordered unread first, then newest. The header shows `unread · on file` counts, and the All/Unread filter shows counts for each view. Administrators see the recipient on every row; other roles see only their own alerts.',
      },
      {
        type: 'screenshot',
        src: '/docs/alerts-register.png',
        alt: 'Alerts page with the All/Unread filter, unread-first alert list with severity badges, and the Mark read, Dismiss and New alert controls.',
        caption: 'The alert register orders unread signals first and keeps read items for reference.',
        annotations: [
          { x: 25, y: 28, label: 'All and Unread filters with counts' },
          { x: 50, y: 50, label: 'Severity badge, type, timestamp and linked case' },
          { x: 82, y: 22, label: 'New alert (ADMIN, DOCTOR, OT_STAFF)' },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Reading and clearing alerts',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the alert',
            body: 'Read the title, message, severity, type, timestamp and linked procedure (if any).',
          },
          {
            title: 'Mark it read',
            body: 'Click **Mark read**. The item becomes read and stays in the register. Click **Mark all read** in the header to mark every unread alert assigned to you in one action.',
          },
          {
            title: 'Dismiss it',
            body: 'Click **Dismiss** to delete the alert permanently. There is no archive or undo. The row is removed from the list on success.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'The header bell is a shortcut',
        body: 'The alert bell in the app header opens a compact alert centre with recent alerts and the unread count, plus links to the full register.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Dispatching a new alert',
      },
      {
        type: 'paragraph',
        text: 'ADMIN, DOCTOR and OT_STAFF can create alerts from **New alert**. The composer opens a dialog with the following fields.',
      },
      {
        type: 'table',
        headers: ['Field', 'Required', 'Rule'],
        rows: [
          ['**Recipient**', 'Yes', 'Administrators choose any user. For every other role, the recipient is fixed to the caller even if a request names someone else.'],
          ['**Signal type**', 'Yes', '`SCHEDULE`, `RESOURCE`, `SYSTEM` or `MAINTENANCE`.'],
          ['**Severity**', 'Yes', '`INFO`, `WARNING` or `CRITICAL`; defaults to Info.'],
          ['**Linked case**', 'No', 'Optional link to an accessible schedule.'],
          ['**Title**', 'Yes', 'Up to 200 characters.'],
          ['**Message**', 'Yes', 'Up to 1,000 characters.'],
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open New alert',
            body: 'Click **New alert** in the page header. The dialog loads recipient options (administrators only) and schedule options.',
          },
          {
            title: 'Complete the signal',
            body: 'Choose the recipient, type, severity and optional linked case, then write a clear title and message.',
          },
          {
            title: 'Dispatch',
            body: 'Click **Dispatch alert**. The alert is persisted with its audit record and appears at the top of the register.',
          },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Editing and permissions',
      },
      {
        type: 'paragraph',
        text: 'Only administrators see **Edit** on an alert. Editing changes severity, title and message; the recipient, signal type and linked case cannot be changed after dispatch.',
      },
      {
        type: 'table',
        headers: ['Operation', 'ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
        rows: [
          ['Read own alerts', 'Yes', 'Yes', 'Yes', 'Yes'],
          ['Read all alerts', 'Yes', '—', '—', '—'],
          ['Create for self', 'Yes', 'Yes', 'Yes', '—'],
          ['Create for others', 'Yes', '—', '—', '—'],
          ['Edit any alert', 'Yes', '—', '—', '—'],
          ['Edit own alert', 'Yes', 'Yes', 'Yes', 'Yes'],
          ['Dismiss any alert', 'Yes', '—', '—', '—'],
          ['Dismiss own alert', 'Yes', 'Yes', 'Yes', 'Yes'],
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
          'Non-administrators can read, mark read, edit and dismiss only alerts where `userId` matches their own account. Query filters cannot widen that scope.',
          'Marking an alert read twice is harmless. Marking it unread clears the read timestamp.',
          'The API is **not idempotent**. Dispatching the same alert twice creates two rows. The submit button is disabled while the request is in flight.',
          'Dismissal is a hard delete. Deleting a user or schedule also cascades to linked alerts.',
          'There is no pagination on the alert list and no automatic alert generation.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Dashboards',
            body: 'See the alert decision queue and unread counts on the admin dashboard.',
            href: '/docs/dashboards',
          },
          {
            title: 'Roles & permissions',
            body: 'Compare alert permissions and ownership rules.',
            href: '/docs/roles-permissions',
          },
        ],
      },
    ],
  },
  {
    slug: 'dashboards',
    category: 'core-features',
    title: 'Dashboards',
    description:
      'Understand the four role dashboards, the real registers behind every figure, and what the boards do not claim.',
    keywords: ['dashboard', 'analytics', 'metrics', 'admin', 'doctor', 'ot staff', 'patient', 'operations'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'One route, four dashboards',
      },
      {
        type: 'paragraph',
        text: '`/dashboard` checks your session and renders one of four views: administrator, doctor, theatre staff or patient. There is no analytics endpoint and no cached aggregate. Every figure is computed in the browser from operational API responses, so it is only as current as the last request.',
      },
      {
        type: 'list',
        items: [
          'No hospital-wide KPI, financial figure, patient outcome or safety score is shown.',
          'No utilisation percentage is invented, because the data model has no capacity-time denominator.',
          'The seven-day load chart counts actual booked rows; it does not smooth or predict.',
          'There is no live push. Refresh the page or click **Refresh picture** after changes in another tab.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Administrator dashboard',
      },
      {
        type: 'paragraph',
        text: 'The administrator dashboard is the operational control board. It loads theatres, schedules, case details, equipment, alerts, doctors, accounts and recent audit events, and reports each failed source as unavailable instead of guessing.',
      },
      {
        type: 'screenshot',
        src: '/docs/dashboard-overview.png',
        alt: 'Administrator dashboard showing metric cards, the seven-day load chart, operational attention list, theatre operations board, alert decision queue and activity feed.',
        caption: 'Administrator dashboard: counts come from the operational registers, not a warehouse.',
        annotations: [
          { x: 30, y: 22, label: 'Open cases, theatres ready, unread alerts and equipment ready' },
          { x: 30, y: 45, label: 'Seven-day load and operational attention' },
          { x: 72, y: 48, label: 'Theatre operations board and alert decision queue' },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Computed figures',
      },
      {
        type: 'list',
        items: [
          '**Open cases** — schedules not marked completed or cancelled, with today’s count and bookings for the next seven days.',
          '**Seven-day load** — one column per day counting non-cancelled schedules by start date.',
          '**Theatres ready** — active theatres whose status is Available, out of all active theatres.',
          '**Unread alerts** — unread count with critical, warning and info breakdown.',
          '**Equipment ready** — available items out of all items, with available, in use, maintenance and retired breakdown.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Panels and when to use them',
      },
      {
        type: 'table',
        headers: ['Panel', 'What it shows', 'Use it to'],
        rows: [
          ['**Operational attention**', 'Out-of-service theatres, maintenance due, inactive surgeons, unassigned staff and unread critical alerts.', 'Decide what needs action first.'],
          ['**Theatre operations board**', 'Today’s cases per theatre, recorded state and next case.', 'See room pressure and today’s flow.'],
          ['**Alert decision queue**', 'Unread alerts with mark-read and a link to the register.', 'Clear signals that need review.'],
          ['**Surgical schedule timeline**', 'Upcoming and in-progress cases with detail context.', 'Scan the upcoming list.'],
          ['**Workforce overview**', 'Account and doctor counts with assignment context.', 'Check staffing shape.'],
          ['**Equipment readiness**', 'Status and maintenance pressure.', 'Spot equipment constraints.'],
          ['**Operational activity feed**', 'Recent audit records and the total count.', 'See who changed what recently.'],
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Partial operational picture',
        body: 'If one source fails, it renders as unavailable (`—`) and is named in a **Partial operational picture** notice. If every core source fails, an explicit panel says no conclusion can be drawn. **Refresh picture** refetches everything; relative times update every minute.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Doctor dashboard',
      },
      {
        type: 'paragraph',
        text: 'The doctor dashboard is the **Day plan**. It loads the signed-in doctor’s surgeon cases and locates their own profile inside the readable doctor directory.',
      },
      {
        type: 'list',
        items: [
          '**Clinician strip** — name, specialisation, department, licence, contact and profile link, or a clear no-profile message.',
          '**Metrics** — open cases, in theatre, priority cases (urgent or emergency) and completed cases.',
          '**Next case** — the next focus panel with priority, status, procedure, department, time, patient and theatre, plus a link to the full case.',
          '**Run sheet** — all assigned procedures in time order, with Today markers, links to each case, and terminal cases dimmed at the foot.',
        ],
      },
      {
        type: 'screenshot',
        src: '/docs/doctor-day-plan.png',
        alt: 'Doctor dashboard showing the clinician strip, case metrics, the next case focus panel and the day run sheet.',
        caption: 'The doctor dashboard orders assigned procedures with the next case first.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'OT staff dashboard (Theatre command)',
      },
      {
        type: 'paragraph',
        text: 'The theatre staff dashboard shows room state first, then the day as a timeline. Every figure below the header is derived from your assignments, using your staff case list and the case detail for today’s theatres.',
      },
      {
        type: 'list',
        items: [
          '**Metrics** — live now, open cases, priority cases and theatres on your list.',
          '**Theatre board** — one card per theatre you are assigned in, with a state derived from case status (In theatre, Next up, Booked or Free today) and a day segment bar.',
          '**Equipment in your theatres** — item, category, serial, room, case, register status, release state and a link to the case. Partial failures are named.',
          '**Today in theatre** — one lane per theatre with hour marks, a now line and blocks proportional to recorded duration.',
          '**My assignments** — your role on each case, today first, then later dates.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Patient dashboard',
      },
      {
        type: 'paragraph',
        text: 'The patient dashboard shows a greeting, the next appointment with countdown and date block, the doctor\u2019s before and after visit notes for that appointment, a **Your prescriptions** panel, an **Online consultation** panel that the patient uses to request a remote consultation, later upcoming and past appointments, notifications with mark-read, and a record summary. It renders only what the portal endpoints return.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Related paths and limits',
      },
      {
        type: 'list',
        items: [
          '`/admin` is a historical path that redirects to `/dashboard`; there is no separate admin dashboard.',
          'Dashboard data is aggregated in the browser from several full-register requests. This is transparent but does not scale to large registers.',
          'Empty registers render explanatory empty states, not zeroed charts. Loading states and per-source error states are explicit.',
          'There is no export, print or saved report.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Alerts',
            body: 'How the alert decision queue is cleared and who owns alerts.',
            href: '/docs/alerts',
          },
          {
            title: 'Audit trail',
            body: 'Filter the full ledger behind the activity feed.',
            href: '/docs/audit-trail',
          },
        ],
      },
    ],
  },
];
