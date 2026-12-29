'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useState,
} from 'react';

import { apiClient } from '@/lib/api/client';
import {
  DEFAULT_PREFERENCES,
  type UserPreferences,
} from '@/lib/preferences';

type PreferencesContextValue = {
  preferences: UserPreferences;
  isSaving: boolean;
  updatePreferences: (
    changes: Partial<UserPreferences>,
  ) => Promise<UserPreferences>;
};

const PreferencesContext = createContext<PreferencesContextValue>({
  preferences: DEFAULT_PREFERENCES,
  isSaving: false,
  updatePreferences: async () => DEFAULT_PREFERENCES,
});

export function PreferencesProvider({
  initialPreferences,
  children,
}: {
  initialPreferences: UserPreferences;
  children: React.ReactNode;
}) {
  const [preferences, setPreferences] =
    useState<UserPreferences>(initialPreferences);
  const [isSaving, setIsSaving] = useState(false);

  const updatePreferences = useCallback(
    async (changes: Partial<UserPreferences>) => {
      const previous = preferences;
      setPreferences({ ...previous, ...changes });
      setIsSaving(true);

      try {
        const saved = await apiClient.patch<UserPreferences>(
          '/api/me/preferences',
          changes,
        );
        setPreferences(saved);
        return saved;
      } catch (error) {
        setPreferences(previous);
        throw error;
      } finally {
        setIsSaving(false);
      }
    },
    [preferences],
  );

  return (
    <PreferencesContext.Provider
      value={{ preferences, isSaving, updatePreferences }}
    >
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
