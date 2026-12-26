import type { DocPage } from '../docs-types';

export const resourcePages: DocPage[] = [
  {
    slug: 'theatres-departments',
    category: 'core-features',
    title: 'Theatres & departments',
    description:
      'Maintain the operating structure: clinical divisions, operating theatres, their states, and the rules that decide which theatre can be booked.',
    keywords: ['theatre', 'room', 'ot', 'department', 'division', 'status', 'maintenance', 'capacity'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Departments (Clinical divisions)',
      },
      {
        type: 'paragraph',
        text: 'Open **Departments** in the sidebar to reach `/departments`, titled **Clinical divisions**. A department groups doctors, theatres, equipment and schedules. Every booking names one department, and the case’s theatre must belong to it.',
      },
      {
        type: 'screenshot',
        src: '/docs/clinical-divisions.png',
        alt: 'Clinical divisions page with summary counters, searchable department directory and the selected department detail panel.',
        caption: 'Clinical divisions shows the operating structure, leadership and footprint.',
        annotations: [
          { x: 26, y: 26, label: 'Division counters: Divisions, Operating, Paused, Clinicians' },
          { x: 28, y: 58, label: 'Search and status filter over the directory' },
          { x: 74, y: 58, label: 'Selected division details' },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'What the page contains',
      },
      {
        type: 'list',
        items: [
          '**Summary counters** — total divisions, operating (active), paused (inactive) and clinicians.',
          '**Department directory** — searchable by name, head doctor or description, with a status filter.',
          '**Department detail** — the selected department’s description, head doctor, and its footprint of doctors, theatres, equipment and schedules.',
          '**New department** (administrators only) — a form for the department name, description, head doctor and active state.',
          'A read-only notice for non-administrators explaining that creating, editing and pausing require administrator access.',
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
          'Department names are unique. A duplicate name returns `409`.',
          'A department has at most one head doctor, and a doctor can head at most one department.',
          '**Deleting a department deactivates it** (sets it inactive) and keeps its history. The UI describes this as pausing. There is no hard delete.',
          'Pausing an already paused department returns `409`.',
          'An inactive department remains readable and keeps historical schedules, but it cannot host a new booking (`DEPARTMENT_INACTIVE`).',
          'A theatre and a schedule must share a department. Changing only the theatre on a case to another department’s theatre is rejected; change the department and theatre together.',
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Only administrators change the structure',
        body: 'ADMIN, DOCTOR and OT_STAFF can read departments. Creating, editing and pausing departments require `departments:manage` (ADMIN).',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Operating theatres (Theatre floor)',
      },
      {
        type: 'paragraph',
        text: 'Open **Theatres** in the sidebar to reach `/ot-rooms`, titled **Theatre floor**. Select a theatre to inspect its state, capacity, and the cases booked into it today. The page includes a status plan running from 07:00 to 19:00, a list of theatres, and a detail panel with status and active controls.',
      },
      {
        type: 'screenshot',
        src: '/docs/theatre-floor.png',
        alt: 'Theatre floor page showing the status summary, theatre plan strip, theatre list and details panel for the selected operating theatre.',
        caption: 'Theatre floor combines recorded status with today’s booked cases.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Fields and controls',
      },
      {
        type: 'table',
        headers: ['Field', 'Purpose'],
        rows: [
          ['**Name and code**', 'Human name and unique short code (for example `OT-02`) used across schedules and timelines.'],
          ['**Department**', 'The owning department. Required; a department with theatres cannot be deleted.'],
          ['**Capacity**', 'Optional numeric capacity shown on the theatre record.'],
          ['**Status**', '`AVAILABLE`, `OCCUPIED`, `MAINTENANCE` or `DISABLED`.'],
          ['**Active**', 'Whether the theatre is in service at all. Inactive theatres cannot be booked.'],
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Theatre status meanings',
      },
      {
        type: 'table',
        headers: ['Status', 'Meaning', 'Can a new case be booked?'],
        rows: [
          ['**Available**', 'In service.', 'Yes.'],
          ['**Occupied**', 'Currently in use.', 'Yes. Status is descriptive; conflicts are checked by time interval.'],
          ['**Maintenance**', 'Out of service for maintenance.', 'No (`OT_ROOM_MAINTENANCE`).'],
          ['**Disabled**', 'Decommissioned or out of use.', 'No (`OT_ROOM_DISABLED`).'],
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Actions and edge cases',
      },
      {
        type: 'list',
        items: [
          '**Add operating theatre** opens a drawer for administrators to create or edit a theatre’s identity, ownership and capacity.',
          'Theatre **status** and **active state** have their own controls and endpoints, so each change gets a clear audit description.',
          'An inactive theatre cannot be booked even if its status is Available.',
          '**Occupied does not block bookings.** A stale Occupied flag cannot block a future case, and a mis-set flag cannot allow an overlapping one.',
          'A theatre with schedule history is not hard-deleted; deactivate it instead.',
          'There are no closure periods or maintenance windows, and no per-room utilisation chart. Read availability from status, active state, open cases and the workspace readiness warnings.',
          'Read access is available to ADMIN, DOCTOR and OT_STAFF. All changes require ADMIN.',
        ],
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Schedules & booking',
            body: 'How the booking form filters theatres and rejects conflicts.',
            href: '/docs/schedules',
          },
          {
            title: 'Equipment',
            body: 'Statuses, maintenance dates and assignment state.',
            href: '/docs/equipment',
          },
        ],
      },
    ],
  },
  {
    slug: 'doctors-patients',
    category: 'core-features',
    title: 'Doctors & patients',
    description:
      'Use the clinician directory and patient registry, understand profile rules, and learn what patient accounts can and cannot see.',
    keywords: ['doctor', 'clinician', 'surgeon', 'patient', 'registry', 'profile', 'license', 'specialty'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Doctors (Clinician directory)',
      },
      {
        type: 'paragraph',
        text: 'Open **Doctors** in the sidebar to reach `/doctors`. A doctor is a user with the `DOCTOR` role and an optional doctor profile that carries a department, specialisation and licence number. The directory is available to ADMIN, DOCTOR and OT_STAFF.',
      },
      {
        type: 'screenshot',
        src: '/docs/clinician-directory.png',
        alt: 'Doctors directory with a specialty filter rail on the left, searchable clinician list in the middle, and the selected clinician profile on the right.',
        caption: 'The clinician directory filters by specialty and status, and shows one profile at a time.',
        annotations: [
          { x: 15, y: 45, label: 'Specialty filter rail' },
          { x: 50, y: 30, label: 'Search by name, email, licence or department' },
          { x: 81, y: 50, label: 'Selected clinician profile' },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'What the page contains',
      },
      {
        type: 'list',
        items: [
          '**Summary and specialty composition** — counts of clinicians with a proportional specialty bar.',
          '**Specialty rail** — filters the directory to one specialty; **All clinicians** clears it.',
          '**Search and status filter** — search by name, email, licence or department, and filter by `ACTIVE`, `PENDING`, `SUSPENDED` or `REJECTED`.',
          '**Clinician index** — each row opens a profile panel with specialisation, department, licence, email, phone and dates.',
          '**Profile actions** — administrators can edit specialisation, department and licence, and change account status (approve, suspend, reject or return to pending).',
          '**Full profile page** — `/doctors/{id}` adds the doctor’s scheduled procedures with links into each case.',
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
          'Creating a doctor profile requires an existing user with the `DOCTOR` role. A missing user, a non-doctor user, or a user who already has a profile is rejected.',
          'A user can have only one doctor profile. Licence numbers are unique when present, and up to 100 characters.',
          'A schedule’s surgeon must be an `ACTIVE` user with the `DOCTOR` role. A profile is not required for the schedule relation, but assigning a case staff role of `SURGEON` or `ANESTHETIST` does require a profile.',
          'Changing a doctor’s account status away from `ACTIVE` invalidates existing sessions on the next request.',
          'Only administrators can edit doctor profiles or change status. Doctors cannot edit their own profile.',
          'Creating the underlying doctor **account** is a separate action in **Accounts** (`/users`).',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Patients (Patient index)',
      },
      {
        type: 'paragraph',
        text: 'Open **Patients** in the sidebar to reach `/patients`, titled **Patient index**. The registry is available to ADMIN and DOCTOR only. Theatre staff have no access to the patient registry; they see only limited patient identity inside an assigned case. Patients use their own portal, not this page.',
      },
      {
        type: 'screenshot',
        src: '/docs/patient-index.png',
        alt: 'Patient index page with a searchable patient list on the left and the selected patient record plate on the right.',
        caption: 'The Patient index keeps registration and contact details in one record plate.',
        annotations: [
          { x: 25, y: 34, label: 'Search by name, code, email or phone' },
          { x: 25, y: 46, label: 'Contactable and No number filters' },
          { x: 74, y: 40, label: 'Selected patient record' },
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'What the page contains',
      },
      {
        type: 'list',
        items: [
          '**Patient list** — searchable by patient code, name, email or phone, with **All**, **Contactable** and **No number** filters and contactability badges.',
          '**Record plate** — the selected patient’s demographics, contact details and medical history, with a link to the full record at `/patients/{id}`.',
          '**Register patient** (ADMIN only) — creates a record with a required patient code and full name, plus optional email, phone, date of birth, gender and medical history.',
          '**Edit** (ADMIN only) — updates the profile fields. The patient code is set at creation and is not changed in the edit form.',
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
          'The `patientCode` is supplied on creation and must be unique. Names are required (up to 150 characters).',
          'A patient record can be linked to at most one `PATIENT` user account. Patient accounts resolve their own record from the signed-in user, never from a caller-supplied patient id.',
          'There is no patient delete and no self-service profile editing. Records referenced by a schedule are protected from deletion.',
          'OT staff cannot call the patient registry endpoints; patient contact details and demographics are redacted from their case responses.',
          'All records in the demo are synthetic and marked fictional. Do not enter real patient data.',
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Find a patient’s cases',
        body: 'Open the patient record from the registry, or use the patient name or code in the Schedules workspace search. The workspace search runs on the loaded week only.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Patient portal',
            body: 'Registration, verification, approval and the patient appointment view.',
            href: '/docs/patient-portal',
          },
          {
            title: 'Roles & permissions',
            body: 'Compare doctor, theatre staff and patient access.',
            href: '/docs/roles-permissions',
          },
        ],
      },
    ],
  },
  {
    slug: 'equipment',
    category: 'core-features',
    title: 'Equipment',
    description:
      'Track equipment availability, maintenance dates and assignment state, and learn why an item is marked unavailable for booking.',
    keywords: ['equipment', 'inventory', 'maintenance', 'serial', 'available', 'in use', 'retired', 'assign', 'release'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'The Equipment register',
      },
      {
        type: 'paragraph',
        text: 'Open **Equipment** in the sidebar to reach `/equipment`. The register is readable by ADMIN, DOCTOR and OT_STAFF. It shows each item’s category, department, serial number, status, maintenance date and assignment state. Equipment is assigned to a case from the case record, not from this page.',
      },
      {
        type: 'screenshot',
        src: '/docs/equipment-register.png',
        alt: 'Equipment register with summary counters, search and status filter, and equipment rows showing category, serial, department, maintenance date and status.',
        caption: 'The Equipment register is the inventory view; case assignment happens on the case record.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'What the page contains',
      },
      {
        type: 'list',
        items: [
          '**Header counters** — total items, available items and items in maintenance.',
          '**Search** — matches name, category, serial number and department.',
          '**Status filter** — narrows to Available, In use, Maintenance or Retired.',
          '**Maintenance readiness** — derived from the maintenance due date: overdue, due within 14 days, or due later.',
          '**Add equipment** (ADMIN only) — creates an item with name, category, optional serial number, optional department and optional maintenance due date.',
          '**Row actions** — administrators can edit the record or change its status with the status select.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Inputs and rules',
      },
      {
        type: 'table',
        headers: ['Field', 'Required', 'Rule'],
        rows: [
          ['**Name**', 'Yes', 'Up to 150 characters.'],
          ['**Category**', 'Yes', 'Up to 100 characters, for example Anaesthesia or Imaging.'],
          ['**Serial number**', 'No', 'Up to 100 characters.'],
          ['**Department**', 'No', 'Optional owning department; choose Unassigned to clear.'],
          ['**Maintenance due**', 'No', 'Date used to derive overdue and due-soon readiness.'],
          ['**Status**', 'Yes', '`AVAILABLE`, `IN_USE`, `MAINTENANCE` or `RETIRED`.'],
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Status meanings and constraints',
      },
      {
        type: 'table',
        headers: ['Status', 'Meaning', 'How it changes'],
        rows: [
          ['**Available**', 'Ready for assignment.', 'Set manually by an administrator, or returned automatically when the last active assignment is released.'],
          ['**In use**', 'Claimed by a case.', 'Set only by assigning the item to a schedule. The In use option is disabled in the status control.'],
          ['**Maintenance**', 'Out of service for maintenance.', 'Set manually by an administrator (when the item is not actively assigned).'],
          ['**Retired**', 'Withdrawn from service.', 'Set manually by an administrator.'],
        ],
      },
      {
        type: 'list',
        items: [
          'An item with an active schedule assignment cannot be moved out of **In use**. Release it from the case record first.',
          '**In use** cannot be selected directly; it is set only through assignment.',
          'Only items whose status is **Available** appear in the assign selector on a case.',
          'Assignment is a **global claim**, not a per-window allocation. Once claimed, an item is unavailable to every other case until released, even if the booked times do not overlap.',
          'There is no equipment interval conflict check and no automatic maintenance alert. Overdue readiness is shown on the register and dashboard; creating an alert is a manual action.',
          'Only administrators can add, edit or change status for equipment. Doctors and theatre staff can read the register.',
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Assigning and releasing on a case',
      },
      {
        type: 'steps',
        items: [
          {
            title: 'Open the case record',
            body: 'From **Schedules**, select the case and open its full detail.',
          },
          {
            title: 'Assign equipment',
            body: 'In the **Equipment** panel, choose an available item and click **Assign**. The item status becomes In use and the assignment is recorded in the same transaction.',
          },
          {
            title: 'Release equipment',
            body: 'Click **Release** on the active assignment. The assignment receives a release timestamp. If no other active assignment exists for the item, its status returns to Available.',
          },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Releasing a completed or cancelled case is manual',
        body: 'Completing or cancelling a case does not release its equipment automatically. Open the case record and click **Release** so the item can be used again.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Case record & lifecycle',
            body: 'Assign and release equipment in context.',
            href: '/docs/schedule-detail',
          },
          {
            title: 'Dashboards',
            body: 'Equipment readiness and maintenance pressure on the admin dashboard.',
            href: '/docs/dashboards',
          },
        ],
      },
    ],
  },
];
