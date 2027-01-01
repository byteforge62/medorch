import { requirePermission } from '@/server/auth/authorization';
import { ScheduleInstructions } from '@/features/patient-care/components/ScheduleInstructions';

interface PageProps {
  params: Promise<{ id: string }>;
}

export default async function ScheduleInstructionsPage({ params }: PageProps) {
  await requirePermission('schedules:instructions:manage');

  const { id } = await params;

  return <ScheduleInstructions scheduleId={id} />;
}
