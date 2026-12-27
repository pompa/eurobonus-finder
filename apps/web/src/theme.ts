/**
 * The page's theme. It follows the system until the visitor picks the other one in the footer;
 * the choice stays in this browser (`localStorage`) and shows as `<html data-theme="light|dark">`.
 * Picking the system's own theme again forgets the choice.
 *
 * `color-scheme` in site.css does the rest: every colour is a `light-dark()` pair.
 */
const storageKey = 'theme';

/**
 * Runs in the page head (`void.config.ts`), before the page paints, so there is no flash. It
 * runs again when the browser brings a page back from memory (Back) and when another tab changes
 * the choice.
 */
export const themeScript = `{
  const applyTheme = () => {
    try {
      const theme = localStorage.getItem('${storageKey}');
      if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
      else delete document.documentElement.dataset.theme;
    } catch {}
  };
  applyTheme();
  addEventListener('pageshow', (event) => event.persisted && applyTheme());
  addEventListener('storage', applyTheme);
}`;

export function toggleTheme() {
  const { dataset } = document.documentElement;
  const system = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const next = (dataset.theme ?? system) === 'dark' ? 'light' : 'dark';
  if (next === system) delete dataset.theme;
  else dataset.theme = next;
  try {
    if (next === system) localStorage.removeItem(storageKey);
    else localStorage.setItem(storageKey, next);
  } catch {
    // Storage is blocked: the choice lasts until the next page.
  }
}
