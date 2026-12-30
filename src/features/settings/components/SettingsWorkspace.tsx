'use client';

import { FormEvent, useState, type ComponentType } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { signOut, useSession } from 'next-auth/react';
import {
  CheckCircle,
  Clock,
  LockKey,
  Monitor,
  Moon,
  Palette,
  ShieldCheck,
  SidebarSimple,
  Sun,
  type IconProps,
} from '@phosphor-icons/react';

import { PageHeader } from '@/components/ui/PageHeader';
import { Button } from '@/components/ui/Button';
import { Field, TextInput, Toggle } from '@/components/ui/Input';
import { useToast } from '@/components/ui/ToastProvider';
import { usePreferences } from '@/providers/PreferencesProvider';
import { apiClient } from '@/lib/api/client';
import type { ThemePreference } from '@/lib/preferences';

const THEME_OPTIONS: {
  value: ThemePreference;
  label: string;
  description: string;
  icon: ComponentType<IconProps>;
}[] = [
  {
    value: 'LIGHT',
    label: 'Light',
    description: 'Bright porcelain surfaces for daylight work.',
    icon: Sun,
  },
  {
    value: 'DARK',
    label: 'Dark',
    description: 'Lower light for dim reading rooms and night shifts.',
    icon: Moon,
  },
  {
    value: 'SYSTEM',
    label: 'Device',
    description: 'Follow the light or dark setting of this device.',
    icon: Monitor,
  },
];

function roleLabel(role?: string) {
  if (!role) return '—';
  return role
    .toLowerCase()
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

export function SettingsWorkspace() {
  const router = useRouter();
  const toast = useToast();
  const { data: session } = useSession();
  const { preferences, isSaving, updatePreferences } = usePreferences();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordSaving, setPasswordSaving] = useState(false);

  const user = session?.user;

  async function savePreference(
    changes: Parameters<typeof updatePreferences>[0],
    fallbackMessage: string,
  ) {
    try {
      await updatePreferences(changes);
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : fallbackMessage,
      );
    }
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPasswordError('');

    if (newPassword.length < 12) {
      setPasswordError('Your new password must contain at least 12 characters.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('The new passwords do not match.');
      return;
    }

    if (newPassword === currentPassword) {
      setPasswordError(
        'Choose a new password that is different from your current password.',
      );
      return;
    }

    setPasswordSaving(true);

    try {
      await apiClient.patch<{ message: string }>('/api/me/password', {
        currentPassword,
        newPassword,
      });

      toast.success('Password changed. Sign in again with your new password.');
      await signOut({ redirect: false });
      router.push('/login?password=changed');
      router.refresh();
    } catch (error) {
      setPasswordError(
        error instanceof Error && error.message
          ? error.message
          : 'Unable to change your password. Please try again.',
      );
      setPasswordSaving(false);
    }
  }

  return (
    <main className="space-y-6">
      <PageHeader
        eyebrow="Account"
        title="Settings"
        description="Control how MedOrch looks and what it shows on your account. Your choices are saved to your profile and used on every device when you sign in."
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)]">
        <div className="min-w-0 space-y-6">
          <section className="panel" aria-labelledby="appearance-heading">
            <div className="border-rule flex items-center gap-2 border-b px-5 py-4">
              <Palette size={17} className="text-primary" aria-hidden="true" />
              <div>
                <h2
                  id="appearance-heading"
                  className="text-foreground text-[14px] font-semibold"
                >
                  Appearance
                </h2>
                <p className="text-ink-muted text-[12px]">
                  Theme and motion for your workspace.
                </p>
              </div>
            </div>

            <div className="space-y-5 p-5">
              <div>
                <p
                  id="theme-label"
                  className="text-ink-secondary mb-2.5 text-[12.5px] font-semibold"
                >
                  Theme
                </p>
                <div
                  role="radiogroup"
                  aria-labelledby="theme-label"
                  className="grid gap-3 sm:grid-cols-3"
                >
                  {THEME_OPTIONS.map((option) => {
                    const Icon = option.icon;
                    const selected = preferences.theme === option.value;

                    return (
                      <button
                        key={option.value}
                        type="button"
                        role="radio"
                        aria-checked={selected}
                        disabled={isSaving}
                        onClick={() => {
                          if (selected) return;
                          void savePreference(
                            { theme: option.value },
                            'Could not save your theme. Try again.',
                          );
                        }}
                        className={`cursor-pointer rounded-[var(--radius-md)] border p-3.5 text-left transition-colors disabled:cursor-wait disabled:opacity-70 ${
                          selected
                            ? 'border-primary bg-primary-soft/60 ring-primary/25 ring-2'
                            : 'border-rule bg-sheet hover:border-cobalt/40 hover:bg-surface-subtle'
                        }`}
                      >
                        <span className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-8 w-8 items-center justify-center rounded-[9px] ${
                              selected
                                ? 'bg-primary text-primary-ink'
                                : 'bg-surface-muted text-ink-secondary'
                            }`}
                          >
                            <Icon size={16} aria-hidden="true" />
                          </span>
                          {selected ? (
                            <CheckCircle
                              size={16}
                              weight="fill"
                              className="text-primary"
                              aria-hidden="true"
                            />
                          ) : null}
                        </span>
                        <span className="text-foreground mt-2.5 block text-[13px] font-semibold">
                          {option.label}
                        </span>
                        <span className="text-ink-muted mt-0.5 block text-[11.5px] leading-snug">
                          {option.description}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="border-rule border-t pt-4">
                <Toggle
                  label="Reduce motion"
                  description="Turn off entrance animations, transitions and moving accents across the workspace."
                  checked={preferences.reduceMotion}
                  disabled={isSaving}
                  onChange={(next) =>
                    void savePreference(
                      { reduceMotion: next },
                      'Could not save the motion setting. Try again.',
                    )
                  }
                />
              </div>
            </div>
          </section>

          <section className="panel" aria-labelledby="workspace-heading">
            <div className="border-rule flex items-center gap-2 border-b px-5 py-4">
              <SidebarSimple
                size={17}
                className="text-primary"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="workspace-heading"
                  className="text-foreground text-[14px] font-semibold"
                >
                  Workspace & display
                </h2>
                <p className="text-ink-muted text-[12px]">
                  Layout, contrast and clock choices for your workspace.
                </p>
              </div>
            </div>

            <div className="space-y-5 p-5">
              <Toggle
                label="Compact sidebar"
                description="Show only icons in the desktop sidebar to free horizontal space for schedules and tables."
                checked={preferences.compactSidebar}
                disabled={isSaving}
                onChange={(next) =>
                  void savePreference(
                    { compactSidebar: next },
                    'Could not save the sidebar setting. Try again.',
                  )
                }
              />

              <div className="border-rule border-t pt-4">
                <Toggle
                  label="High contrast"
                  description="Use darker text and stronger borders across the workspace."
                  checked={preferences.highContrast}
                  disabled={isSaving}
                  onChange={(next) =>
                    void savePreference(
                      { highContrast: next },
                      'Could not save the contrast setting. Try again.',
                    )
                  }
                />
              </div>

              <div className="border-rule flex items-center gap-2 border-t pt-4">
                <Clock
                  size={15}
                  className="text-ink-subtle"
                  aria-hidden="true"
                />
                <p className="text-ink-secondary text-[12px] font-semibold">
                  Header clock
                </p>
              </div>

              <Toggle
                label="24-hour clock"
                description="Show the header clock in 24-hour time. Turn off for AM and PM."
                checked={preferences.clock24Hour}
                disabled={isSaving}
                onChange={(next) =>
                  void savePreference(
                    { clock24Hour: next },
                    'Could not save the clock setting. Try again.',
                  )
                }
              />

              <div className="border-rule border-t pt-4">
                <Toggle
                  label="Show seconds in clock"
                  description="Include seconds in the header clock. Turn off for a quieter display."
                  checked={preferences.showClockSeconds}
                  disabled={isSaving}
                  onChange={(next) =>
                    void savePreference(
                      { showClockSeconds: next },
                      'Could not save the clock setting. Try again.',
                    )
                  }
                />
              </div>
            </div>
          </section>

          <section className="panel" aria-labelledby="privacy-heading">
            <div className="border-rule flex items-center gap-2 border-b px-5 py-4">
              <ShieldCheck
                size={17}
                className="text-primary"
                aria-hidden="true"
              />
              <div>
                <h2
                  id="privacy-heading"
                  className="text-foreground text-[14px] font-semibold"
                >
                  Privacy
                </h2>
                <p className="text-ink-muted text-[12px]">
                  Control what appears on screen around other people.
                </p>
              </div>
            </div>

            <div className="space-y-5 p-5">
              <Toggle
                label="Show my name in the header and sidebar"
                description="Turn off on shared workstations to hide your name, role and initials. Sign out is always available."
                checked={preferences.showIdentityInHeader}
                disabled={isSaving}
                onChange={(next) =>
                  void savePreference(
                    { showIdentityInHeader: next },
                    'Could not save the privacy setting. Try again.',
                  )
                }
              />

              <div className="border-rule border-t pt-4">
                <Toggle
                  label="Show notification previews"
                  description="When off, the alert popup and dashboard feeds show a neutral message instead of alert titles and details. Open the Alerts page to read them."
                  checked={preferences.showAlertPreviews}
                  disabled={isSaving}
                  onChange={(next) =>
                    void savePreference(
                      { showAlertPreviews: next },
                      'Could not save the privacy setting. Try again.',
                    )
                  }
                />
              </div>
            </div>
          </section>

          <section className="panel" aria-labelledby="password-heading">
            <div className="border-rule flex items-center gap-2 border-b px-5 py-4">
              <LockKey size={17} className="text-primary" aria-hidden="true" />
              <div>
                <h2
                  id="password-heading"
                  className="text-foreground text-[14px] font-semibold"
                >
                  Password
                </h2>
                <p className="text-ink-muted text-[12px]">
                  Change the password for this account.
                </p>
              </div>
            </div>

            <form
              onSubmit={handlePasswordSubmit}
              className="space-y-4 p-5"
              noValidate
            >
              <Field
                label="Current password"
                htmlFor="current-password"
                required
              >
                <TextInput
                  id="current-password"
                  type="password"
                  autoComplete="current-password"
                  value={currentPassword}
                  onChange={(event) => setCurrentPassword(event.target.value)}
                  disabled={passwordSaving}
                  placeholder="Enter your current password"
                  required
                />
              </Field>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field
                  label="New password"
                  htmlFor="new-password"
                  hint="Use 12 to 128 characters."
                  required
                >
                  <TextInput
                    id="new-password"
                    type="password"
                    autoComplete="new-password"
                    value={newPassword}
                    onChange={(event) => setNewPassword(event.target.value)}
                    disabled={passwordSaving}
                    placeholder="12 characters minimum"
                    minLength={12}
                    maxLength={128}
                    required
                  />
                </Field>

                <Field
                  label="Confirm new password"
                  htmlFor="confirm-password"
                  required
                >
                  <TextInput
                    id="confirm-password"
                    type="password"
                    autoComplete="new-password"
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    disabled={passwordSaving}
                    placeholder="Re-enter the new password"
                    maxLength={128}
                    required
                  />
                </Field>
              </div>

              {passwordError ? (
                <p
                  role="alert"
                  className="border-danger-border bg-danger-soft text-danger rounded-[var(--radius-control)] border px-3.5 py-2.5 text-[12.5px] font-medium"
                >
                  {passwordError}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <p className="text-ink-muted text-[11.5px] leading-relaxed">
                  Changing your password signs you out on every device. Forgot
                  your current password?{' '}
                  <Link
                    href="/forgot-password"
                    className="text-primary font-semibold hover:underline"
                  >
                    Request a reset link
                  </Link>
                  .
                </p>
                <Button
                  type="submit"
                  size="md"
                  isLoading={passwordSaving}
                  loadingLabel="Changing password"
                >
                  Update password
                </Button>
              </div>
            </form>
          </section>
        </div>

        <aside className="min-w-0">
          <section
            className="panel overflow-hidden lg:sticky lg:top-24"
            aria-labelledby="account-heading"
          >
            <div className="border-rule border-b px-5 py-4">
              <p className="eyebrow">Signed in as</p>
              <h2
                id="account-heading"
                className="text-foreground mt-1 text-[15px] font-semibold"
              >
                {user?.name || 'Account'}
              </h2>
            </div>
            <dl className="divide-rule divide-y">
              <div className="flex items-baseline justify-between gap-3 px-5 py-3">
                <dt className="text-ink-subtle text-[11.5px]">Email</dt>
                <dd className="text-foreground max-w-[65%] truncate text-right text-[12px]">
                  {user?.email ?? '—'}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-5 py-3">
                <dt className="text-ink-subtle text-[11.5px]">Role</dt>
                <dd className="text-foreground text-right text-[12px]">
                  {roleLabel(user?.role)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 px-5 py-3">
                <dt className="text-ink-subtle text-[11.5px]">Account status</dt>
                <dd className="text-success text-right text-[12px] font-semibold">
                  {user?.status === 'ACTIVE' ? 'Active' : roleLabel(user?.status)}
                </dd>
              </div>
            </dl>
            <p className="text-ink-muted border-rule border-t px-5 py-4 text-[11.5px] leading-relaxed">
              Preferences are stored on your MedOrch account. A new device loads
              them before the workspace appears, so your theme is ready on the
              first screen.
            </p>
          </section>
        </aside>
      </div>
    </main>
  );
}
