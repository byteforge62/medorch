'use client';

import { useEffect, useRef } from 'react';
import { apiClient } from '@/lib/api/client';

/** How often each view checks one small version endpoint. */
export const LIVE_CHECK_INTERVAL_MS = 2_500;

/** Safety net when a change is missed by the version check. */
export const FALLBACK_REFRESH_INTERVAL_MS = 60_000;

export const DATA_CHANGED_EVENT = 'medorch:data-changed';

type LiveVersionResponse = {
  version: string;
};

/**
 * Keeps a view aligned with the server. It checks a lightweight data version
 * every few seconds and reloads only when something changed. It also reloads
 * when the tab regains focus, after a local write, and once a minute as a
 * safety net.
 */
export function useAutoRefresh(
  refresh: () => void,
  options?: { intervalMs?: number; enabled?: boolean },
) {
  const refreshRef = useRef(refresh);
  const enabled = options?.enabled ?? true;
  const checkIntervalMs = options?.intervalMs ?? LIVE_CHECK_INTERVAL_MS;
  const lastVersionRef = useRef<string | null>(null);
  const checkingRef = useRef(false);
  const lastForcedRefreshAtRef = useRef(0);

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;

    let cancelled = false;

    const forceRefresh = () => {
      lastForcedRefreshAtRef.current = Date.now();
      refreshRef.current();
    };

    const checkVersion = async () => {
      if (
        cancelled ||
        document.visibilityState === 'hidden' ||
        checkingRef.current
      ) {
        return;
      }

      checkingRef.current = true;

      try {
        const result = await apiClient.get<LiveVersionResponse>(
          '/api/live/version',
        );

        if (cancelled) return;

        const version = result?.version ?? '';

        if (lastVersionRef.current === null) {
          lastVersionRef.current = version;
          return;
        }

        if (version !== lastVersionRef.current) {
          lastVersionRef.current = version;

          // A recent forced refresh already read the new data
          if (Date.now() - lastForcedRefreshAtRef.current > 2_000) {
            refreshRef.current();
          }
        }
      } catch {
        // A failed version check must never disturb the page
      } finally {
        checkingRef.current = false;
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        forceRefresh();
        void checkVersion();
      }
    };

    const handleFocus = () => {
      if (document.visibilityState !== 'hidden') {
        forceRefresh();
        void checkVersion();
      }
    };

    const handleDataChanged = () => {
      forceRefresh();
    };

    void checkVersion();

    const checkTimer = window.setInterval(() => {
      void checkVersion();
    }, checkIntervalMs);

    const fallbackTimer = window.setInterval(() => {
      if (document.visibilityState !== 'hidden') {
        forceRefresh();
      }
    }, FALLBACK_REFRESH_INTERVAL_MS);

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener(DATA_CHANGED_EVENT, handleDataChanged);

    return () => {
      cancelled = true;
      window.clearInterval(checkTimer);
      window.clearInterval(fallbackTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener(DATA_CHANGED_EVENT, handleDataChanged);
    };
  }, [checkIntervalMs, enabled]);
}
