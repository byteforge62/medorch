'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CaretRight,
  List,
  X,
} from '@phosphor-icons/react';
import { Wordmark } from '@/components/shared/Brand';
import { buttonClasses } from '@/components/ui/Button';
import { DocBlocks } from './DocBlocks';
import { DocToc } from './DocToc';
import { DocsSidebar, docHref } from './DocsSidebar';
import { themeAttribute } from '@/lib/preferences';
import type { ThemePreference } from '@/lib/preferences';
import { buildOutline } from '../docs-utils';
import type { DocLink, DocNavCategory, DocPage } from '../docs-types';

export interface DocsPortalProps {
  page: DocPage;
  navigation: DocNavCategory[];
  categoryLabel: string;
  previous: DocLink | null;
  next: DocLink | null;
  theme?: ThemePreference;
  highContrast?: boolean;
  basePath?: string;
  sectionLabel?: string;
}

export function DocsPortal({
  page,
  navigation,
  categoryLabel,
  previous,
  next,
  theme = 'SYSTEM',
  highContrast = false,
  basePath = '/docs',
  sectionLabel = 'Documentation',
}: DocsPortalProps) {
  const [query, setQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  const { toc, headingIds } = useMemo(
    () => buildOutline(page.blocks),
    [page.blocks],
  );

  useEffect(() => {
    if (!mobileOpen) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMobileOpen(false);
    };

    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [mobileOpen]);

  return (
    <div
      data-theme={themeAttribute(theme)}
      data-contrast={highContrast ? 'high' : 'standard'}
      className="bg-paper text-ink min-h-screen"
    >
      <header className="border-rule bg-paper/95 sticky top-0 z-40 border-b backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[100rem] items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open documentation menu"
              aria-expanded={mobileOpen}
              aria-controls="docs-mobile-navigation"
              className="border-rule bg-sheet text-ink-secondary hover:text-ink flex h-9 cursor-pointer items-center gap-1.5 rounded-full border px-3 text-[12px] font-semibold shadow-xs transition-colors lg:hidden"
            >
              <List size={16} weight="bold" aria-hidden="true" />
              <span className="hidden min-[360px]:inline">Menu</span>
            </button>

            <span className="hidden sm:block">
              <Wordmark href="/" size="md" />
            </span>
            <span className="sm:hidden">
              <Wordmark href="/" size="sm" />
            </span>

            <span
              className="bg-rule hidden h-5 w-px sm:block"
              aria-hidden="true"
            />

            <Link
              href={basePath}
              className="text-ink-secondary hover:text-ink hidden items-center gap-1.5 text-[12.5px] font-semibold transition-colors sm:inline-flex"
            >
              <BookOpen size={15} aria-hidden="true" />
              {sectionLabel}
            </Link>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            <span className="hidden sm:block">
              <Link
                href="/"
                className={buttonClasses({
                  variant: 'ghost',
                  size: 'sm',
                })}
              >
                Open MedOrch
              </Link>
            </span>
            <Link href="/login" className={buttonClasses({ size: 'sm' })}>
              Sign in
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid w-full max-w-[100rem] grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-[16.5rem_minmax(0,1fr)] lg:gap-8 lg:px-8 xl:grid-cols-[16.5rem_minmax(0,1fr)_15rem]">
        {/* Left sidebar — sticky on desktop */}
        <aside className="hidden lg:block">
          <div className="border-rule sticky top-16 flex h-[calc(100vh-4rem)] flex-col border-r pr-4 pt-6">
            <DocsSidebar
              id="docs-sidebar"
              basePath={basePath}
              categories={navigation}
              currentSlug={page.slug}
              query={query}
              onQueryChange={setQuery}
            />
          </div>
        </aside>

        {/* Center content column */}
        <main className="min-w-0 py-7 lg:py-9">
          <div className="mx-auto w-full max-w-[750px]">
            <nav aria-label="Breadcrumb">
              <ol className="text-ink-muted flex flex-wrap items-center gap-1.5 text-[12px]">
                <li>
                  <Link
                    href="/"
                    className="hover:text-ink underline-offset-4 hover:underline"
                  >
                    Home
                  </Link>
                </li>
                <li aria-hidden="true">
                  <CaretRight size={9} weight="bold" />
                </li>
                <li>
                  <Link
                    href={basePath}
                    className="hover:text-ink underline-offset-4 hover:underline"
                  >
                    {basePath === '/docs' ? 'Docs' : 'Guide'}
                  </Link>
                </li>
                <li aria-hidden="true">
                  <CaretRight size={9} weight="bold" />
                </li>
                <li>{categoryLabel}</li>
                <li aria-hidden="true">
                  <CaretRight size={9} weight="bold" />
                </li>
                <li>
                  <span
                    aria-current="page"
                    className="text-ink font-semibold"
                  >
                    {page.title}
                  </span>
                </li>
              </ol>
            </nav>

            <header className="border-rule mt-4 border-b pb-6">
              <p className="ui-kicker">{categoryLabel}</p>
              <h1 className="display text-midnight mt-3 text-[clamp(2rem,1.4rem+2.2vw,3rem)]">
                {page.title}
              </h1>
              <p className="lede mt-3 max-w-[65ch] text-[14.5px]">
                {page.description}
              </p>
            </header>

            <article className="text-ink-secondary mt-7 space-y-5 text-[15px] leading-7">
              <DocBlocks blocks={page.blocks} headingIds={headingIds} />
            </article>

            <nav
              aria-label="Documentation pages"
              className="border-rule mt-12 grid gap-3 border-t pt-6 sm:grid-cols-2"
            >
              {previous ? (
                <Link
                  href={docHref(previous.slug, basePath)}
                  className="panel panel-hover group block p-4"
                >
                  <span className="text-ink-muted inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase">
                    <ArrowLeft size={12} weight="bold" aria-hidden="true" />
                    Previous
                  </span>
                  <span className="font-display text-ink group-hover:text-primary mt-1.5 block text-[15px] leading-snug font-bold transition-colors">
                    {previous.title}
                  </span>
                </Link>
              ) : (
                <span className="hidden sm:block" aria-hidden="true" />
              )}

              {next ? (
                <Link
                  href={docHref(next.slug, basePath)}
                  className="panel panel-hover group block p-4 sm:text-right"
                >
                  <span className="text-ink-muted inline-flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.06em] uppercase sm:flex-row-reverse">
                    <ArrowRight size={12} weight="bold" aria-hidden="true" />
                    Next
                  </span>
                  <span className="font-display text-ink group-hover:text-primary mt-1.5 block text-[15px] leading-snug font-bold transition-colors">
                    {next.title}
                  </span>
                </Link>
              ) : null}
            </nav>
          </div>
        </main>

        {/* Right sidebar — sticky "On this page" */}
        <aside className="hidden xl:block">
          <div className="thin-scroll sticky top-16 max-h-[calc(100vh-4rem)] overflow-y-auto py-9 pl-2">
            <DocToc items={toc} />
          </div>
        </aside>
      </div>

      {/* Mobile slide-out drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close documentation menu"
            onClick={() => setMobileOpen(false)}
            className="bg-rail/60 absolute inset-0 h-full w-full cursor-default"
          />
          <aside
            id="docs-mobile-navigation"
            role="dialog"
            aria-modal="true"
            aria-label="Documentation navigation"
            className="drawer-panel-enter border-rule bg-sheet absolute inset-y-0 left-0 flex w-[19rem] max-w-[86vw] flex-col border-r shadow-lg"
          >
            <div className="border-rule flex h-16 shrink-0 items-center justify-between border-b px-4">
              <Wordmark href="/" size="sm" />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label="Close documentation menu"
                className="text-ink-muted hover:text-ink hover:bg-surface-subtle flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors"
              >
                <X size={18} weight="bold" aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 flex-1 p-4">
              <DocsSidebar
                id="docs-mobile-sidebar"
                basePath={basePath}
                categories={navigation}
                currentSlug={page.slug}
                query={query}
                onQueryChange={setQuery}
                onNavigate={() => {
                  setMobileOpen(false);
                  setQuery('');
                }}
              />
            </div>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
