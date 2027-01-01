import { requirePermission } from '@/server/auth/authorization';
import { PatientPrescriptions } from '@/features/patient-care/components/PatientPrescriptions';

export default async function PrescriptionsPage() {
  await requirePermission('prescriptions:read:own');

  return <PatientPrescriptions />;
}
