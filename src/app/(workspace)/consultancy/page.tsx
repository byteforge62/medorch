import { requirePermission } from '@/server/auth/authorization';
import { ConsultancyWorkspace } from '@/features/consultancy/components/ConsultancyWorkspace';

export default async function OnlineConsultancyPage() {
  await requirePermission('consultancies:read:own');

  return <ConsultancyWorkspace />;
}
