import { requirePermission } from '@/server/auth/authorization';
import { ConsultationBooking } from '@/features/triage/components/ConsultationBooking';
import { ConsultationManage } from '@/features/triage/components/ConsultationManage';
import { TriageQueue } from '@/features/triage/components/TriageQueue';

export default async function ConsultationsPage() {
  const session = await requirePermission('triage:read');

  if (session.user.role === 'PATIENT') {
    return <ConsultationBooking />;
  }

  if (session.user.role === 'OT_STAFF') {
    return (
      <main className="space-y-6">
        <header className="dashboard-command bg-rail relative overflow-hidden rounded-[var(--radius-panel)] px-5 pt-5 pb-6 text-white sm:px-7 sm:pt-7 sm:pb-8">
          <p className="text-[11px] font-medium tracking-[0.04em] text-white/50">
            Patient care
          </p>
          <h1 className="font-display mt-2 text-[clamp(1.5rem,2.4vw,2rem)] leading-tight font-semibold tracking-[-0.02em] text-white">
            Triage queue
          </h1>
          <p className="mt-2 max-w-[58ch] text-[13px] leading-[1.6] text-white/65">
            Assign departments and doctors to consultation requests that need
            triage.
          </p>
        </header>
        <TriageQueue />
      </main>
    );
  }

  return <ConsultationManage role={session.user.role === 'ADMIN' ? 'ADMIN' : 'DOCTOR'} />;
}
