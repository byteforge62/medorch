import { AppShell } from '@/components/layout/AppShell';
import { SessionProvider } from '@/providers/SessionProvider';
import { requireAuth } from '@/server/auth/authorization';


export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  await requireAuth();

  return (
    <SessionProvider>
      <AppShell>{children}</AppShell>
    </SessionProvider>
  );
}
