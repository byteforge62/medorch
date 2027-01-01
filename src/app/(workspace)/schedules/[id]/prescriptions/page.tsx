import { requirePermission } from '@/server/auth/authorization';
import { SchedulePrescriptions } from '@/features/patient-care/components/SchedulePrescriptions';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function SchedulePrescriptionsPage({ params }: PageProps) {
  await requirePermission('prescriptions:manage');

  const { id } = await params;

  return <SchedulePrescriptions scheduleId={id} />;
}
