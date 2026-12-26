export type DocCalloutTone = 'tip' | 'warning' | 'note';

export interface DocAnnotation {
  /** Horizontal position as a percentage of the image width (0–100). */
  x: number;
  /** Vertical position as a percentage of the image height (0–100). */
  y: number;
  label: string;
}

export type DocBlock =
  | { type: 'heading'; level: 2 | 3; text: string }
  | { type: 'paragraph'; text: string }
  | { type: 'list'; items: string[]; ordered?: boolean }
  | { type: 'steps'; items: { title: string; body: string }[] }
  | {
      type: 'callout';
      tone: DocCalloutTone;
      title?: string;
      body: string;
    }
  | {
      type: 'screenshot';
      src: string;
      alt: string;
      caption: string;
      annotations?: DocAnnotation[];
    }
  | { type: 'table'; headers: string[]; rows: string[][] }
  | {
      type: 'cards';
      items: { title: string; body: string; href?: string }[];
    };

export interface DocPage {
  slug: string;
  category: string;
  title: string;
  description: string;
  /** Extra terms the sidebar search should match. */
  keywords?: string[];
  blocks: DocBlock[];
}

export interface DocCategory {
  id: string;
  label: string;
}

export interface DocNavPage {
  slug: string;
  title: string;
  description: string;
  searchText: string;
}

export interface DocNavCategory {
  id: string;
  label: string;
  pages: DocNavPage[];
}

export interface DocLink {
  slug: string;
  title: string;
}

export interface DocTocItem {
  id: string;
  text: string;
  level: 2 | 3;
}
