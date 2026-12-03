import { PreviewClient } from '@/app/preview/[module]/PreviewClient';

export const metadata = {
  title: 'Preview',
  robots: { index: false, follow: false },
};

export default async function PreviewPage({
  params,
}: {
  params: Promise<{ module: string }>;
}) {
  const { module } = await params;

  return <PreviewClient module={module} />;
}
