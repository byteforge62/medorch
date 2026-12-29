import { requireAuth } from '@/server/auth/authorization';
import { SettingsWorkspace } from '@/features/settings/components/SettingsWorkspace';

export default async function SettingsPage() {
  await requireAuth();

  return <SettingsWorkspace />;
}
