'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CaretDown,
  CaretRight,
  MagnifyingGlass,
  X,
} from '@phosphor-icons/react';
import type { DocNavCategory } from '../docs-types';

export interface DocsSidebarProps {
  /** Unique prefix so the desktop and drawer search fields do not collide. */
  id: string;
  categories: DocNavCategory[];
  currentSlug: string;
  query: string;
  onQueryChange: (value: string) => void;
  onNavigate?: () => void;
}

export function docHref(slug: string, basePath = '/docs') {
  if (basePath === '/docs') {
    return slug === 'introduction' ? '/docs' : `/docs/${slug}`;
  }
  return `${basePath}/${slug}`;
}

export function DocsSidebar({
  id,
  categories,
  currentSlug,
  query,
  onQueryChange,
  onNavigate,
  basePath = '/docs',
}: DocsSidebarProps & { basePath?: string }) {
  const [collapsed, setCollapsed] = useState<Record<string, boolean>>({});
  const term = query.trim().toLowerCase();
  const searching = term.length > 0;

  const visibleCategories = useMemo(
    () =>
      categories
        .map((category) => ({
          ...category,
          pages: searching
            ? category.pages.filter((page) => page.searchText.includes(term))
            : category.pages,
        }))
        .filter((category) => category.pages.length > 0),
    [categories, searching, term],
  );

  const resultCount = visibleCategories.reduce(
    (total, category) => total + category.pages.length,
    0,
  );

  const searchId = `${id}-search`;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 pb-4">
        <label htmlFor={searchId} className="sr-only">
          Filter documentation topics
        </label>
        <div className="control flex h-10 items-center gap-2 rounded-full px-3.5">
          <MagnifyingGlass
            size={14}
            className="text-ink-subtle shrink-0"
            aria-hidden="true"
          />
          <input
            id={searchId}
            type="search"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            placeholder="Filter topics…"
            autoComplete="off"
            className="text-ink placeholder:text-ink-subtle w-full min-w-0 border-0 bg-transparent text-[12.5px] outline-none"
          />
          {query ? (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label="Clear topic filter"
              className="text-ink-subtle hover:text-ink flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full transition-colors"
            >
              <X size={12} weight="bold" aria-hidden="true" />
            </button>
          ) : null}
        </div>
        {searching ? (
          <p className="text-ink-subtle mt-2 px-1 text-[11px]" aria-live="polite">
            {resultCount} {resultCount === 1 ? 'topic' : 'topics'} match
          </p>
        ) : null}
      </div>

      <nav
        aria-label="Documentation topics"
        className="thin-scroll min-h-0 flex-1 overflow-y-auto pr-1 pb-8"
      >
        {visibleCategories.length === 0 ? (
          <div className="border-rule bg-surface-subtle mt-1 rounded-[var(--radius-control)] border px-3 py-4 text-center">
            <p className="text-ink-secondary text-[12.5px] leading-relaxed">
              No topics match &ldquo;{query.trim()}&rdquo;.
            </p>
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="text-primary mt-2 cursor-pointer text-[12px] font-semibold hover:underline"
            >
              Clear search
            </button>
          </div>
        ) : (
          visibleCategories.map((category) => {
            const isCollapsed = !searching && Boolean(collapsed[category.id]);
            const panelId = `${id}-category-${category.id}`;

            return (
              <section key={category.id} className="mb-4">
                <button
                  type="button"
                  onClick={() =>
                    setCollapsed((current) => ({
                      ...current,
                      [category.id]: !current[category.id],
                    }))
                  }
                  aria-expanded={!isCollapsed}
                  aria-controls={panelId}
                  disabled={searching}
                  className="text-ink-muted hover:text-ink flex w-full cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-control)] px-2 py-1.5 text-left text-[11px] font-semibold tracking-[0.07em] uppercase transition-colors disabled:cursor-default"
                >
                  <span>{category.label}</span>
                  {isCollapsed ? (
                    <CaretRight size={11} weight="bold" aria-hidden="true" />
                  ) : (
                    <CaretDown size={11} weight="bold" aria-hidden="true" />
                  )}
                </button>

                {!isCollapsed ? (
                  <ul id={panelId} className="mt-1 space-y-0.5">
                    {category.pages.map((page) => {
                      const active = page.slug === currentSlug;

                      return (
                        <li key={page.slug}>
                          <Link
                            href={docHref(page.slug, basePath)}
                            onClick={onNavigate}
                            aria-current={active ? 'page' : undefined}
                            className={`relative flex items-center gap-2 rounded-[10px] px-3 py-2 text-[13px] leading-snug transition-colors ${
                              active
                                ? 'bg-primary-soft/65 text-primary font-semibold'
                                : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink font-medium'
                            }`}
                          >
                            {active ? (
                              <span
                                aria-hidden="true"
                                className="bg-primary absolute top-1/2 left-0 h-4 w-[3px] -translate-y-1/2 rounded-full"
                              />
                            ) : null}
                            <span className="min-w-0 flex-1">{page.title}</span>
                          </Link>
                        </li>
                      );
                    })}
                  </ul>
                ) : null}
              </section>
            );
          })
        )}
      </nav>
    </div>
  );
}
