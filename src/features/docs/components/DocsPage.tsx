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