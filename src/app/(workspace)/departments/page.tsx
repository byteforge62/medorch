import { requirePermission } from '@/server/auth/authorization';
import { DepartmentManagement } from '@/features/departments/components/DepartmentManagement';
import { getAvailableDepartmentPhotos } from '@/features/departments/lib/department-photos.server';

export default async function DepartmentsPage() {
  await requirePermission('departments:read');

  const photos = getAvailableDepartmentPhotos();

  return <DepartmentManagement photos={photos} />;
}
