'use client';

import { useEffect, useRef } from 'react';

export const DASHBOARD_REFRESH_INTERVAL_MS = 30_000;
export const DATA_CHANGED_EVENT = 'medorch:data-changed';

/**
 * Keeps a view aligned with the server: refreshes on an interval while the
 * tab is visible, when the tab regains focus, and after a local data change.
 */
export function useAutoRefresh(
  refresh: () => void,
  options?: { intervalMs?: number; enabled?: boolean },
) {
  const refreshRef = useRef(refresh);
  const enabled = options?.enabled ?? true;
  const intervalMs = options?.intervalMs ?? DASHBOARD_REFRESH_INTERVAL_MS;

  useEffect(() => {
    refreshRef.current = refresh;
  }, [refresh]);

  useEffect(() => {
    if (!enabled) return;

    const runIfVisible = () => {
      if (document.visibilityState === 'hidden') return;
      refreshRef.current();
    };

    const timer = window.setInterval(runIfVisible, intervalMs);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        refreshRef.current();
      }
    };
    const handleFocus = () => {
      runIfVisible();
    };
    const handleDataChanged = () => {
      runIfVisible();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('focus', handleFocus);
    window.addEventListener(DATA_CHANGED_EVENT, handleDataChanged);

    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('focus', handleFocus);
      window.removeEventListener(DATA_CHANGED_EVENT, handleDataChanged);
    };
  }, [enabled, intervalMs]);
}
