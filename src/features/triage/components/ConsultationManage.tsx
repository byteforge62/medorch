'use client';

import { TriageQueue } from './TriageQueue';
import { ConsultationReferrals } from './ConsultationReferrals';

/// Admin and doctor view of /consultations. Admins triage new requests and
/// refer patients. Doctors see their triaged consultations and can refer.
export function ConsultationManage({ role }: { role: 'ADMIN' | 'DOCTOR' }) {
  return (
    <main className="space-y-6">
      <header className="dashboard-command bg-rail relative overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
        <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
          Patient care
        </p>
        <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
          Consultations
        </h1>
        <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
          {role === 'ADMIN'
            ? 'Assign departments and doctors to triage requests, and refer patients to another department.'
            : 'Read triaged consultations and refer a patient to another department when needed.'}
        </p>
      </header>

      {role === 'ADMIN' ? <TriageQueue /> : null}

      <ConsultationReferrals canRefer />
    </main>
  );
}
