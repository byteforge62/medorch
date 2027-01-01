import type { DocPage } from '../docs-types';

export const patientCarePages: DocPage[] = [
  {
    slug: 'patient-care',
    category: 'core-features',
    title: 'Patient notes, prescriptions & consultations',
    description:
      'How doctors add before-visit and after-visit notes, issue prescriptions, and how patients start consultation requests with the body map and triage.',
    keywords: [
      'patient care',
      'instructions',
      'before visit',
      'after visit',
      'do',
      'do not',
      'prescription',
      'medicine',
      'consultation',
      'triage',
      'body map',
      'symptoms',
      'department',
    ],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Before-visit and after-visit notes',
      },
      {
        type: 'paragraph',
        text: 'A doctor writes two instruction sheets for a case: one for **before the visit** and one for **after the visit**. Each sheet has a **Do** list, a **Do not** list and an optional note. The patient reads them on the **Visit notes** page (`/visit-notes`).',
      },
      {
        type: 'table',
        headers: ['Rule', 'What happens'],
        rows: [
          [
            'One sheet per case and phase',
            'Saving the before sheet again replaces the earlier before sheet. The same applies to the after sheet.',
          ],
          [
            'Who writes it',
'ADMIN and DOCTOR on the dedicated instructions page at `/schedules/{id}/instructions`.',
          ],
          [
            'Input rules',
            'Up to 20 points in each list (one point per line, 300 characters each) and an optional note up to 2,000 characters. At least one point or the note is required.',
          ],
          [
            'Patient alert',
            'When the doctor saves a sheet, the patient account linked to the record receives an alert.',
          ],
          [
            'Visibility',
            'Only the patient who owns the appointment can read the notes through `/api/me/instructions`.',
          ],
        ],
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Doctor: open the instructions page',
            body: 'Open the case, then click **Patient instructions** (or open `/schedules/{id}/instructions`).',
          },
          {
            title: 'Doctor: fill the sheet',
            body: 'Write one point per line in **Do** and **Do not**, add an optional note, then click **Save before notes** or **Save after notes**.',
          },
          {
            title: 'Patient: read the notes',
            body: 'Open **Visit notes** in the sidebar (`/visit-notes`). All before and after visit notes for your appointments are listed there.',
          },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Prescriptions',
      },
      {
        type: 'paragraph',
        text: 'A doctor can issue a prescription for a case. A prescription holds one or more medicines and an optional advice line.',
      },
      {
        type: 'table',
        headers: ['Field', 'Required', 'Rule'],
        rows: [
          ['**Medicine name**', 'Yes', 'Trimmed text, 1–200 characters.'],
          ['**Dosage**', 'Yes', 'For example `500 mg`.'],
          ['**Frequency**', 'Yes', 'For example `Twice a day`.'],
          ['**Duration**', 'Yes', 'For example `5 days`.'],
          ['**Timing or note**', 'No', 'For example `After food` (up to 300 characters).'],
          ['**Advice**', 'No', 'Up to 2,000 characters for the prescription as a whole.'],
          ['**Status**', '—', '`ACTIVE` when issued. A doctor or administrator can set `COMPLETED` or `CANCELLED`.'],
        ],
      },
      {
        type: 'list',
        items: [
          'On the dedicated prescriptions page of a case (`/schedules/{id}/prescriptions`), an authorised doctor sees the issued prescriptions and adds up to 20 medicines per prescription.',
          'The patient reads all prescriptions on the **Prescriptions** page (`/prescriptions`).',
          'When a prescription is issued, the linked patient account receives an alert.',
          'Patients read their own prescriptions through `/api/me/prescriptions`; they cannot create, edit or delete one.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Consultations and triage',
      },
      {
        type: 'paragraph',
        text: 'A patient starts a consultation request from **Consultations** in the sidebar (`/consultations`). The page shows an anatomical body map: the male and female body side by side, a **Front / Back** switch and a **Body parts / Internal organs** layer switch. The patient taps a body part or an organ, then picks symptoms from the list for that area. The server picks the department by majority vote of the selected symptom tags. The selected tags are saved as keywords on the request.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Request rules',
      },
      {
        type: 'list',
        items: [
          'A request needs a chief complaint of at least 3 characters and at most 2,000 characters.',
          'Symptom tags come from the triage list (`/api/triage/symptoms`). Each tag belongs to one body region and one department.',
          'When the selected tags resolve to a department, the request starts as **Assigned** to that department.',
          'When no tag resolves a department (free text only, or a region with no tags), the request starts as **Waiting for triage** with no department.',
          '**I\u2019m not sure / Whole body** sends the request to **General Medicine**.',
          'The patient sees all own requests under **Your consultations** with status, department, doctor, selected symptoms and sent time.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Triage flow',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the triage queue',
            body: 'An administrator or theatre staff member opens **Consultations** (`/consultations`). Requests without a department appear in the **Triage queue** with complaint, symptoms and sent time.',
          },
          {
            title: 'Assign department and doctor',
            body: 'Choose a department, optionally choose a doctor in that department, add an optional note and click **Assign**. The request becomes **Assigned**.',
          },
          {
            title: 'Refer a patient',
            body: 'On the **Triaged consultations** list, a doctor or administrator can click **Refer / transfer department**, choose the new department and optional doctor, add a reason and click **Refer patient**. The complaint and tags never change. Each triage and referral writes a history line.',
          },
        ],
      },
      {
        type: 'table',
        headers: ['Status', 'Meaning'],
        rows: [
          ['`PENDING_TRIAGE`', 'Waiting for triage. The request has no department yet.'],
          ['`ASSIGNED`', 'A department is set. An administrator or staff member assigned it, or the symptom tags resolved it automatically.'],
          ['`IN_PROGRESS`', 'The doctor is handling the consultation.'],
          ['`COMPLETED`', 'The consultation is done.'],
          ['`CANCELLED`', 'The consultation was cancelled.'],
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Closed consultations cannot change',
        body: 'A completed or cancelled consultation cannot be referred again. Triage and referral return `409 CONSULTATION_CLOSED`.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Rules and scope',
      },
      {
        type: 'table',
        headers: ['Area', 'ADMIN', 'DOCTOR', 'OT_STAFF', 'PATIENT'],
        rows: [
          ['Before and after visit notes (write)', 'Yes', 'Yes', '—', '—'],
          ['Own visit notes (read)', '—', '—', '—', 'Yes'],
          ['Prescriptions (write)', 'Yes', 'Doctor’s own prescriptions', '—', '—'],
          ['Own prescriptions (read)', '—', '—', '—', 'Yes'],
          ['Consultation requests (create)', '—', '—', '—', 'Yes'],
          ['Consultations (list triaged and refer)', 'Yes', 'Yes', '—', '—'],
          ['Triage queue (assign department and doctor)', 'Yes', '—', 'Yes', '—'],
          ['Own consultations (read)', '—', '—', '—', 'Own requests only'],
        ],
      },
      {
        type: 'list',
        items: [
          'The patient record is always resolved from the signed-in account. A caller-supplied patient id is never accepted.',
          'Only patients can create a consultation request. Triage and referral need `triage:manage` or `triage:refer`.',
          'A referral target department and doctor must be active.',
          'Every save writes an audit record with the actor, action and time.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'API routes',
      },
      {
        type: 'table',
        headers: ['Route', 'Method', 'Who', 'Purpose'],
        rows: [
          ['`/api/schedules/{id}/instructions`', '`GET`, `PUT`', 'ADMIN, DOCTOR (patient: own read)', 'Read or save the before and after notes for a case.'],
          ['`/api/schedules/{id}/prescriptions`', '`GET`, `POST`', 'ADMIN, DOCTOR', 'List or issue prescriptions for a case.'],
          ['`/api/prescriptions/{id}`', '`PATCH`', 'ADMIN, issuing doctor', 'Change a prescription status to `ACTIVE`, `COMPLETED` or `CANCELLED`.'],
          ['`/api/triage/symptoms`', '`GET`', 'All roles', 'List symptom tags by body region and department.'],
          ['`/api/triage/queue`', '`GET`', 'ADMIN, OT_STAFF', 'List requests without a department.'],
          ['`/api/consultations`', '`GET`, `POST`', 'All roles (create: PATIENT)', 'List own or triaged consultations, or create a request.'],
          ['`/api/consultations/{id}/triage`', '`PATCH`', 'ADMIN, OT_STAFF', 'Assign a department and an optional doctor.'],
          ['`/api/consultations/{id}/refer`', '`POST`', 'ADMIN, DOCTOR', 'Refer a consultation to another department or doctor.'],
          ['`/api/me/instructions`', '`GET`', 'PATIENT', 'Read notes for the signed-in patient’s appointments.'],
          ['`/api/me/prescriptions`', '`GET`', 'PATIENT', 'Read the signed-in patient’s prescriptions.'],
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Patient portal',
            body: 'Appointments, dashboard and privacy for patients.',
            href: '/docs/patient-portal',
          },
          {
            title: 'Settings & preferences',
            body: 'Theme, motion, layout, privacy and password controls.',
            href: '/docs/settings',
          },
        ],
      },
    ],
  },
  {
    slug: 'settings',
    category: 'account-access',
    title: 'Settings & preferences',
    description:
      'Open Settings to change theme, motion, layout, contrast, clock, privacy and password. One Save changes button stores every preference on your account for all devices.',
    keywords: ['settings', 'preferences', 'theme', 'dark mode', 'light', 'device', 'contrast', 'motion', 'compact sidebar', 'clock', 'privacy', 'password'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Opening Settings',
      },
      {
        type: 'paragraph',
        text: 'Open **Settings** in the sidebar or go to `/settings`. Every signed-in role has the page. Your choices are stored on your MedOrch account, so the same theme and options follow you to a new device.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'How saving works',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Change any option',
            body: 'Theme cards and switches edit a local draft. Nothing is stored yet.',
          },
          {
            title: 'Click Save changes',
            body: 'The button in the page header is enabled only when something changed. It sends every preference in one request to `PATCH /api/me/preferences`.',
          },
          {
            title: 'See it at once',
            body: 'The new theme, contrast and motion apply immediately across the workspace, and the saved value is used on the next page load, including the landing page, sign-in screens and documentation.',
          },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Appearance',
      },
      {
        type: 'table',
        headers: ['Option', 'Values', 'Effect'],
        rows: [
          [
            '**Theme**',
            '**Light**, **Dark**, **Device**',
            'Light uses bright porcelain surfaces. Dark uses lower-light surfaces. Device follows the operating system setting. The default is Device.',
          ],
          [
            '**Reduce motion**',
            'On / Off',
            'Turns off entrance animations, transitions and moving accents across the workspace.',
          ],
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Workspace & display',
      },
      {
        type: 'table',
        headers: ['Option', 'Values', 'Effect'],
        rows: [
          ['**Compact sidebar**', 'On / Off', 'Shows icons only in the desktop sidebar to free horizontal space.'],
          ['**High contrast**', 'On / Off', 'Uses stronger text and border contrast across the workspace.'],
          ['**24-hour clock**', 'On / Off', 'Shows the header clock in 24-hour time, or in AM and PM when off.'],
          ['**Show seconds in clock**', 'On / Off', 'Adds seconds to the header clock.'],
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Privacy',
      },
      {
        type: 'table',
        headers: ['Option', 'Values', 'Effect'],
        rows: [
          ['**Show my name in the header and sidebar**', 'On / Off', 'When off, your name, role and initials are hidden for shared workstations. Sign out stays available.'],
          ['**Show notification previews**', 'On / Off', 'When off, alert popups and dashboard feeds show a neutral message instead of alert titles and details.'],
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Dark and Device themes',
        body: 'All screens read one set of theme variables, so the selected theme applies to the landing page, sign-in screens, workspace pages, documentation and the Settings page itself. Device uses the light or dark setting of the computer.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Changing your password',
      },
      {
        type: 'paragraph',
        text: 'The **Password** panel on Settings is separate from **Save changes**. Enter your current password, a new password of 12–128 characters, and the same new password again, then click **Update password**. The password must differ from the current one.',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'A password change signs you out everywhere',
        body: 'After a successful change, every session for the account is invalidated, including this one. Sign in again with the new password. Use **Request a reset link** if you do not know your current password.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Account, privacy & settings',
            body: 'Account lifecycle, session rules and privacy boundaries.',
            href: '/docs/account-privacy',
          },
          {
            title: 'Workspace & interface tour',
            body: 'Where each page and control lives.',
            href: '/docs/interface-tour',
          },
        ],
      },
    ],
  },
];
