'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { applyTheme, readTheme, type Theme } from '@/lib/theme';

function subscribe(cb: () => void) {
  window.addEventListener('lumora-theme', cb);
  // Follow the OS setting live, unless the visitor has made their own choice.
  const mq = window.matchMedia('(prefers-color-scheme: light)');
  const onOs = () => {
    try { if (localStorage.getItem('lumora-theme')) return; } catch { /* ignore */ }
    const t: Theme = mq.matches ? 'light' : 'dark';
    document.documentElement.classList.remove('light', 'dark');
    document.documentElement.classList.add(t);
    cb();
  };
  mq.addEventListener('change', onOs);
  return () => { window.removeEventListener('lumora-theme', cb); mq.removeEventListener('change', onOs); };
}

/** Current theme (server snapshot: dark) plus a toggle. */
export function useTheme() {
  const theme = useSyncExternalStore<Theme>(subscribe, readTheme, () => 'dark');
  const toggle = useCallback(() => applyTheme(readTheme() === 'dark' ? 'light' : 'dark'), []);
  return { theme, toggle, setTheme: applyTheme };
}
