import { requirePermission } from '@/server/auth/authorization';
import { PatientVisitNotes } from '@/features/consultancy/components/PatientVisitNotes';

export default async function VisitNotesPage() {
  await requirePermission('schedules:instructions:read:own');

  return <PatientVisitNotes />;
}
