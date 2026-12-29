import { AppShell } from '@/components/layout/AppShell';
import { SessionProvider } from '@/providers/SessionProvider';
import { PreferencesProvider } from '@/providers/PreferencesProvider';
import { requireAuth } from '@/server/auth/authorization';
import { getUserPreferences } from '@/server/services/preferences.service';


export default async function WorkspaceLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await requireAuth();
  const preferences = await getUserPreferences(session.user.id);

  return (
    <SessionProvider>
      <PreferencesProvider initialPreferences={preferences}>
        <AppShell>{children}</AppShell>
      </PreferencesProvider>
    </SessionProvider>
  );
}
