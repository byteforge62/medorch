import type { DocPage } from '../docs-types';

export const schedulingPages: DocPage[] = [
  {
    slug: 'schedules',
    category: 'core-features',
    title: 'Schedules & booking',
    description:
      'Book surgical cases, understand the conflict checks and status rules, and learn how the theatre-day workspace behaves.',
    keywords: ['booking', 'conflict', 'overlap', 'timeline', 'filters', 'case', 'create', 'edit'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'What a schedule is',
      },
      {
        type: 'paragraph',
        text: 'A schedule is the operational record of one surgical case. It stores the patient, department, theatre, surgeon, procedure, calendar date, start and end instants, status, priority and optional clinical notes. The authoritative conflict window is the half-open interval `[startTime, endTime)` — a case ending at 11:00 and another starting at 11:00 do not overlap.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Opening the workspace',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Go to Schedules',
            body: 'Click **Schedules** in the sidebar or open `/schedules`. You can link to a specific day with `?date=YYYY-MM-DD`.',
          },
          {
            title: 'Choose a day',
            body: 'Use the previous and next arrows, the date field, **Today**, or a day in the Monday–Sunday week strip. The URL updates so the selected day can be bookmarked.',
          },
          {
            title: 'Find a case',
            body: 'Type in the search field or open **Filters** to narrow by status, priority, department and theatre. Click **Clear** to remove all active filters.',
          },
          {
            title: 'Open the case brief',
            body: 'Click a case block on a theatre lane. The inspector shows case context, conflicts and the actions your role is allowed to take.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'The workspace loads the visible week, not the whole database',
        body: 'Search and filters run on the loaded day. No server-side paginated search exists, and the footer shows how many cases were loaded in the week range.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Booking a new case',
      },
      {
        type: 'paragraph',
        text: 'Only `ADMIN` can create a schedule. Click **New schedule** in the day header or **Create a schedule** in the empty inspector. The dialog has four sections: **Procedure**, **Patient and surgical team**, **Theatre and time**, and **Clinical notes**.',
      },
      {
        type: 'screenshot',
        src: '/docs/schedule-form.png',
        alt: 'Create schedule dialog with procedure, priority, patient, surgeon, department, theatre, date, start time, end time and clinical notes fields.',
        caption: 'Complete all required fields, then click Create schedule.',
        annotations: [
          { x: 28, y: 28, label: 'Procedure name and priority' },
          { x: 28, y: 45, label: 'Patient and surgeon' },
          { x: 28, y: 64, label: 'Department, theatre and time' },
          { x: 28, y: 83, label: 'Clinical notes (optional)' },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Inputs and rules',
      },
      {
        type: 'table',
        headers: ['Field', 'Required', 'Rule'],
        rows: [
          ['**Procedure name**', 'Yes', 'Trimmed text, 1–200 characters.'],
          ['**Priority**', 'Yes', '`ELECTIVE`, `URGENT` or `EMERGENCY`; defaults to Elective.'],
          ['**Patient**', 'Yes', 'Must be an existing patient record.'],
          ['**Surgeon**', 'Yes', 'Must be an `ACTIVE` user with the `DOCTOR` role.'],
          ['**Department**', 'Yes', 'Must exist and be active.'],
          ['**Operating theatre**', 'Yes', 'Must be active, belong to the selected department, and not be `MAINTENANCE` or `DISABLED`. The list narrows to the chosen department.'],
          ['**Theatre date**', 'Yes', 'Date-only value stored as a calendar key.'],
          ['**Start time / End time**', 'Yes', 'End time must be after start time. Times are interpreted in local theatre time in the form.'],
          ['**Clinical notes**', 'No', 'Up to 5,000 characters. Shown only to ADMIN and DOCTOR, and labelled Restricted.'],
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'What happens when you submit',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'The server validates the session and input',
            body: 'The route requires `schedules:create` and Zod validation. Invalid fields return a clear message, and the form keeps your entered values.',
          },
          {
            title: 'References are checked',
            body: 'The patient must exist, the department must be active, the theatre must be usable and in that department, and the surgeon must be an active doctor.',
          },
          {
            title: 'Overlaps are checked in order',
            body: 'Open schedules (not `CANCELLED` or `COMPLETED`) are checked for the theatre first, then the surgeon, then the patient. A match returns a specific 409 message, such as the theatre already being booked for that time.',
          },
          {
            title: 'The case and audit record are written',
            body: 'The schedule is created in one transaction with a `CREATE` audit record. Database exclusion constraints also reject overlapping inserts if two requests race.',
          },
          {
            title: 'The workspace refreshes',
            body: 'On success the dialog closes and the theatre day refreshes.',
          },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Conflict and timing edge cases',
      },
      {
        type: 'list',
        items: [
          '**Adjacent cases are allowed** — `09:00–11:00` and `11:00–12:00` in the same theatre, with the same surgeon or for the same patient, are valid.',
          '**Cancelled and completed cases do not block** new bookings; they are excluded from both the query and the database constraint.',
          '**Maintenance and disabled theatres disappear from booking** — they are shown disabled in the form and rejected by the server; inactive theatres are also rejected.',
          '**An incorrect theatre for the department is rejected** (`OT_ROOM_DEPARTMENT_MISMATCH`). To move a case to another department, change the department and theatre together.',
          '**A completed or cancelled case is immutable.** Both `PATCH` edit and status changes return `SCHEDULE_IMMUTABLE`.',
          '**There is no idempotency key.** Two identical non-overlapping requests create two cases. The submit button is disabled while a request is in flight, but the API does not deduplicate.',
          '**The API does not cross-check the calendar date against the interval.** The form keeps them consistent; a direct API caller could store a date that disagrees with `startTime`.',
          '**No schedule deletion, bulk actions, copy or drag-and-drop rescheduling** are implemented.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Editing an existing case',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the case',
            body: 'Select the case on the timeline and open its full detail, or click **Edit** in the inspector if your role allows it.',
          },
          {
            title: 'Click Edit schedule',
            body: 'On the case record, **Edit schedule** appears for ADMIN and DOCTOR while the case is not completed or cancelled. The detail screen loads patient, doctor, department and theatre options on first edit.',
          },
          {
            title: 'Change fields and save',
            body: 'Click **Save changes**. Every reference and the time range are re-validated, and overlaps are re-checked while excluding the case itself.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Doctors can manage any schedule',
        body: 'A doctor may edit and change the status of any schedule, not only their own cases. This is the documented permission policy (`schedules:manage`), not an oversight.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Status actions from the workspace',
      },
      {
        type: 'paragraph',
        text: 'ADMIN and DOCTOR can move a case through its lifecycle from the case record or the inspector. The buttons offered depend on the current state, and the server re-checks the transition. See [Case record & lifecycle](/docs/schedule-detail) for the full transition table.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Conflict panel and readiness warnings',
      },
      {
        type: 'paragraph',
        text: 'The workspace derives a conflict list from the loaded day and reference data: confirmed double allocations for theatre, surgeon or patient; staff double allocation; unreleased equipment on overlapping cases; unavailable theatres; inactive surgeons; missing staff; and invalid time ranges. Items are labelled as confirmed conflicts or warnings.',
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Advisory only',
        body: 'The panel helps you spot unsafe data, including rows created outside the normal UI. The server and database remain the authority for new bookings. Staff overlaps are reported here but are never blocked.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Case record & lifecycle',
            body: 'Status transitions, notes, theatre team and equipment on one record.',
            href: '/docs/schedule-detail',
          },
          {
            title: 'Roles & permissions',
            body: 'See which roles can create, edit and move cases.',
            href: '/docs/roles-permissions',
          },
        ],
      },
    ],
  },
  {
    slug: 'schedule-detail',
    category: 'core-features',
    title: 'Case record & lifecycle',
    description:
      'Manage one surgical case: read the record, move it through allowed statuses, add case notes, assign the theatre team, and attach or release equipment.',
    keywords: ['detail', 'status', 'notes', 'staff', 'equipment', 'lifecycle', 'complete', 'cancel', 'delay'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Opening a case record',
      },
      {
        type: 'paragraph',
        text: 'Open `/schedules/{id}` from a timeline block, an inspector link or a patient or doctor timeline. The record loads the case, staff and equipment together. Every action refreshes the case and shows failures inline without erasing the loaded data.',
      },
      {
        type: 'screenshot',
        src: '/docs/case-detail.png',
        alt: 'Case detail screen with the case header, case facts, clinical notes, case notes, case controls, theatre team and equipment panels.',
        caption: 'The case record keeps identity, notes, lifecycle controls and resource assignments in one view.',
        annotations: [
          { x: 30, y: 20, label: 'Case header with procedure, status and priority' },
          { x: 30, y: 44, label: 'Case facts and clinical notes' },
          { x: 76, y: 55, label: 'Case controls for edit and status' },
          { x: 76, y: 78, label: 'Theatre team and equipment assignments' },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Record sections',
      },
      {
        type: 'table',
        headers: ['Section', 'What it contains', 'Who can act on it'],
        rows: [
          [
            '**Header**',
            'Procedure, status, priority, patient, date, theatre time and location.',
            'Everyone who can read the case.',
          ],
          [
            '**Case facts**',
            'Patient name and code, surgeon name and email, department, theatre (links to the theatre register), scheduled start and end.',
            'ADMIN, DOCTOR, and assigned OT_STAFF. OT staff receive a redacted view.',
          ],
          [
            '**Clinical notes**',
            'The restricted clinical notes entered on the schedule.',
            'ADMIN and DOCTOR only. Hidden from OT staff.',
          ],
          [
            '**Case notes**',
            'Timestamped operational notes with author name, edit and delete.',
            'ADMIN and DOCTOR; only the author can edit or delete a note.',
          ],
          [
            '**Case controls**',
            'Edit schedule and the allowed status actions for the current state.',
            'ADMIN and DOCTOR, except terminal cases cannot be edited.',
          ],
          [
            '**Theatre team**',
            'Assigned staff with role and email, plus administrator assign and remove controls.',
            'Read by case readers; assign and remove are ADMIN only.',
          ],
          [
            '**Equipment**',
            'Assigned items with category, serial, and assigned or released time, with a link to the equipment register.',
            'Read by case readers; assign and release are ADMIN only.',
          ],
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Case lifecycle',
      },
      {
        type: 'paragraph',
        text: 'Status changes follow a fixed transition graph. The screen shows only valid next actions, and the API rejects anything else with a `409`.',
      },
      {
        type: 'table',
        headers: ['Current status', 'Available actions (buttons)', 'Next status'],
        rows: [
          ['**Scheduled**', '**Confirm**, **Cancel**', 'Confirmed, Cancelled'],
          ['**Confirmed**', '**Start procedure**, **Mark delayed**, **Cancel**', 'In progress, Delayed, Cancelled'],
          ['**In progress**', '**Mark delayed**, **Mark complete**', 'Delayed, Completed'],
          ['**Delayed**', '**Reconfirm**, **Resume**, **Cancel**', 'Confirmed, In progress, Cancelled'],
          ['**Completed**', 'No actions (terminal)', '—'],
          ['**Cancelled**', 'No actions (terminal)', '—'],
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Terminal states cannot be reversed',
        body: '**Mark complete**, **Mark delayed** and **Cancel** ask for confirmation. Completed and cancelled cases cannot be edited or moved again. Staff and equipment stay attached; equipment release is a separate manual action and does not happen automatically.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Concurrency and edge cases',
      },
      {
        type: 'list',
        items: [
          'If someone else changes the status first, your request returns a conflict asking you to refresh and retry.',
          'The server checks the current status and uses a compare-and-set update, so two simultaneous transitions cannot both succeed.',
          'Completing or cancelling a case removes it from conflict blocking immediately; its staff, equipment and notes remain on the record.',
          'There is no push or live feed. Other screens reflect the new status on their next load or refresh.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Adding and managing case notes',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Write a note',
            body: 'Scroll to **Case notes**, type into **Add a note** (up to 5,000 characters), and click **Add note**.',
          },
          {
            title: 'Edit your note',
            body: 'Click **Edit**, change the text and click **Save note**. The note records that you are its author.',
          },
          {
            title: 'Delete your note',
            body: 'Click **Delete** and confirm. The note is removed permanently.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Author-only editing',
        body: 'Only the note’s author can edit or delete it, even if the caller is an administrator. Notes are returned newest first. OT staff cannot read case notes at all, and a failed create keeps your text in the textarea.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Assigning the theatre team',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Choose a person and role',
            body: 'As an administrator, open **Theatre team**, select an active user who is not already on the case, choose a staff role, and click **Assign**.',
          },
          {
            title: 'Remove an assignment',
            body: 'Click **Remove** beside a team member. The assignment is deleted and audited.',
          },
        ],
      },
      {
        type: 'table',
        headers: ['Staff role', 'Account requirement'],
        rows: [
          ['`SURGEON`', 'User role `DOCTOR` **and** an existing doctor profile.'],
          ['`ANESTHETIST`', 'User role `DOCTOR` **and** an existing doctor profile.'],
          ['`NURSE`', 'User role `OT_STAFF`.'],
          ['`TECHNICIAN`', 'User role `OT_STAFF`.'],
          ['`OTHER`', 'User role `OT_STAFF`.'],
        ],
      },
      {
        type: 'list',
        items: [
          'The same person cannot hold the same role twice on one case. A second attempt returns a conflict saying the user is already assigned with that role.',
          'An administrator account cannot be assigned as theatre staff, and a doctor cannot be assigned as a nurse.',
          'A user must be `ACTIVE`. Inactive, pending, suspended or rejected accounts are rejected.',
          'One person may hold two **different** roles on the same case.',
          'Staff overlap is **not blocked**. A person can be assigned to two overlapping cases; the workspace reports it as an advisory warning only.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Assigning and releasing equipment',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Assign an available item',
            body: 'As an administrator, open **Equipment**, select an item whose status is Available, and click **Assign**. The item is claimed as In use in the same transaction as the assignment.',
          },
          {
            title: 'Release the item',
            body: 'Click **Release** on an active assignment. The assignment receives a release timestamp. If no other active assignment remains, the item returns to Available.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Global claim, not an interval check',
        body: 'Equipment assignment claims a globally Available item. Once assigned, the item cannot be claimed by any other case until released, even for non-overlapping windows. Releasing an already released assignment, or assigning a non-available item, returns a conflict. There is no equipment interval conflict detection.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'OT staff view and redaction',
      },
      {
        type: 'paragraph',
        text: 'Theatre staff can open a case only if they are assigned to it; otherwise the API answers `404`. Their view redacts clinical notes, all case notes, and patient email, phone, date of birth and gender. Staff and equipment lists remain visible for the assigned case.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Schedules & booking',
            body: 'Inputs, conflict rules and the theatre-day workspace.',
            href: '/docs/schedules',
          },
          {
            title: 'Patient portal',
            body: 'What patients see for their own appointments.',
            href: '/docs/patient-portal',
          },
        ],
      },
    ],
  },
];
