export type Theme = 'system' | 'light' | 'dark';
const KEY = 'abb-admin-theme';

/** Light unless the person chose otherwise ('system' follows the device's own light or dark setting). */
export function getTheme(): Theme {
  try {
    const v = localStorage.getItem(KEY);
    return v === 'dark' || v === 'system' ? v : 'light';
  } catch { return 'light'; }
}

export function applyTheme(t: Theme) {
  const root = document.documentElement;
  if (t === 'system') root.removeAttribute('data-theme'); else root.setAttribute('data-theme', t);
  try { localStorage.setItem(KEY, t); } catch { /* private mode: not remembered */ }
}
