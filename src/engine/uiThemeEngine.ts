export type UiTheme = 'light' | 'dark';

export const UI_THEME_STORAGE_KEY = 'catenglish_ui_theme_v1';

export const UI_THEME_META_COLORS: Record<UiTheme, string> = {
  light: '#f8faf9',
  dark: '#0b0d10',
};

export function isUiTheme(value: unknown): value is UiTheme {
  return value === 'light' || value === 'dark';
}

export function loadUiTheme(): UiTheme {
  if (typeof window === 'undefined') return 'light';
  try {
    const raw = window.localStorage.getItem(UI_THEME_STORAGE_KEY);
    return isUiTheme(raw) ? raw : 'light';
  } catch {
    return 'light';
  }
}

export function saveUiTheme(theme: UiTheme): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(UI_THEME_STORAGE_KEY, theme);
  } catch {
    // ignore storage failures (e.g., restricted browsing context)
  }
}

/**
 * Synchronously updates root class, data-theme, color-scheme, and theme-color meta tag.
 * Briefly suppresses CSS color transitions so switching Light <-> Dark is instant without lag.
 */
export function applyUiThemeToDocument(theme: UiTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  const isDark = theme === 'dark';

  root.setAttribute('data-theme-switching', 'true');
  root.classList.toggle('dark', isDark);
  root.dataset.theme = theme;
  root.style.colorScheme = theme;

  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) {
    metaTheme.setAttribute('content', UI_THEME_META_COLORS[theme]);
  }

  if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => {
        root.removeAttribute('data-theme-switching');
      });
    });
  } else {
    root.removeAttribute('data-theme-switching');
  }
}
