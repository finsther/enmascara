const STORAGE_KEY = 'starlight-theme';
const TOGGLE_SELECTOR = '[data-theme-toggle]';
const LIGHT_SCHEME = '(prefers-color-scheme: light)';
const PRESSED_ATTRIBUTE = 'aria-pressed';

type Theme = 'light' | 'dark';

function systemTheme(): Theme {
  return matchMedia(LIGHT_SCHEME).matches ? 'light' : 'dark';
}

function storedTheme(): Theme | undefined {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored === 'light' || stored === 'dark' ? stored : undefined;
  } catch {
    return undefined;
  }
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

function showTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme;
  for (const toggle of document.querySelectorAll(TOGGLE_SELECTOR)) {
    toggle.setAttribute(PRESSED_ATTRIBUTE, String(theme === 'dark'));
  }
}

function chooseTheme(theme: Theme): void {
  showTheme(theme);
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    return;
  }
}

function followSystemUntilChosen(): void {
  if (storedTheme() === undefined) {
    showTheme(systemTheme());
  }
}

for (const toggle of document.querySelectorAll(TOGGLE_SELECTOR)) {
  toggle.addEventListener('click', () =>
    chooseTheme(currentTheme() === 'dark' ? 'light' : 'dark'),
  );
}
matchMedia(LIGHT_SCHEME).addEventListener('change', followSystemUntilChosen);
showTheme(storedTheme() ?? currentTheme());
