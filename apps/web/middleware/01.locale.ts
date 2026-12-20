import type { Messages } from '@lingui/core';
import { defineMiddleware } from 'void';
import {
  type Language,
  type Locale,
  isLocale,
  loadMessages,
  pageLanguage,
  sourceLocale,
} from '../src/i18n';

declare module 'void' {
  interface CloudContextVariables {
    shared: {
      /** From the first URL segment. */
      locale: Locale;
      /** The language the page shows: the Locale, or English when it has no translation. */
      language: Language;
      messages: Messages;
      /** The path without the Locale: `/privacy/`. */
      pathname: string;
    };
  }
}

// The Locale comes from the first URL segment only. `routing.rewrites` in
// `void.config.ts` maps the English URLs without a prefix to `/en/…` before
// this middleware runs. There is no redirect on `Accept-Language`.
export default defineMiddleware(async (c, next) => {
  if (!c.isPageRequest()) return next();

  const [, segment = '', ...rest] = c.req.path.split('/');
  const found = isLocale(segment);
  const locale = found ? segment : sourceLocale;
  const language = pageLanguage(locale);

  c.set('shared', {
    locale,
    language,
    messages: await loadMessages(language),
    // The not-found page links to the start page of each Locale.
    pathname: found ? `/${rest.join('/')}` : '/',
  });
  c.set('headDefaults', { ...c.get('headDefaults'), htmlAttrs: { lang: language } });

  return found ? next() : c.notFound();
});
