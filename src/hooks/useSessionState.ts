// ============================================================
// useSessionState — persists component state to sessionStorage
// so that navigating away from a page and coming back keeps
// the previous state (selected target, filters, results, etc).
//
// - Survives SPA route changes AND full page reloads
// - Cleared automatically when the browser tab is closed
// ============================================================

import { useState, useEffect, useCallback, useRef } from 'react';

export function useSessionState<T>(key: string, initialValue: T): [T, React.Dispatch<React.SetStateAction<T>>] {
  const storageKey = `ui_${key}`;

  const [state, setState] = useState<T>(() => {
    try {
      const saved = sessionStorage.getItem(storageKey);
      if (saved !== null) return JSON.parse(saved) as T;
    } catch (e) {
      console.error(`Failed to restore session state "${key}":`, e);
    }
    return initialValue;
  });

  // Avoid writing on every render — only when the value actually changes
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    try {
      sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch (e) {
      console.error(`Failed to persist session state "${key}":`, e);
    }
  }, [storageKey, state]);

  return [state, setState];
}

export const clearSessionState = (key: string) => {
  try {
    sessionStorage.removeItem(`ui_${key}`);
  } catch {
    /* ignore */
  }
};

export default useSessionState;
