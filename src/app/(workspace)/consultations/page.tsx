import { requirePermission } from '@/server/auth/authorization';
import { ConsultancyManage } from '@/features/consultancy/components/ConsultancyManage';

export default async function ConsultationsPage() {
  await requirePermission('consultancies:manage');

  return <ConsultancyManage />;
}
