import type { DocPage } from '../docs-types';

export const faqPages: DocPage[] = [
  {
    slug: 'faq',
    category: 'help',
    title: 'Frequently asked questions',
    description:
      'Short answers to the common questions about accounts, schedules, confirmations, theatres, equipment, alerts and documentation.',
    keywords: ['faq', 'questions', 'help', 'answers', 'common', 'support', 'prescription', 'online consultation', 'theme', 'settings'],
    blocks: [
      { type: 'heading', level: 2, text: 'Accounts and sign-in' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          [
            'Why can I not sign in after registering?',
            'A new patient account needs a verified email and administrator approval. Check your inbox for the verification link, then wait for approval.',
          ],
          [
            'I forgot my password. What now?',
            'Open `/forgot-password`, enter your email and request a code. Enter the 6-digit code and a new password on the reset page. The code expires after 15 minutes.',
          ],
          [
            'The sign-in page says the details are wrong.',
            'The message is the same for a wrong email and a wrong password, so no account details leak. Check the email, reset the password, and confirm the account is active.',
          ],
          [
            'Why was I signed out suddenly?',
            'A suspended account or a password change invalidates the session on the next request.',
          ],
        ],
      },
      { type: 'heading', level: 2, text: 'Schedules and confirmations' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          [
            'Why does the system reject my booking?',
            'The theatre, the surgeon or the patient already has an overlapping open case, or a selected reference is inactive. Change the time or resource and try again.',
          ],
          [
            'What counts as an accepted case for overlap checks?',
            'A case counts as accepted when the person confirmed it, or when the schedule itself is Confirmed or In progress.',
          ],
          [
            'Why can I not confirm a case?',
            'Another accepted case overlaps the same time slot. The warning names the other case. Decline one case or ask an administrator to move it.',
          ],
          [
            'Can I change my answer after confirming?',
            'Yes, after the short cooldown passes. Repeating the same answer does nothing.',
          ],
        ],
      },
      { type: 'heading', level: 2, text: 'Theatres, equipment and patients' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          [
            'Why is a theatre not available?',
            'The room may be inactive, in maintenance or disabled. Only active rooms can hold new cases.',
          ],
          [
            'Why can I not set equipment to In use by hand?',
            'The register does not allow manual In use. In use comes from allocation to a case.',
          ],
          [
            'Why do doctors see only their own department?',
            'Doctor data is scoped to their department for schedules and theatres. On the Departments and Doctors pages, their own department and own card come first, then the rest.',
          ],
          [
            'Can theatre staff read clinical notes?',
            'No. Theatre staff see assigned cases with limited patient identity and no clinical notes or case notes.',
          ],
          [
            'Who writes the notes the patient sees before and after a visit?',
            'A doctor (or an administrator) writes them on the case page at `/schedules/{id}/instructions`. The patient reads them on the **Visit notes** page (`/visit-notes`).',
          ],
          [
            'Can a patient get a prescription without a hospital visit?',
            'Yes. A patient can request an online consultation, and the doctor can issue a prescription for that consultation.',
          ],
          [
            'Why is a doctor not shown in the online consultation list?',
            'The doctor may have paused online consultations, the account may not be active, or the date filter is not applied. Choose another category or try again later.',
          ],
        ],
      },
      { type: 'heading', level: 2, text: 'Settings and online consultation' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          [
            'Where do I change the theme or appearance?',
            'Open **Settings** (`/settings`). Pick Light, Dark or Device, change other options, then click **Save changes**. The choice follows your account on every device.',
          ],
          [
            'How does a patient start an online consultation?',
            'Open **Online consultation** in the sidebar (`/consultancy`), click **New request**, choose the problem area, choose an available doctor, pick **Online consultation** or **Hospital visit**, describe the problem and send.',
          ],
          [
            'How does a doctor pause online consultations?',
            'Use the **Available for online / Paused for online** switch on the **Consultancy** page (`/consultations`). Paused doctors are hidden from patients and new online requests are rejected. Hospital visit requests still reach them.',
          ],
          [
            'Can a patient cancel an online consultation request?',
            'Yes, while the request is Requested or Scheduled. Open requests show **Cancel request**. Closed requests cannot be changed.',
          ],
          [
            'How does a patient book a hospital visit?',
            'Open an online consultation on `/consultancy` and click **Request a hospital visit with (doctor)**, or pick **Hospital visit** in a new request. The doctor accepts with a visit time or declines with a reason.',
          ],
        ],
      },
      { type: 'heading', level: 2, text: 'Alerts, data and documentation' },
      {
        type: 'table',
        headers: ['Question', 'Answer'],
        rows: [
          [
            'Do alerts arrive by email or push?',
            'No. Alerts are in-app records. They appear when a page loads or refreshes.',
          ],
          [
            'Why did a number change without a reload?',
            'Pages check the live data version every few seconds and reload quietly when data changes. The "Last updated" time shows the latest read.',
          ],
          [
            'Where do I find documentation for my role?',
            'Open **Documentation** in the signed-in sidebar to read the guide for your role. The landing page Documentation link opens the generic guide.',
          ],
          [
            'Is this a real clinical system?',
            'No. MedOrch is a demonstration workspace with synthetic data. Do not use it for real medical decisions.',
          ],
        ],
      },
      {
        type: 'callout',
        tone: 'tip',
        title: 'Still stuck?',
        body: 'Read the role guide in the sidebar, then ask an administrator to check your role, department and account status.',
      },
    ],
  },
];
