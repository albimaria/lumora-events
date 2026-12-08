export type Theme = 'light' | 'dark';
export const THEME_STORAGE_KEY = 'lumora-theme';

/**
 * Runs in <head> before first paint so the page never flashes the wrong theme:
 * saved choice → otherwise the visitor's OS preference → otherwise dark.
 * Kept tiny and dependency-free on purpose (it is inlined into every page).
 */
export const themeInitScript = `(function(){try{var t=localStorage.getItem('${THEME_STORAGE_KEY}');if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: light)').matches?'light':'dark'}var r=document.documentElement;r.classList.remove('light','dark');r.classList.add(t);r.style.colorScheme=t}catch(e){document.documentElement.classList.add('dark')}})();`;

export function readTheme(): Theme {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('light') ? 'light' : 'dark';
}

export function applyTheme(next: Theme) {
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.classList.remove('light', 'dark');
  root.classList.add(next);
  root.style.colorScheme = next;
  try { localStorage.setItem(THEME_STORAGE_KEY, next); } catch { /* private mode: still switches for this visit */ }
  window.setTimeout(() => root.classList.remove('theme-switching'), 500);
  window.dispatchEvent(new CustomEvent('lumora-theme', { detail: next }));
}
