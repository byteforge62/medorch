import type {
  DocLink,
  DocNavCategory,
  DocPage,
} from './docs-types';

export type DocRole = 'ADMIN' | 'DOCTOR' | 'OT_STAFF' | 'PATIENT';

export interface RoleDocSet {
  role: DocRole;
  label: string;
  title: string;
  description: string;
  pages: DocPage[];
}

export function normalizeDocRole(role: string): DocRole {
  if (role === 'ADMIN' || role === 'DOCTOR' || role === 'OT_STAFF') {
    return role;
  }
  return 'PATIENT';
}

const adminPages: DocPage[] = [
  {
    slug: 'quickstart',
    category: 'admin',
    title: 'Administrator quickstart',
    description:
      'Start the theatre day as an administrator: read the dashboard, open the schedule, and move through the day safely.',
    keywords: ['admin', 'dashboard', 'start', 'overview', 'theatre day'],
    blocks: [
      { type: 'heading', level: 2, text: 'What you control' },
      {
        type: 'paragraph',
        text: 'Administrators own the whole operating record. You book and edit cases, manage theatres, departments, equipment and accounts, handle staff availability, and review the audit trail. Every screen reads the same database, so a change on one page appears on the others without a manual reload.',
      },
      {
        type: 'list',
        items: [
          '**Theatres** — create rooms, set capacity and department, and change the live room state (Ready, In use, Maintenance, Disabled).',
          '**Departments** — create divisions, assign a head doctor, pause or reactivate a division, and read its footprint.',
          '**Schedules** — book cases, edit details, assign staff and equipment, and move cases through their statuses. The case record also holds patient instructions and prescriptions.',
          '**Accounts** — create staff accounts, approve pending patients, and suspend or reject access. Every user manages their own theme and privacy options in **Settings**.',
        ],
      },
      { type: 'heading', level: 2, text: 'First five minutes' },
      {
        type: 'steps',
        items: [
          { title: 'Read the dashboard', body: 'The control board shows theatre state, today\'s cases, alerts that need a decision, and recent activity.' },
          { title: 'Open the schedule', body: 'Go to **Schedules** to see the theatre day as a timeline, one lane per theatre.' },
          { title: 'Check the registers', body: 'Open **Theatres**, **Departments** and **Equipment** to confirm room, division and asset state.' },
          { title: 'Check the accounts', body: 'Open **Accounts** and review pending approvals before staff arrive.' },
          { title: 'Watch the audit trail', body: 'Open **Audit trail** to see every recorded change with the person who made it.' },
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Live data',
        body: 'Pages refresh themselves when the underlying data changes. The "Last updated" time shows when the screen last read fresh data.',
      },
    ],
  },
  {
    slug: 'run-the-theatre-day',
    category: 'admin',
    title: 'Run the theatre day',
    description:
      'Book cases, resolve conflicts, manage confirmations and close cases on the Schedules workspace.',
    keywords: ['schedules', 'conflict', 'confirm', 'status', 'theatre day', 'book'],
    blocks: [
      { type: 'heading', level: 2, text: 'Reading the timeline' },
      {
        type: 'paragraph',
        text: 'The Schedules workspace shows one horizontal lane per theatre. Each case block sits at its booked start and end time. Select a block to open the case brief with the patient, surgeon, team, equipment and status controls.',
      },
      { type: 'heading', level: 2, text: 'Booking a case' },
      {
        type: 'steps',
        items: [
          { title: 'Choose the date', body: 'Use the week strip or date control to pick the theatre day.' },
          { title: 'Create the schedule', body: 'Click **New schedule**, then choose the patient, department, theatre, surgeon, date, start and end time, priority and clinical notes.' },
          { title: 'Resolve conflicts', body: 'The server rejects room, surgeon and patient double bookings with a clear message. Move the time or change the resource, then save again.' },
        ],
      },
      { type: 'heading', level: 2, text: 'Confirmations and staff availability' },
      {
        type: 'paragraph',
        text: 'Doctors and theatre staff confirm or decline their assigned cases. A declined case sends a warning alert to every active administrator. If a person already accepted another case that overlaps the same time, the server blocks a second confirmation and names the conflicting case.',
      },
      { type: 'heading', level: 2, text: 'Closing the day' },
      {
        type: 'list',
        items: [
          'Move each case through **Scheduled → Confirmed → In progress → Completed**.',
          'Use **Delayed** or **Cancelled** when the plan changes. Cancelled and completed cases stop blocking new bookings.',
          'A terminal case stays readable but can no longer be edited.',
        ],
      },
    ],
  },
  {
    slug: 'people-and-resources',
    category: 'admin',
    title: 'Manage people and resources',
    description:
      'Maintain doctors, theatre staff, departments, operating theatres and equipment from one place.',
    keywords: ['doctors', 'departments', 'theatres', 'equipment', 'staff', 'resources'],
    blocks: [
      { type: 'heading', level: 2, text: 'Theatres' },
      {
        type: 'paragraph',
        text: 'The Theatres page shows a timeline of every room. Each lane lists the room code, name, status and booked cases with the doctor name. Select a lane to edit the room or change its live state. Room status and case timing refresh over time.',
      },
      { type: 'heading', level: 2, text: 'Departments' },
      {
        type: 'paragraph',
        text: 'Departments hold doctors, theatres and equipment. Each department card shows its head doctor and counts. Only administrators can create, edit, pause or reactivate a division.',
      },
      { type: 'heading', level: 2, text: 'Doctors' },
      {
        type: 'list',
        items: [
          '**Create doctor profile** links an existing doctor account to a clinical profile with department, specialty and licence number.',
          'Approve, suspend, reject or return a doctor account to pending from the profile panel.',
          'Doctors see their own department first, their own card first, and colleagues in their department next.',
        ],
      },
      { type: 'heading', level: 2, text: 'Equipment' },
      {
        type: 'paragraph',
        text: 'Equipment cards show the item, category, serial number, department, maintenance readiness and current state. Update the state from the card. In-use and maintenance items are never shown as available.',
      },
    ],
  },
  {
    slug: 'accounts-and-audit',
    category: 'admin',
    title: 'Accounts, approvals and audit',
    description:
      'Approve patient accounts, create staff accounts, and read the audit trail for governance.',
    keywords: ['accounts', 'users', 'approve', 'audit', 'security', 'access'],
    blocks: [
      { type: 'heading', level: 2, text: 'Patient approvals' },
      {
        type: 'paragraph',
        text: 'A patient registers, verifies their email, and waits as **Pending**. Open **Accounts**, select the pending patient and click **Approve patient account**. The account becomes active and the patient can sign in.',
      },
      { type: 'heading', level: 2, text: 'Staff accounts' },
      {
        type: 'paragraph',
        text: 'Click **Create account** to add an administrator, doctor, theatre staff member or patient. Staff accounts are granted by role at creation; patient accounts still need email verification and approval.',
      },
      { type: 'heading', level: 2, text: 'Audit trail' },
      {
        type: 'paragraph',
        text: 'Every create, update, approval, rejection, cancellation and completion writes an audit record with the actor, entity, description and time. Filter by action, entity, user or date range, and open a record to read its details. The ledger reloads quietly when new entries arrive.',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Suspension takes effect at once',
        body: 'Suspending an account bumps its session version, so the next request from that person is refused.',
      },
    ],
  },
  {
    slug: 'faq',
    category: 'admin',
    title: 'Administrator FAQ',
    description:
      'Common administrator questions about schedules, approvals, conflicts and live data.',
    keywords: ['faq', 'admin', 'questions', 'help'],
    blocks: [
      { type: 'heading', level: 2, text: 'Schedules and confirmations' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why is a booking rejected?', 'The theatre, surgeon or patient has an overlapping open case, or a reference is inactive. Move the time or change the resource.'],
          ['Why can a doctor or staff member not confirm a case?', 'They already accepted another case in the same time slot. The server returns an overlap warning naming the other case.'],
          ['How do I clear a cancelled or completed case?', 'Closed cases stop blocking new bookings automatically. No extra step is needed.'],
          ['Why did a case disappear from the timeline?', 'Check the date, the theatre and the status filter. Cancelled cases are hidden from the day timeline.'],
        ],
      },
      { type: 'heading', level: 2, text: 'People and resources' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why can I not create a theatre?', 'A department must exist first, and the room code must be unique.'],
          ['Why does a doctor see an empty schedule?', 'The doctor profile has no department, or the case is not assigned to them inside their department.'],
          ['Why can I not change equipment to In use?', 'In use comes from case allocation. You can set Available, Maintenance or Retired.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Accounts, audit and live data' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why can a pending patient not sign in?', 'The patient needs a verified email and your approval on Accounts.'],
          ['Why does a page update without a refresh click?', 'Pages check the live data version and reload quietly when data changes.'],
          ['Where can I see who changed a record?', 'Open Audit trail and filter by entity, user or date. Open a row to read its details.'],
          ['Is the demo data real?', 'No. All names and medical details are synthetic. Do not enter real patient data.'],
        ],
      },
    ],
  },
];

const doctorPages: DocPage[] = [
  {
    slug: 'quickstart',
    category: 'doctor',
    title: 'Doctor quickstart',
    description:
      'Your clinical workspace: your assigned department, your procedures, and the actions you can take.',
    keywords: ['doctor', 'surgeon', 'dashboard', 'day plan', 'department'],
    blocks: [
      { type: 'heading', level: 2, text: 'What you see' },
      {
        type: 'paragraph',
        text: 'Your workspace is scoped to your department and your own assigned procedures. You see schedules where you are the surgeon or a member of the staff team, inside your own department only. Other departments do not appear in your lists.',
      },
      { type: 'heading', level: 2, text: 'The Day plan' },
      {
        type: 'list',
        items: [
          '**My clinical profile** — your name, specialty, department, licence and contact details with a link to your full profile.',
          '**Summary cards** — open cases, cases in theatre now, urgent or emergency cases, and completed cases.',
          '**Next case** — the earliest open case with confirm or decline controls and a link to the full schedule.',
          '**My surgical schedule** — every assigned case in time order, finished cases at the foot.',
          '**Consultancy page** — online consultation and hospital visit requests, the discussion thread, and the **Available / Paused** switch live on `/consultations`, not on this dashboard.',
          '**Notifications** — messages for you, including new online consultation requests.',
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'No department yet?',
        body: 'If your profile has no department, your schedule lists stay empty. Ask an administrator to assign your department.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Consultancy page',
      },
      {
        type: 'paragraph',
        text: 'Open **Consultancy** in the sidebar (`/consultations`). The page lists patient requests addressed to you and has the **Available for online / Paused for online** switch. Each request shows a tag: **Online** or **Hospital visit**. For a hospital visit, set the **Visit time** and click **Accept visit**. For an online consultation, set the **Consultation time** and an optional **Meeting link**, then click **Schedule**. To refuse a new request, write the **Reply or decline reason** and click **Decline**. Click **Discussion** to read and send messages. For a scheduled request, click **Mark completed** or **Cancel**. The patient receives an alert for every change.',
      },
    ],
  },
  {
    slug: 'your-schedule',
    category: 'doctor',
    title: 'Review and edit your schedule',
    description:
      'Read the theatre day, edit case details and move a case through its status.',
    keywords: ['schedule', 'timeline', 'edit', 'status', 'theatre'],
    blocks: [
      { type: 'heading', level: 2, text: 'Reading the theatre day' },
      {
        type: 'paragraph',
        text: 'Open **Schedules** to see one lane per theatre in your department. Your cases sit at their booked start and end times. Select a case to open its brief with patient, theatre, team, equipment and notes.',
      },
      { type: 'heading', level: 2, text: 'Editing a case' },
      {
        type: 'steps',
        items: [
          { title: 'Select the case', body: 'Choose a block on the timeline or open it from your day plan.' },
          { title: 'Open the editor', body: 'Click **Edit schedule**, change the details, and save. The server rechecks room, surgeon and patient conflicts.' },
          { title: 'Update the status', body: 'Use the status control to move the case forward. Completed and cancelled cases cannot be edited.' },
        ],
      },
      { type: 'heading', level: 2, text: 'Patients and notes' },
      {
        type: 'paragraph',
        text: 'You can open patient records in your scope to read contact details, history and linked procedures. Add authored case notes from the case file; every note records who wrote it and when. From the case file you open the separate **Patient instructions** page (`/schedules/{id}/instructions`) and **Prescriptions** page (`/schedules/{id}/prescriptions`). See the next page for the full flow.',
      },
    ],
  },
  {
    slug: 'patient-care-and-consultancy',
    category: 'doctor',
    title: 'Patient notes, prescriptions and online consultancy',
    description:
      'Write before and after visit notes, issue prescriptions, answer online consultation requests and control your availability.',
    keywords: ['instructions', 'before visit', 'after visit', 'prescription', 'medicine', 'online consultation', 'availability', 'paused', 'video'],
    blocks: [
      { type: 'heading', level: 2, text: 'Before and after visit notes' },
      {
        type: 'paragraph',
        text: 'Open a case, then open its **Patient instructions** page (`/schedules/{id}/instructions`). There are two editors: **Before the visit** and **After the visit**. In each editor, write one point per line under **Do** and **Do not**, add an optional note, then click **Save before notes** or **Save after notes**.',
      },
      {
        type: 'list',
        items: [
          'Saving again replaces the earlier sheet for that phase.',
          'The patient reads the notes on the **Visit notes** page (`/visit-notes`).',
          'The patient receives an alert when you save a sheet.',
          'OT staff do not see patient instructions in their case view.',
        ],
      },
      { type: 'heading', level: 2, text: 'Prescriptions' },
      {
        type: 'paragraph',
        text: 'Open the **Prescriptions** page of the case (`/schedules/{id}/prescriptions`). Fill the medicine name, dosage, frequency and duration, add an optional timing note and an optional advice line, then click **Save prescription**. Use **+ Add another medicine** to add more rows. A doctor can also issue a prescription for an online consultation through the consultations API.',
      },
      {
        type: 'list',
        items: [
          'Each prescription starts as **Active**. Use **Complete** or **Cancel** on a prescription you issued to close it.',
          'The patient sees the prescription on the **Prescriptions** page (`/prescriptions`).',
          'Only the issuing doctor or an administrator can change a prescription status.',
        ],
      },
      { type: 'heading', level: 2, text: 'Online consultancy' },
      {
        type: 'paragraph',
        text: 'Patients start an online consultation or a hospital visit request on the **Online consultation** page (`/consultancy`). Your requests appear on the dedicated **Consultancy** page (`/consultations`).',
      },
      { type: 'heading', level: 3, text: 'Availability switch' },
      {
        type: 'list',
        items: [
          'The switch shows **Available** or **Paused**. When it is Paused, patients do not see you in the doctor list and new requests to you are rejected.',
          'The switch sits on the **Consultancy** page (`/consultations`).',
          'Requests that already exist stay in your list so you can still answer or close them.',
        ],
      },
      { type: 'heading', level: 3, text: 'Answer a request' },
      {
        type: 'steps',
        items: [
          { title: 'Read the request', body: 'The panel shows the patient, reason, symptoms and preferred time.' },
          { title: 'Accept or decline', body: 'For a hospital visit, set the visit time and click **Accept visit**. For an online consultation, set the **Consultation time** and an optional **Meeting link**, then click **Schedule**. To refuse a new request, write the **Reply or decline reason** and click **Decline**.' },
          { title: 'Complete or cancel', body: 'For a scheduled request, click **Mark completed** after the call, or **Cancel** if it will not happen.' },
          { title: 'Reply to the patient', body: 'Click **Discussion** on a request to open the message thread, write a reply and click **Send**. Closed requests are read-only.' },
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Closed requests stay closed',
        body: 'A request that is Completed, Cancelled or Declined cannot be changed again. The patient receives an alert for each status change.',
      },
    ],
  },
  {
    slug: 'confirmations-and-overlaps',
    category: 'doctor',
    title: 'Confirmations and overlap warnings',
    description:
      'How to confirm or decline a case, and what happens when a case overlaps one you already accepted.',
    keywords: ['confirm', 'decline', 'overlap', 'conflict', 'availability'],
    blocks: [
      { type: 'heading', level: 2, text: 'Confirm or decline' },
      {
        type: 'paragraph',
        text: 'Each non-closed case assigned to you offers **Confirm availability** and **Not available** on your day plan, the schedule page and the case file. A decline needs a short reason. The reason appears in the alert sent to administrators.',
      },
      { type: 'heading', level: 2, text: 'Overlap protection' },
      {
        type: 'paragraph',
        text: 'Before a confirmation is saved, the server checks every other case you already accepted. A case counts as accepted when you confirmed it, or when the schedule itself is Confirmed or In progress. If the time windows overlap, the confirmation is blocked and you see an amber warning that names the overlapping case and its time slot.',
      },
      {
        type: 'steps',
        items: [
          { title: 'Read the warning', body: 'The panel lists each accepted case that shares the slot.' },
          { title: 'Choose one', body: 'Mark this case unavailable, or ask the administrator to move it to a free slot.' },
          { title: 'Try again', body: 'Once the clash is removed, confirm the case you can attend.' },
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Changing an answer has a short cooldown',
        body: 'If you change a submitted answer, wait for the cooldown message to pass before changing it again.',
      },
    ],
  },
  {
    slug: 'faq',
    category: 'doctor',
    title: 'Doctor FAQ',
    description:
      'Common doctor questions about visibility, confirmations, conflicts and editing cases.',
    keywords: ['faq', 'doctor', 'questions', 'help'],
    blocks: [
      { type: 'heading', level: 2, text: 'Your schedule' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why do I see no cases?', 'Your profile may have no department, or no cases are assigned to you in that department. Ask an administrator.'],
          ['Why can I not see another department?', 'Doctor schedules, theatres and rooms are scoped to your department.'],
          ['Why can I not edit a case?', 'Completed and cancelled cases are closed. Open cases inside your department can be edited.'],
          ['Why is someone else listed as the surgeon?', 'The case is assigned to another doctor. Only the assigned surgeon or department scope gives you access.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Confirmations' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why is Confirm blocked with a warning?', 'You already accepted another case in the same time slot. Decline one case or ask for a new time.'],
          ['What does the overlap check include?', 'Any case you confirmed, plus any case with schedule status Confirmed or In progress.'],
          ['Why can I not change my answer right away?', 'A short cooldown stops repeated changes. Try again after the message clears.'],
          ['Does a decline need a reason?', 'Yes. The reason goes to the administrators in an alert.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Patients and notes' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Can I read patient records?', 'Yes, for patients in your scope. Use the case file or the Patients page.'],
          ['Who can see my case notes?', 'Administrators and doctors in scope. Theatre staff do not see clinical or case notes.'],
          ['Can patients read my case notes?', 'No. Patients read only the **Patient instructions** sheets you save, not internal case notes, clinical notes or equipment.'],
          ['Why is a patient not showing in my online consultancy list?', 'Patients see only available doctors. Check that your availability switch is **Available**.'],
        ],
      },
    ],
  },
];

const otStaffPages: DocPage[] = [
  {
    slug: 'quickstart',
    category: 'ot-staff',
    title: 'Theatre staff quickstart',
    description:
      'Your scrub station: the theatres you work in, the cases you hold, and the equipment on today\'s list.',
    keywords: ['ot staff', 'nurse', 'theatre', 'dashboard', 'assignments'],
    blocks: [
      { type: 'heading', level: 2, text: 'What you see' },
      {
        type: 'paragraph',
        text: 'Your dashboard shows only the cases where you are on the staff team. It opens with your room state, then today\'s clock strip, equipment on today\'s cases, your scrub run sheet and your notifications.',
      },
      {
        type: 'list',
        items: [
          '**Theatre floor board** — one card per theatre holding your cases, with the live or next procedure and today\'s load.',
          '**Shift summary** — live theatres, open cases, priority cases and theatres on your list.',
          '**Equipment in your theatres** — items allocated to today\'s cases with their register status.',
          '**Scrub run sheet** — every assignment with its role and confirm controls.',
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Limited patient details',
        body: 'Theatre staff see the patient name and code, but not email, phone, date of birth, gender, clinical notes or case notes.',
      },
    ],
  },
  {
    slug: 'confirming-cases',
    category: 'ot-staff',
    title: 'Confirming your cases',
    description:
      'Confirm or decline an assignment, and understand the overlap block.',
    keywords: ['confirm', 'decline', 'availability', 'overlap', 'unavailable'],
    blocks: [
      { type: 'heading', level: 2, text: 'Confirm or mark unavailable' },
      {
        type: 'paragraph',
        text: 'Use **Confirm** on a case to accept it, or **Unavailable** to decline with a short reason. A decline notifies the administrators. Your answer is saved on the case and shown as Pending, Confirmed or Unavailable.',
      },
      { type: 'heading', level: 2, text: 'Overlapping confirmed cases' },
      {
        type: 'paragraph',
        text: 'If you already confirmed a case in the same time slot, the dashboard shows an amber warning on the overlapping case and disables its **Confirm** button. The warning names the confirmed case and its time range. The server also blocks the confirmation if it is sent directly.',
      },
      {
        type: 'steps',
        items: [
          { title: 'Read the warning', body: 'Check which confirmed case holds the slot.' },
          { title: 'Pick the case you will attend', body: 'Mark the other case unavailable with a reason so the admin team can find a replacement.' },
          { title: 'Keep one confirmation', body: 'Only one case per time slot can stay confirmed.' },
        ],
      },
    ],
  },
  {
    slug: 'theatres-and-equipment',
    category: 'ot-staff',
    title: 'Theatres and equipment',
    description:
      'Read room state, open your assigned cases and check equipment allocated to today\'s list.',
    keywords: ['theatre', 'room', 'equipment', 'assigned case', 'timeline'],
    blocks: [
      { type: 'heading', level: 2, text: 'Theatre state' },
      {
        type: 'paragraph',
        text: 'Room state comes from the live theatre register: In theatre, Next up, Booked or Free. Select an assigned case from the run sheet or equipment list to open the case file. The case file shows the theatre, time, team and equipment, with clinical notes hidden for your role.',
      },
      { type: 'heading', level: 2, text: 'Equipment on your cases' },
      {
        type: 'paragraph',
        text: 'Equipment is allocated per case by an administrator. The dashboard lists each allocated unit with its current register state. Use **Case** on an equipment row to open the case it belongs to, or **Equipment register** to open the full equipment page.',
      },
      { type: 'heading', level: 2, text: 'Theatres page' },
      {
        type: 'paragraph',
        text: 'Open **Theatres** to see the timeline of rooms in your department. Each lane positions cases by their booked times and colours them by doctor.',
      },
    ],
  },
  {
    slug: 'alerts-and-help',
    category: 'ot-staff',
    title: 'Alerts and availability help',
    description:
      'Read notifications, mark them read, and raise or answer availability questions.',
    keywords: ['alerts', 'notifications', 'availability', 'help'],
    blocks: [
      { type: 'heading', level: 2, text: 'Notifications' },
      {
        type: 'paragraph',
        text: 'Reminders and case updates appear in **Notifications** on your dashboard and in **Alerts**. Open the alert list to filter by unread, mark an item read or dismiss it. New alerts appear when the page refreshes.',
      },
      { type: 'heading', level: 2, text: 'Common questions' },
      {
        type: 'table',
        headers: ['Question', 'What to do'],
        rows: [
          ['I cannot see a case I expected', 'Check that an administrator assigned your staff account to it.'],
          ['The Confirm button is disabled', 'Another accepted case overlaps that slot. Decline one case or ask the admin team to move it.'],
          ['I cannot open a patient record', 'Theatre staff see limited patient identity only. Open the case file instead.'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Need a change to your assignment?',
        body: 'Use **Unavailable** with a clear reason. Every active administrator receives an alert and can reassign the case.',
      },
    ],
  },
  {
    slug: 'faq',
    category: 'ot-staff',
    title: 'Theatre staff FAQ',
    description:
      'Common theatre staff questions about assignments, confirmations, overlap blocks and data limits.',
    keywords: ['faq', 'ot staff', 'questions', 'help'],
    blocks: [
      { type: 'heading', level: 2, text: 'Assignments and confirmations' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why is a case missing from my dashboard?', 'An administrator has not assigned your staff account to it yet.'],
          ['Why is the Confirm button disabled?', 'You already confirmed another case in the same time slot. The warning names that case.'],
          ['What should I do about an overlapping case?', 'Mark the case you cannot attend as Unavailable with a reason so the admin team can find cover.'],
          ['Can I confirm through another page?', 'The server blocks the same overlap from every page and from direct API calls.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Theatres, equipment and data' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why can I not open a patient record?', 'Theatre staff see limited patient identity only. Open the case file instead.'],
          ['Why do I not see clinical notes?', 'Clinical notes and case notes are hidden for the theatre staff role.'],
          ['Why is equipment missing from today\'s list?', 'The item is not allocated to today\'s cases, or it belongs to a case that is not on your list.'],
          ['Why does a room say Maintenance?', 'The room register marks it unavailable. Contact the administrator if you expect it to run.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Alerts' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['How do I mark an alert read?', 'Open Notifications on the dashboard or the Alerts page and mark the item read.'],
          ['Do I get emails for reminders?', 'No. Reminders are in-app alert records.'],
        ],
      },
    ],
  },
];

const patientPages: DocPage[] = [
  {
    slug: 'quickstart',
    category: 'patient',
    title: 'Patient quickstart',
    description:
      'Your theatre visits: what you can see, how to read an appointment, and how to get your account approved.',
    keywords: ['patient', 'appointment', 'portal', 'visit'],
    blocks: [
      { type: 'heading', level: 2, text: 'Your portal' },
      {
        type: 'paragraph',
        text: 'Your account shows only your own appointments and alerts. Open **My appointments** from the sidebar or your dashboard to see upcoming and past theatre visits.',
      },
      {
        type: 'list',
        items: [
          '**Upcoming visits** — date, start and end time, procedure, doctor, theatre and department.',
          '**Past visits** — earlier procedures with their recorded outcome.',
          '**Visit notes** — before-visit and after-visit notes from your doctor with **Do** and **Do not** points.',
          '**Prescriptions** — medicines and advice issued by your doctor.',
          '**Visit notes** — before and after visit notes from your doctor (`/visit-notes`).',
          '**Prescriptions** — all your prescriptions in one place (`/prescriptions`).',
          '**Online consultation** — request a remote consultation or hospital visit (`/consultancy`).',
          '**Alerts** — messages sent to your account.',
        ],
      },
    ],
  },
  {
    slug: 'notes-prescriptions-and-consultation',
    category: 'patient',
    title: 'Visit notes, prescriptions and online consultation',
    description:
      'Read your doctor\u2019s before and after visit notes, find your prescriptions, and request an online consultation with a specialist.',
    keywords: ['notes', 'before visit', 'after visit', 'do not', 'prescription', 'medicine', 'online consultation', 'video', 'specialist', 'category', 'cancel'],
    blocks: [
      { type: 'heading', level: 2, text: 'Before and after visit notes' },
      {
        type: 'paragraph',
        text: 'Open **Visit notes** in the sidebar (`/visit-notes`). Each note shows the visit, **Before your visit** or **After your visit**, what to **Do**, what not to **Do not** do, an optional note and the doctor\u2019s name.',
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Notes can change',
        body: 'Your doctor can update the notes. The page refreshes with the latest text, so check again before you follow them.',
      },
      { type: 'heading', level: 2, text: 'Your prescriptions' },
      {
        type: 'paragraph',
        text: 'The **Prescriptions** page (`/prescriptions`) lists every prescription with the doctor, the date, the linked visit or online consultation, each medicine with dosage, frequency, duration and timing note, and the advice line. A prescription marked **Active** is current. **Completed** and **Cancelled** prescriptions stay visible for your record.',
      },
      { type: 'heading', level: 2, text: 'Start an online consultation' },
      {
        type: 'paragraph',
        text: 'Use an online consultation when you need advice and a hospital visit is not needed. Open the dedicated **Online consultation** page from the sidebar (`/consultancy`).',
      },
      {
        type: 'steps',
        items: [
          { title: 'Open the consultation page', body: 'Click **Online consultation** in the sidebar (`/consultancy`), then click **New request**.' },
          { title: 'Choose the problem area', body: 'Step 1 shows one card for each problem area, for example Orthopaedics, with the number of available doctors. Only areas with an available doctor are shown.' },
          { title: 'Choose a doctor', body: 'Step 2 lists only the available doctors in that area. Click **Change problem area** to go back.' },
          { title: 'Choose online or hospital visit', body: 'Step 3 offers **Online consultation** (video from home) or **Hospital visit** (meet the doctor in person).' },
          { title: 'Describe the problem', body: 'Step 3 asks for the reason (required), optional symptoms and an optional preferred time. Click **Send request** or **Request visit**.' },
          { title: 'Not satisfied? Request a visit', body: 'On an online consultation, click **Request a hospital visit with (doctor)**. The form opens with the same doctor and the reason filled in. You can also choose **Hospital visit** in a new request.' },
          { title: 'Discuss the problem', body: 'The request opens in **Consultation and discussion**. Write to the doctor in the **Problem discussion** thread and read the replies.' },
          { title: 'Wait for the reply', body: 'The request shows **Requested**. When the doctor sets a time, it changes to **Scheduled** and shows the time and a **Join video consultation** link when a link is present.' },
        ],
      },
      {
        type: 'table',
        headers: ['Status', 'What it means for you'],
        rows: [
          ['Requested', 'The request waits for the doctor.'],
          ['Scheduled', 'The doctor set a time and an optional meeting link.'],
          ['Completed', 'The consultation is done. Read the doctor\u2019s advice on the consultation page.'],
          ['Cancelled', 'The request was cancelled.'],
          ['Declined', 'The doctor could not take the request. Read the doctor response on the consultation page.'],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Cancel an open request',
        body: 'While a request is Requested or Scheduled, click **Cancel request**. Closed requests cannot be changed again.',
      },
      {
        type: 'heading', level: 2, text: 'Why a doctor may not appear',
      },
      {
        type: 'paragraph',
        text: 'Doctors can pause online consultations when they are not free. Paused doctors are hidden from the doctor list, and an online request to them is rejected. If no doctor is listed, try again later. A hospital visit request can still be sent from an existing consultation with that doctor, even when the doctor is paused for online visits.',
      },
    ],
  },
  {
    slug: 'your-appointments',
    category: 'patient',
    title: 'Read your appointments',
    description:
      'Understand each visit record and what to check before the day.',
    keywords: ['appointment', 'visit', 'time', 'theatre', 'schedule'],
    blocks: [
      { type: 'heading', level: 2, text: 'Open a visit' },
      {
        type: 'paragraph',
        text: 'Select **Open visit** on an appointment to read the full record: procedure, doctor, theatre, department, time range, priority and current status.',
      },
      { type: 'heading', level: 2, text: 'Status meanings' },
      {
        type: 'table',
        headers: ['Status', 'What it means for you'],
        rows: [
          ['Scheduled', 'The case is booked and waiting for team confirmation.'],
          ['Confirmed', 'The team has confirmed the booking.'],
          ['In progress', 'The procedure is running now.'],
          ['Delayed', 'The planned time has moved. Check the record for the latest time.'],
          ['Completed', 'The procedure is finished.'],
          ['Cancelled', 'The booking was cancelled. Contact the theatre team for a new date.'],
        ],
      },
      {
        type: 'callout',
        tone: 'note',
        title: 'Times update automatically',
        body: 'If the theatre team changes your case, the page refreshes with the new details. Reopen the record before you travel.',
      },
    ],
  },
  {
    slug: 'account-access',
    category: 'patient',
    title: 'Registration, verification and sign-in',
    description:
      'Create your account, verify your email, wait for approval, and recover your password.',
    keywords: ['register', 'verify', 'approval', 'password', 'sign in'],
    blocks: [
      { type: 'heading', level: 2, text: 'Create your account' },
      {
        type: 'steps',
        items: [
          { title: 'Register', body: 'Open **Request access**, enter your name, email, optional phone and a password of 12–128 characters.' },
          { title: 'Verify your email', body: 'Open the verification link sent to your email. The link expires after 30 minutes.' },
          { title: 'Wait for approval', body: 'An administrator approves the account. Until then, sign-in stays closed.' },
        ],
      },
      {
        type: 'heading',
        level: 2,
        text: 'Forgot your password?'
      },
      {
        type: 'paragraph',
        text: 'Open **Forgot password**, enter your email and request a code. Enter the 6-digit code and your new password on the reset page. The code expires after 15 minutes.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Theme and password'
      },
      {
        type: 'paragraph',
        text: 'Open **Settings** (`/settings`) to pick a Light, Dark or Device theme and other display options. The **Password** panel changes your password while signed in; it signs you out on every device.',
      },
    ],
  },
  {
    slug: 'privacy-and-help',
    category: 'patient',
    title: 'Your data and help',
    description:
      'How MedOrch protects your record and what to do when something looks wrong.',
    keywords: ['privacy', 'data', 'help', 'alerts', 'contact'],
    blocks: [
      { type: 'heading', level: 2, text: 'What you can access' },
      {
        type: 'paragraph',
        text: 'You can read only your own appointments, visit notes, prescriptions, online consultations and alerts. Other patients, staff lists, theatre schedules and audit records are not available to your account.',
      },
      { type: 'heading', level: 2, text: 'When something looks wrong' },
      {
        type: 'list',
        items: [
          '**Wrong time or theatre** — contact the theatre team and ask them to update the case.',
          '**Cannot sign in** — check that your email is verified and your account is approved. Use password reset if needed.',
          '**No appointments shown** — your account may not be linked to a patient record yet. Ask the administrator to check.',
        ],
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Demo data only',
        body: 'This workspace is a demonstration. Do not rely on it for real medical decisions.',
      },
    ],
  },
  {
    slug: 'faq',
    category: 'patient',
    title: 'Patient FAQ',
    description:
      'Common patient questions about accounts, appointments, status changes and privacy.',
    keywords: ['faq', 'patient', 'questions', 'help'],
    blocks: [
      { type: 'heading', level: 2, text: 'Account access' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why can I not sign in after registering?', 'Your account needs a verified email and administrator approval first.'],
          ['I lost the verification email.', 'Open `/resend-verification` and request a new link.'],
          ['I forgot my password.', 'Use `/forgot-password`, then enter the 6-digit code and a new password. The code expires after 15 minutes.'],
          ['Can I change my email or phone myself?', 'No. Ask the administrator to update your account or patient record.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Appointments' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Why does my appointment show a new time?', 'The theatre team updated the case. The record refreshes with the new details.'],
          ['What does Delayed mean?', 'The planned time moved. Check the latest time on the visit record.'],
          ['Why is my appointment Cancelled?', 'The booking was cancelled. Contact the theatre team for a new date.'],
          ['Why do I see no appointments?', 'Your account may not be linked to a patient record yet. Ask the administrator to check.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Privacy' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Can I see other patients?', 'No. Your account shows only your own appointments, notes, prescriptions, consultations and alerts.'],
          ['Is my data used for real care?', 'No. This workspace is a demonstration with synthetic data.'],
        ],
      },
      { type: 'heading', level: 2, text: 'Notes, prescriptions and consultation' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          ['Where are my doctor\u2019s notes?', 'On the dashboard for the next appointment, and on each visit record.'],
          ['Where are my prescriptions?', 'On the **Prescriptions** page (`/prescriptions`), in the sidebar.'],
          ['How do I request an online consultation?', 'Open **Online consultation** in the sidebar (`/consultancy`), click **New request**, choose the problem area, choose a doctor, describe the problem and send. Then discuss it in the message thread.'],
          ['Why can I not see a doctor?', 'The doctor may have paused online consultations. Try again later.'],
          ['Can I cancel an online consultation?', 'Yes, click **Cancel request** while the request is open.'],
          ['Can I change the theme?', 'Yes. Open **Settings** and choose Light, Dark or Device, then click **Save changes**.'],
        ],
      },
    ],
  },
];

const ROLE_DOC_SETS: Record<DocRole, RoleDocSet> = {
  ADMIN: {
    role: 'ADMIN',
    label: 'Administrator',
    title: 'Administrator documentation',
    description:
      'Guides for running the theatre day, managing resources, accounts and audit as an administrator.',
    pages: adminPages,
  },
  DOCTOR: {
    role: 'DOCTOR',
    label: 'Doctor',
    title: 'Doctor documentation',
    description:
      'Guides for your day plan, department schedule, confirmations and overlap warnings.',
    pages: doctorPages,
  },
  OT_STAFF: {
    role: 'OT_STAFF',
    label: 'Theatre staff',
    title: 'Theatre staff documentation',
    description:
      'Guides for your scrub station, assigned cases, confirmations and equipment.',
    pages: otStaffPages,
  },
  PATIENT: {
    role: 'PATIENT',
    label: 'Patient',
    title: 'Patient documentation',
    description:
      'Guides for your theatre visits, account access and privacy.',
    pages: patientPages,
  },
};

const ROLE_CATEGORY_LABEL: Record<DocRole, string> = {
  ADMIN: 'Administrator guide',
  DOCTOR: 'Doctor guide',
  OT_STAFF: 'Theatre staff guide',
  PATIENT: 'Patient guide',
};

export function getRoleDocSet(role: DocRole): RoleDocSet {
  return ROLE_DOC_SETS[role];
}

export function getRoleDocPage(role: DocRole, slug: string): DocPage | null {
  return ROLE_DOC_SETS[role].pages.find((page) => page.slug === slug) ?? null;
}

export function getRoleDocNavigation(role: DocRole): DocNavCategory[] {
  const pages = ROLE_DOC_SETS[role].pages;
  return [
    {
      id: role.toLowerCase(),
      label: ROLE_CATEGORY_LABEL[role],
      pages: pages.map((page) => {
        const headings = page.blocks.flatMap((block) =>
          block.type === 'heading' ? [block.text] : [],
        );

        return {
          slug: page.slug,
          title: page.title,
          description: page.description,
          searchText: [
            page.title,
            page.description,
            ...(page.keywords ?? []),
            ...headings,
          ]
            .join(' ')
            .toLowerCase(),
        };
      }),
    },
  ];
}

export function getAdjacentRoleDocs(
  role: DocRole,
  slug: string,
): { previous: DocLink | null; next: DocLink | null } {
  const pages = ROLE_DOC_SETS[role].pages;
  const index = pages.findIndex((page) => page.slug === slug);

  if (index === -1) return { previous: null, next: null };

  const previous = pages[index - 1];
  const next = pages[index + 1];

  return {
    previous: previous ? { slug: previous.slug, title: previous.title } : null,
    next: next ? { slug: next.slug, title: next.title } : null,
  };
}
