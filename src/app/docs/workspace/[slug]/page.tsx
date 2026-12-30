import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { RoleDocsPageView } from '@/features/docs/components/DocsPage';
import {
  getRoleDocPage,
  normalizeDocRole,
} from '@/features/docs/role-docs';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const session = await auth();

  if (!session?.user?.id) {
    return { title: 'Workspace guide' };
  }

  const role = normalizeDocRole(session.user.role);
  const page = getRoleDocPage(role, slug);

  if (!page) return { title: 'Topic not found' };

  return {
    title: `${page.title} · Workspace guide`,
    description: page.description,
  };
}

export default async function WorkspaceDocTopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/login');
  }

  const { slug } = await params;

  return <RoleDocsPageView role={session.user.role} slug={slug} />;
}
