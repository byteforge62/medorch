import 'server-only';

import { prisma } from '@/server/db/prisma';
import { isMissingTableError } from '@/server/db/database-errors';
import { hashPassword, verifyPassword } from '@/server/auth/password';
import { DEFAULT_PREFERENCES, type UserPreferences } from '@/lib/preferences';
import {
  findUserPasswordRecord,
  findUserPreferences,
  upsertUserPreferences,
} from '@/server/repositories/preferences.repository';
import { createAuditLog } from '@/server/repositories/audit.repository';

export async function getUserPreferences(
  userId: string,
): Promise<UserPreferences> {
  try {
    const stored = await findUserPreferences(userId);

    return stored ?? DEFAULT_PREFERENCES;
  } catch (error) {
    // A deployment can reach the workspace before its migration has run.
    // Defaults keep sign-in and the workspace usable until the table exists.
    if (isMissingTableError(error)) {
      console.warn(
        '[preferences] UserPreference table is not available; using default preferences.',
      );

      return DEFAULT_PREFERENCES;
    }

    throw error;
  }
}

export async function updateUserPreferences(
  userId: string,
  changes: Partial<UserPreferences>,
): Promise<UserPreferences> {
  return upsertUserPreferences(userId, changes);
}

export type ChangePasswordResult =
  | { changed: true }
  | { changed: false; reason: 'not_found' | 'invalid_current' | 'reused' };

export async function changeOwnPassword(
  userId: string,
  currentPassword: string,
  newPassword: string,
): Promise<ChangePasswordResult> {
  const user = await findUserPasswordRecord(userId);

  if (!user) {
    return { changed: false, reason: 'not_found' };
  }

  const currentValid = await verifyPassword(currentPassword, user.passwordHash);

  if (!currentValid) {
    return { changed: false, reason: 'invalid_current' };
  }

  const reusesCurrent = await verifyPassword(newPassword, user.passwordHash);

  if (reusesCurrent) {
    return { changed: false, reason: 'reused' };
  }

  const passwordHash = await hashPassword(newPassword);

  // Bumping sessionVersion signs out every device, including this one.
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: userId },
      data: {
        passwordHash,
        sessionVersion: { increment: 1 },
      },
    });

    await tx.passwordResetToken.deleteMany({ where: { userId } });

    await createAuditLog(
      {
        userId,
        action: 'UPDATE',
        entity: 'User',
        entityId: userId,
        description: 'Password changed from account settings.',
      },
      tx,
    );
  });

  return { changed: true };
}
