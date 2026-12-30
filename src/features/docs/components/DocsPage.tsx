import { auth } from '@/auth';
import { getUserPreferences } from '@/server/services/preferences.service';
import { DEFAULT_PREFERENCES } from '@/lib/preferences';
import { notFound } from 'next/navigation';
import {
  getAdjacentDocs,
  getDocCategory,
  getDocNavigation,
  getDocPage,
} from '../docs-content';
import {
  getAdjacentRoleDocs,
  getRoleDocNavigation,
  getRoleDocPage,
  getRoleDocSet,
  normalizeDocRole,
} from '../role-docs';
import { DocsPortal } from './DocsPortal';

export async function DocsPageView({ slug }: { slug: string }) {
  const page = getDocPage(slug);

  if (!page) notFound();

  const category = getDocCategory(page.category);
  const { previous, next } = getAdjacentDocs(slug);

  const session = await auth();
  const preferences = session?.user?.id
    ? await getUserPreferences(session.user.id)
    : DEFAULT_PREFERENCES;

  return (
    <DocsPortal
      key={page.slug}
      page={page}
      navigation={getDocNavigation()}
      categoryLabel={category?.label ?? 'Documentation'}
      previous={previous}
      next={next}
      theme={preferences.theme}
      highContrast={preferences.highContrast}
    />
  );
}

export async function RoleDocsPageView({
  role,
  slug,
}: {
  role: string;
  slug: string | null;
}) {
  const docRole = normalizeDocRole(role);
  const set = getRoleDocSet(docRole);
  const page = slug
    ? getRoleDocPage(docRole, slug)
    : (set.pages[0] ?? null);

  if (!page) notFound();

  const { previous, next } = getAdjacentRoleDocs(docRole, page.slug);

  const session = await auth();
  const preferences = session?.user?.id
    ? await getUserPreferences(session.user.id)
    : DEFAULT_PREFERENCES;

  return (
    <DocsPortal
      key={`${docRole}-${page.slug}`}
      page={page}
      navigation={getRoleDocNavigation(docRole)}
      categoryLabel={set.label}
      previous={previous}
      next={next}
      theme={preferences.theme}
      highContrast={preferences.highContrast}
      basePath="/docs/workspace"
      sectionLabel={`${set.label} guide`}
    />
  );
}