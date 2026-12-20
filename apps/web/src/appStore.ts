/**
 * Whether the App Store link can work here: on Apple devices only (iPhone, iPad, Mac, in any
 * browser). Elsewhere the page offers the Downloads page instead, which explains where the app runs.
 *
 * A script in the page head (`void.config.ts`) sets `<html data-app-store="yes|no">` before the
 * page paints, so the right button shows at once, with no flash and no per-browser cache. CSS
 * shows `.app-store-only` or `.no-app-store-only` by it.
 *
 * Try it from the web inspector: `document.documentElement.dataset.appStore = 'no'`.
 */
export const appStoreScript = `document.documentElement.dataset.appStore = /iPhone|iPad|iPod|Macintosh/.test(navigator.userAgent) ? 'yes' : 'no';`;
