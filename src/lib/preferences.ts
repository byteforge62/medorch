export const THEME_PREFERENCES = ['LIGHT', 'DARK', 'SYSTEM'] as const;

export type ThemePreference = (typeof THEME_PREFERENCES)[number];

export type UserPreferences = {
  theme: ThemePreference;
  reduceMotion: boolean;
  showIdentityInHeader: boolean;
  showAlertPreviews: boolean;
  compactSidebar: boolean;
  highContrast: boolean;
  clock24Hour: boolean;
  showClockSeconds: boolean;
};

export const DEFAULT_PREFERENCES: UserPreferences = {
  theme: 'SYSTEM',
  reduceMotion: false,
  showIdentityInHeader: true,
  showAlertPreviews: true,
  compactSidebar: false,
  highContrast: false,
  clock24Hour: true,
  showClockSeconds: true,
};

export function themeAttribute(theme: ThemePreference) {
  return theme.toLowerCase() as 'light' | 'dark' | 'system';
}

export function isThemePreference(value: unknown): value is ThemePreference {
  return (
    typeof value === 'string' &&
    (THEME_PREFERENCES as readonly string[]).includes(value)
  );
}
