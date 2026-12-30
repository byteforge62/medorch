import type { DocPage } from '../docs-types';

export const helpPages: DocPage[] = [
  {
    slug: 'faq',
    category: 'help',
    title: 'FAQ & troubleshooting',
    description:
      'Answers to common questions about sign-in, approval, scheduling conflicts, alerts, data limits and unexpected errors.',
    keywords: ['faq', 'help', 'error', 'troubleshoot', 'problem', 'fix', 'cannot', 'why'],
    blocks: [
      {
        type: 'heading',
        level: 2,
        text: 'Account and sign-in',
      },
      {
        type: 'heading',
        level: 3,
        text: 'I requested access but I cannot sign in',
      },
      {
        type: 'paragraph',
        text: 'A patient account needs two separate steps: a **verified email** and **administrator approval**. If you have not opened the verification link, request a new one at `/resend-verification`. If you have verified your email, an administrator must approve the account from **Accounts** (`/users`). Until the account is `ACTIVE`, sign-in shows a pending-approval message.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'I did not receive the verification email',
      },
      {
        type: 'list',
        items: [
          'Check your spam folder and confirm you entered the correct address.',
          'Outbound email requires SMTP settings. If they are missing, the account is created but the message is not sent. Ask your administrator to check mail configuration.',
          'Request a fresh link at `/resend-verification`. Requests are limited to 3 per email and 10 per IP every 15 minutes. If you hit the limit, wait 15 minutes.',
          'Verification links expire after 30 minutes and are single-use.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'I am told to wait after too many attempts',
      },
      {
        type: 'paragraph',
        text: 'Sign-in allows 5 failed attempts per email and 20 per IP in a rolling 15-minute window. Verification and reset requests allow 3 per email and 10 per IP per 15 minutes. Wait 15 minutes and try again. Check the password carefully before retrying to avoid extending the limit.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'My password reset code is invalid or expired',
      },
      {
        type: 'paragraph',
        text: 'Reset codes are single-use and expire after 15 minutes. Request a new code at `/forgot-password`. The page always gives the same neutral response, so the message alone does not confirm whether an account exists. Enter the newest 6-digit code from your email together with your email address on `/reset-password`.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Google sign-in does not work',
      },
      {
        type: 'list',
        items: [
          'Google sign-in is optional and only works when the deployment has Google OAuth credentials configured.',
          'The first Google sign-in with an unknown email creates a pending patient account; an administrator still has to approve it.',
          'An existing account must be active, and a patient account must have a verified email.',
          'If the page reports a configuration error, ask the deployment owner to check the OAuth settings and redirect URI.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'The page redirects me to /unauthorized',
      },
      {
        type: 'paragraph',
        text: 'You are signed in, but your role does not hold the permission for that page. Compare your role with [Roles & permissions](/docs/roles-permissions). The sidebar hides destinations your role cannot open, but typing a URL directly meets the same guard.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'I was signed out unexpectedly',
      },
      {
        type: 'paragraph',
        text: 'Sessions are re-checked against the account on every request. If an administrator suspends your account, changes its status, or increments the session version, your session becomes invalid. Sign in again once your account is active. Changing `AUTH_SECRET` on the server also ends every session.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Scheduling and cases',
      },
      {
        type: 'heading',
        level: 3,
        text: 'The form says the theatre, surgeon or patient is already booked',
      },
      {
        type: 'paragraph',
        text: 'The server rejects any overlap with an open case (not `CANCELLED` or `COMPLETED`) for the same theatre, surgeon or patient. It checks in that order and returns the first conflict it finds. Choose a different time or resource. Adjacent bookings are allowed: a case ending at 11:00 does not conflict with one starting at 11:00.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'A theatre is greyed out in the booking form',
      },
      {
        type: 'list',
        items: [
          'The theatre belongs to a different department. The list only offers theatres in the selected department.',
          'The theatre is inactive, in `MAINTENANCE`, or `DISABLED`. Those theatres cannot be booked.',
          'The selected department has no theatre configured, so the list is empty.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'I cannot find the Create schedule button',
      },
      {
        type: 'paragraph',
        text: 'Only `ADMIN` can create a schedule. Doctors and theatre staff do not see **New schedule**, and the API also rejects their create request.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'I cannot edit a case or change its status',
      },
      {
        type: 'list',
        items: [
          'Completed and cancelled cases are terminal and immutable. No role can edit or reopen them.',
          'Only ADMIN and DOCTOR can edit cases or change status; OT_STAFF cannot.',
          'The status control offers only valid next transitions. If another user changed the status first, the request returns a conflict and asks you to refresh.',
          'A case record can be opened by OT_STAFF only when they are assigned to it; otherwise the API answers `404`.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'A case is missing from the Schedules workspace',
      },
      {
        type: 'list',
        items: [
          'You are viewing a different day or week. The workspace loads the visible week; use the date field or week strip to move.',
          'A search or filter is hiding it. Click **Clear** in the toolbar.',
          'The case falls on a different local calendar day. The workspace uses local browser time.',
          'The case was cancelled or completed — it still appears, but excluded from conflict blocking and not counted as an active procedure.',
          'For OT staff, only assigned cases are loaded.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Equipment will not assign or release',
      },
      {
        type: 'list',
        items: [
          'Only ADMIN can assign or release equipment.',
          'An item can be assigned only when its status is `AVAILABLE`. If it is `IN_USE`, release it from the case that holds it first.',
          'Assignment is a global claim: an item remains `IN_USE` until released, even if booked times do not overlap.',
          'Releasing an assignment that is already released returns a conflict.',
          'The release endpoint expects the assignment id, not the equipment id. The case screen always sends the assignment id.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Staff assignment is rejected',
      },
      {
        type: 'list',
        items: [
          'The user must be `ACTIVE`. Pending, suspended and rejected accounts cannot be assigned.',
          '`SURGEON` and `ANESTHETIST` require a doctor account with an existing doctor profile.',
          '`NURSE`, `TECHNICIAN` and `OTHER` require a theatre-staff account.',
          'The same person cannot hold the same role twice on one case. A second attempt returns a conflict.',
          'Staff overlap is not blocked. Two overlapping cases can share a person; the workspace shows a warning only.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'A doctor edited a case that is not theirs',
      },
      {
        type: 'paragraph',
        text: 'This is expected. Doctors hold `schedules:manage` and may edit or change the status of any schedule. The wider policy is documented and tested, not a bug.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Alerts',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Why did no alert appear for an event?',
      },
      {
        type: 'paragraph',
        text: 'MedOrch does not generate alerts automatically. Alerts are created by the seed or by a user dispatching one with **New alert**. Operational warnings on the dashboard and workspace are derived live from registers and are not saved as alerts.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'I cannot choose another recipient',
      },
      {
        type: 'paragraph',
        text: 'Only an administrator can send an alert to another account. For doctors and theatre staff, the recipient is fixed to the caller, and the server enforces this even if a direct request names someone else.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'I dismissed an alert and want it back',
      },
      {
        type: 'paragraph',
        text: 'Dismissal is a permanent delete, with no archive or undo. The event is recorded in the audit ledger, but the alert itself cannot be restored.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Why can I not edit an alert?',
      },
      {
        type: 'paragraph',
        text: 'The **Edit** action is shown only to administrators. Editing changes severity, title and message; the recipient, signal type and linked case stay fixed after dispatch.',
      },
      {
        type: 'heading',
        level: 2,
        text: 'Data, views and limits',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Can I export or print a theatre day?',
      },
      {
        type: 'paragraph',
        text: 'No. There is no print or export action for schedules, dashboards, alerts or the audit ledger, and no CSV download. Use your browser’s print dialog only as a generic page print; no dedicated print layout exists.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Why is the dashboard missing a figure or showing a dash?',
      },
      {
        type: 'paragraph',
        text: 'A missing figure means its source request failed or returned no rows. On the administrator dashboard, failed sources are named in a **Partial operational picture** notice. Click **Refresh picture** to retry. If every core source fails, the board says no conclusion can be drawn. Dashboards do not update live; refresh after changes in another tab.',
      },
      {
        type: 'heading',
        level: 3,
        text: 'The audit ledger is empty',
      },
      {
        type: 'list',
        items: [
          'Widen or reset the filters and date range.',
          'Only administrators can open the ledger; other roles are redirected.',
          'Failed actions and failed sign-in attempts do not create audit events. Successful mutations, sign-ins and sign-outs do.',
        ],
      },
      {
        type: 'heading',
        level: 3,
        text: 'Can I change the theme, notifications or my profile?',
      },
      {
        type: 'paragraph',
        text: 'No. There is no settings page, no dark mode, no notification preferences and no self-service profile editing. Profile changes and operational settings (theatre status, equipment status, department active state and account status) are controlled by administrators. See [Account, privacy & settings](/docs/account-privacy).',
      },
      {
        type: 'heading',
        level: 3,
        text: 'Where is the documentation for deployment or developer setup?',
      },
      {
        type: 'paragraph',
        text: 'These pages cover using MedOrch. Running the project requires PostgreSQL, environment variables for the database, auth origin, SMTP mail and optional Google OAuth, and the standard Next.js build and start commands. Deployment is not configured in the repository and has not been verified.',
      },
      {
        type: 'callout',
        tone: 'warning',
        title: 'Still stuck?',
        body: 'Do not enter real patient data to test a problem. Reproduce the issue with the synthetic demo data and share the page path, the action you took and any on-screen error message with your administrator or project maintainer. Never share passwords, tokens or secret values.',
      },
      {
        type: 'cards',
        items: [
          {
            title: 'Quickstart guide',
            body: 'Return to the end-to-end walkthrough.',
            href: '/docs/quickstart',
          },
          {
            title: 'Workspace tour',
            body: 'Revisit where each page and control lives.',
            href: '/docs/interface-tour',
          },
        ],
      },
    ],
  },
];
