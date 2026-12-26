import { notFound } from 'next/navigation';
import {
  getAdjacentDocs,
  getDocCategory,
  getDocNavigation,
  getDocPage,
} from '../docs-content';
import { DocsPortal } from './DocsPortal';

export function DocsPageView({ slug }: { slug: string }) {
  const page = getDocPage(slug);

  if (!page) notFound();

  const category = getDocCategory(page.category);
  const { previous, next } = getAdjacentDocs(slug);

  return (
    <DocsPortal
      key={page.slug}
      page={page}
      navigation={getDocNavigation()}
      categoryLabel={category?.label ?? 'Documentation'}
      previous={previous}
      next={next}
    />
  );
}
