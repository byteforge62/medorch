import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { RoleDocsPageView } from '@/features/docs/components/DocsPage';

export const metadata: Metadata = {
  title: 'Workspace guide',
  description:
    'Role-based guides for MedOrch: administrator, doctor, theatre staff and patient documentation.',
};

export default async function WorkspaceDocsHomePage() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/login');
  }

  return <RoleDocsPageView role={session.user.role} slug={null} />;
}
