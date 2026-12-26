import type { Metadata } from 'next';
import { DocsPageView } from '@/features/docs/components/DocsPage';

export const metadata: Metadata = {
  title: 'Documentation',
  description:
    'User guides for MedOrch: quickstart, workspace tour, core features, account and privacy, and troubleshooting.',
};

export default function DocsHomePage() {
  return <DocsPageView slug="introduction" />;
}
