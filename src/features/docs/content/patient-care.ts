import type { DocPage } from '../docs-types';

export const patientCarePages: DocPage[] = [
  {
    slug: 'patient-care',
    category: 'core-features',
    title: 'Patient notes, prescriptions & online consultation',
    description:
      'How doctors add before-visit and after-visit notes, issue prescriptions, and answer online consultation requests that patients start from the consultation page.',
    keywords: [
      'patient care',
      'instructions',
      'before visit',
      'after visit',
      'do',
      'do not',
      'prescription',
      'medicine',
      'online consultation',
      'teleconsultation',
      'video',
      'doctor availability',
      'consultancy',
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
        text: 'A doctor can issue a prescription for a case or for an online consultation. A prescription holds one or more medicines and an optional advice line.',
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
        text: 'Online consultation',
      },
      {
        type: 'paragraph',
        text: 'An online consultation is a remote request that the patient starts on the dedicated **Online consultation** page (`/consultancy`) when a hospital visit is not needed. The page guides the patient through three steps: choose the problem area, choose an available doctor in that area, then describe the problem. After the request, the patient and the doctor discuss the problem in a private message thread on the same page. The doctor schedules a time and a video link, or declines the request. The same flow also handles a **hospital visit** request: the patient asks for an in-person visit, and the doctor accepts it with a visit time, or declines it with a reason.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Doctor availability switch',
      },
      {
        type: 'list',
        items: [
          'Every doctor profile has one availability flag for online consultations. The default is **Available**.',
          'The **Consultancy** page (`/consultations`) has an **Available for online / Paused for online** switch. It calls `GET` and `PATCH /api/me/consultancy-availability` with `{ "available": true | false }`.',
          'When a doctor is **Paused**, `GET /api/me/doctors` does not include that doctor, so the patient doctor list and category counts hide them for online consultations. Hospital visit requests still reach a paused doctor.',
          'A direct request to a paused doctor is rejected with status `409`: "This doctor is not accepting online consultations right now."',
          'Existing requests stay visible to the doctor so they can still be answered or closed.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Patient flow',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the consultation page',
            body: 'Click **Online consultation** in the sidebar. The page is `/consultancy`.',
          },
          {
            title: 'Choose the problem area',
            body: 'Click **New request**. Step 1 shows one card for each department of the available doctors, for example Orthopaedics, with the number of available doctors. Paused doctors and empty categories do not appear.',
          },
          {
            title: 'Choose a doctor',
            body: 'Step 2 lists only the available doctors in the chosen area, with name and specialisation. Click **Change problem area** to go back.',
          },
          {
            title: 'Choose online or hospital visit',
            body: 'Step 3 offers **Online consultation** (video from home) or **Hospital visit** (meet the doctor in person).',
          },
          {
            title: 'Describe the problem',
            body: 'Step 3 asks for the reason (required, 3–1,000 characters), optional symptoms and an optional preferred time. Click **Send request** or **Request visit**.',
          },
          {
            title: 'Not satisfied? Request a visit',
            body: 'On an online consultation, click **Request a hospital visit with (doctor)**. The form opens with the same doctor and the problem filled in. A hospital visit request is not blocked when the doctor paused online consultations.',
          },
          {
            title: 'Discuss the problem',
            body: 'The new request opens in **Consultation and discussion**. Write messages to the doctor in the **Problem discussion** thread. The doctor receives an alert for each message, and the patient receives an alert for each doctor reply.',
          },
          {
            title: 'Wait for the doctor',
            body: 'The request starts as **Requested**. The doctor can schedule a time, decline, or later cancel. The patient receives an alert for each change.',
          },
          {
            title: 'Join or cancel',
            body: 'When the doctor sets a time and a meeting link, the page shows the time and a **Join video consultation** button. The patient can cancel an open request at any time.',
          },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Hospital visit request rules',
      },
      {
        type: 'list',
        items: [
          'The request type is stored in `mode`: `ONLINE` (default) or `OFFLINE`.',
          'A hospital visit request uses the same fields and statuses as an online consultation. The **Consultancy** page labels it **Hospital visit**.',
          'Pausing online consultations does not block a hospital visit request. The doctor must still be an `ACTIVE` account with a doctor profile.',
          'The doctor accepts a visit with a visit time (**Accept visit**). There is no meeting link field for a visit.',
          'The doctor can decline with a reason. The patient reads the reason on the consultation page.',
          'An accepted visit shows the visit time and a note to go to the hospital at that time. There is no **Join video consultation** button.',
          'The patient can send **Request a hospital visit with (doctor)** from any online consultation. The form opens at step 3 with the same doctor and the problem reason filled in.',
          'Alerts use the words "hospital visit" for a visit request, its schedule, completion, cancellation and decline.',
        ],
      },
      {
        type: 'table',
        headers: ['Status', 'Meaning'],
        rows: [
          ['`REQUESTED`', 'The patient sent the request. It waits for the doctor.'],
          ['`SCHEDULED`', 'The doctor accepted the request with a date and time. An online consultation can also have a meeting link. A hospital visit shows a visit time.'],
          ['`COMPLETED`', 'The consultation is closed. Advice added by the doctor stays readable.'],
          ['`CANCELLED`', 'The patient or the doctor cancelled the request before completion.'],
          ['`DECLINED`', 'The doctor declined the request. The doctor can add a short response.'],
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Doctor flow',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Read the request',
            body: 'Open **Consultancy** in the sidebar (`/consultations`). It lists requests for the signed-in doctor and the availability switch. The consultations API also lets an administrator read and answer any request.',
          },
          {
            title: 'Accept or decline',
            body: 'Set the **Consultation time** (or visit time) and, for an online consultation, an optional **Meeting link**, then click **Schedule** or **Accept visit**. To refuse a new request, write the **Reply or decline reason** and click **Decline**. The patient sees the reason on the consultation page.',
          },
          {
            title: 'Complete or cancel',
            body: 'For a scheduled request, click **Mark completed** after the call, or **Cancel** if it will not happen.',
          },
          {
            title: 'Reply in the discussion',
            body: 'Click **Discussion** on a request on the **Consultancy** page (`/consultations`) to open the message thread. Write a reply and click **Send**. Closed requests show the thread as read-only.',
          },
          {
            title: 'Issue a prescription (optional)',
            body: '`POST /api/consultancies/{id}/prescriptions` creates a prescription linked to the consultation. The patient sees it on the **Prescriptions** page (`/prescriptions`).',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Closed requests cannot change',
        body: 'Once a request is Completed, Cancelled or Declined it is closed. Scheduling, completing or sending a message on it returns `409 CONSULTANCY_CLOSED`.',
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
          ['Online consultations (read all)', 'Yes', 'Own requests only', '—', 'Own requests only'],
          ['Online consultations (answer, schedule, close)', 'Yes', 'Own requests only', '—', 'Cancel own open request only'],
          ['Online consultations (request)', '—', '—', '—', 'Yes'],
          ['Consultation discussion (read, write)', 'Any request', 'Own requests only', '—', 'Own open requests only'],
        ],
      },
      {
        type: 'list',
        items: [
          'The patient record is always resolved from the signed-in account or from the schedule or consultation. A caller-supplied patient id is never accepted.',
          'A doctor must be an `ACTIVE` account with a doctor profile to receive a hospital visit request. For an online consultation, the availability flag must also be on.',
          'The doctor can answer only requests addressed to them; an administrator can answer any request.',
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
          ['`/api/consultancies/{id}/prescriptions`', '`POST`', 'ADMIN, assigned doctor', 'Issue a prescription for an online consultation.'],
          ['`/api/prescriptions/{id}`', '`PATCH`', 'ADMIN, issuing doctor', 'Change a prescription status to `ACTIVE`, `COMPLETED` or `CANCELLED`.'],
          ['`/api/consultancies`', '`GET`', 'ADMIN, DOCTOR', 'List online consultations. A doctor sees only their own.'],
          ['`/api/consultancies/{id}`', '`PATCH`', 'ADMIN, assigned doctor, patient (cancel)', 'Set status and, for scheduling, the time and meeting link.'],
          ['`/api/consultancies/{id}/messages`', '`GET`, `POST`', 'ADMIN, assigned doctor, patient (own)', 'Read or add a message in the problem discussion.'],
          ['`/api/me/instructions`', '`GET`', 'PATIENT', 'Read notes for the signed-in patient’s appointments.'],
          ['`/api/me/prescriptions`', '`GET`', 'PATIENT', 'Read the signed-in patient’s prescriptions.'],
          ['`/api/me/consultancies`', '`GET`, `POST`', 'PATIENT', 'List or create online consultation requests.'],
          ['`/api/me/doctors`', '`GET`', 'PATIENT', 'List available doctors grouped by specialist category.'],
          ['`/api/me/consultancy-availability`', '`GET`, `PATCH`', 'DOCTOR', 'Read or change the doctor availability switch.'],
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
        type: 'heading',
        level: 2,
        text: 'Doctor-only online consultation availability',
      },
      {
        type: 'paragraph',
        text: 'Doctors also have an online consultation switch. It is on the dedicated **Consultancy** page (`/consultations`), not on Settings. See [Patient notes, prescriptions & online consultation](/docs/patient-care).',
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
