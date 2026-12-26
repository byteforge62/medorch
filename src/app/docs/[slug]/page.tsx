import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { DocsPageView } from '@/features/docs/components/DocsPage';
import { DOC_PAGES, getDocPage } from '@/features/docs/docs-content';

export const dynamicParams = false;

export function generateStaticParams() {
  return DOC_PAGES.filter((page) => page.slug !== 'introduction').map(
    (page) => ({ slug: page.slug }),
  );
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = getDocPage(slug);

  if (!page) return { title: 'Topic not found' };

  return {
    title: `${page.title} · Documentation`,
    description: page.description,
  };
}

export default async function DocTopicPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = getDocPage(slug);

  if (!page) notFound();

  return <DocsPageView slug={page.slug} />;
}
