import { useSyncExternalStore } from 'react';

export type Theme = 'light' | 'dark' | 'system';

// base.css turns data-theme into color-scheme, and every token is light-dark(): this is the whole switch.
const listeners = new Set<() => void>();
const dark = () => typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;

export function setTheme(theme: Theme) {
  const root = document.documentElement;
  if (theme === 'system') root.removeAttribute('data-theme');
  else root.dataset.theme = theme;
  for (const listener of listeners) listener();
}

/** The theme showing: the page's data-theme when it sets one, else the device's. */
export function shownTheme(): 'light' | 'dark' {
  const set = document.documentElement.dataset.theme;
  return set === 'light' || set === 'dark' ? set : dark() ? 'dark' : 'light';
}

export function useShownTheme() {
  return useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      const query = matchMedia('(prefers-color-scheme: dark)');
      query.addEventListener('change', listener);
      return () => {
        listeners.delete(listener);
        query.removeEventListener('change', listener);
      };
    },
    shownTheme,
    () => 'light' as const,
  );
}
