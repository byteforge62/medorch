import type {
  DocCategory,
  DocLink,
  DocNavCategory,
  DocPage,
} from './docs-types';
import { gettingStartedPages } from './content/getting-started';
import { interfaceTourPages } from './content/interface-tour';
import { schedulingPages } from './content/scheduling';
import { resourcePages } from './content/resources';
import { operationalPages } from './content/operational';
import { recordPages } from './content/records';
import { patientCarePages } from './content/patient-care';
import { accountPages } from './content/account';
import { helpPages } from './content/help';
import { faqPages } from './content/faq';

export const DOC_CATEGORIES: DocCategory[] = [
  { id: 'getting-started', label: 'Getting started' },
  { id: 'core-features', label: 'Core features' },
  { id: 'account-access', label: 'Account & access' },
  { id: 'help', label: 'Help' },
];

export const DOC_PAGES: DocPage[] = [
  ...gettingStartedPages,
  ...interfaceTourPages,
  ...schedulingPages,
  ...resourcePages,
  ...operationalPages,
  ...recordPages,
  ...patientCarePages,
  ...accountPages,
  ...helpPages,
  ...faqPages,
];

const PAGE_BY_SLUG = new Map(DOC_PAGES.map((page) => [page.slug, page]));

export function getDocPage(slug: string): DocPage | null {
  return PAGE_BY_SLUG.get(slug) ?? null;
}

export function getDocCategory(id: string): DocCategory | null {
  return DOC_CATEGORIES.find((category) => category.id === id) ?? null;
}

export function getDocNavigation(): DocNavCategory[] {
  return DOC_CATEGORIES.map((category) => ({
    id: category.id,
    label: category.label,
    pages: DOC_PAGES.filter((page) => page.category === category.id).map(
      (page) => {
        const headings = page.blocks.flatMap((block) =>
          block.type === 'heading' ? [block.text] : [],
        );

        return {
          slug: page.slug,
          title: page.title,
          description: page.description,
          searchText: [
            page.title,
            page.description,
            ...(page.keywords ?? []),
            ...headings,
          ]
            .join(' ')
            .toLowerCase(),
        };
      },
    ),
  }));
}

export function getAdjacentDocs(slug: string): {
  previous: DocLink | null;
  next: DocLink | null;
} {
  const index = DOC_PAGES.findIndex((page) => page.slug === slug);

  if (index === -1) return { previous: null, next: null };

  const previous = DOC_PAGES[index - 1];
  const next = DOC_PAGES[index + 1];

  return {
    previous: previous
      ? { slug: previous.slug, title: previous.title }
      : null,
    next: next ? { slug: next.slug, title: next.title } : null,
  };
}
