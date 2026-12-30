import { z } from 'zod';

import { THEME_PREFERENCES } from '@/lib/preferences';

export const updatePreferencesSchema = z
  .object({
    theme: z.enum(THEME_PREFERENCES).optional(),
    reduceMotion: z.boolean().optional(),
    showIdentityInHeader: z.boolean().optional(),
    showAlertPreviews: z.boolean().optional(),
    compactSidebar: z.boolean().optional(),
    highContrast: z.boolean().optional(),
    clock24Hour: z.boolean().optional(),
    showClockSeconds: z.boolean().optional(),
  })
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one preference must be supplied.',
  });

export type UpdatePreferencesInput = z.infer<typeof updatePreferencesSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z
      .string()
      .min(12, 'Password must contain at least 12 characters.')
      .max(128),
  })
  .strict();
