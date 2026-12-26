import type { DocBlock, DocTocItem } from './docs-types';

export function slugifyHeading(value: string) {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Build stable anchor ids for every H2/H3 and the matching "On this page" list.
 * The ids are keyed by block index so repeated heading text stays unique.
 */
export function buildOutline(blocks: DocBlock[]) {
  const counts = new Map<string, number>();
  const toc: DocTocItem[] = [];
  const headingIds = new Map<number, string>();

  blocks.forEach((block, index) => {
    if (block.type !== 'heading') return;

    const base = slugifyHeading(block.text) || `section-${index + 1}`;
    const seen = counts.get(base) ?? 0;
    const id = seen === 0 ? base : `${base}-${seen + 1}`;

    counts.set(base, seen + 1);
    headingIds.set(index, id);
    toc.push({ id, text: block.text, level: block.level });
  });

  return { toc, headingIds };
}
