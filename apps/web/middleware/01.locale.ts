import type { Messages } from '@lingui/core';
import { defineMiddleware } from 'void';
import { isLocale, loadMessages, sourceLocale, type Locale } from '../src/i18n';

declare module 'void' {
  interface CloudContextVariables {
    /** `page` is the path without the Locale: `/privacy/`. */
    shared: { locale: Locale; messages: Messages; page: string };
  }
}

// The Locale comes from the first URL segment only. `routing.rewrites` in
// `void.config.ts` maps the English URLs without a prefix to `/en/…` before
// this middleware runs. There is no redirect on `Accept-Language`.
export default defineMiddleware(async (c, next) => {
  if (!c.isPageRequest()) return next();

  const [, segment = '', ...rest] = c.req.path.split('/');
  const locale = isLocale(segment) ? segment : sourceLocale;

  c.set('shared', { locale, messages: await loadMessages(locale), page: `/${rest.join('/')}` });
  c.set('headDefaults', { ...c.get('headDefaults'), htmlAttrs: { lang: locale } });

  // An unknown first segment is not found. The not-found page shows in English.
  if (!isLocale(segment)) return c.notFound();
  return next();
});
