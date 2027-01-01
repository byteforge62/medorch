import { requirePermission } from '@/server/auth/authorization';
import { PatientVisitNotes } from '@/features/patient-care/components/PatientVisitNotes';

export default async function VisitNotesPage() {
  await requirePermission('schedules:instructions:read:own');

  return <PatientVisitNotes />;
}
