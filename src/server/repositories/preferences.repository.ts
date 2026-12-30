import { prisma } from '@/server/db/prisma';
import type { ThemePreference } from '@/generated/prisma/enums';
import type { UserPreferences } from '@/lib/preferences';

const preferenceSelect = {
  theme: true,
  reduceMotion: true,
  showIdentityInHeader: true,
  showAlertPreviews: true,
  compactSidebar: true,
  highContrast: true,
  clock24Hour: true,
  showClockSeconds: true,
} as const;

type PreferenceRow = {
  theme: ThemePreference;
  reduceMotion: boolean;
  showIdentityInHeader: boolean;
  showAlertPreviews: boolean;
  compactSidebar: boolean;
  highContrast: boolean;
  clock24Hour: boolean;
  showClockSeconds: boolean;
};

export async function findUserPreferences(
  userId: string,
): Promise<UserPreferences | null> {
  const row = await prisma.userPreference.findUnique({
    where: { userId },
    select: preferenceSelect,
  });

  return row ? (row as PreferenceRow) : null;
}

export async function upsertUserPreferences(
  userId: string,
  data: Partial<UserPreferences>,
): Promise<UserPreferences> {
  const row = await prisma.userPreference.upsert({
    where: { userId },
    create: {
      userId,
      ...data,
    },
    update: data,
    select: preferenceSelect,
  });

  return row as PreferenceRow;
}

export async function findUserPasswordRecord(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      passwordHash: true,
    },
  });
}
