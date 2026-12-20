import type { MessageDescriptor } from '@lingui/core';
import type { Context } from 'hono';
import { createI18n, localePath, locales } from './i18n';

const SITE = 'https://eurobonus.pompa.se';

/** Title, description, canonical URL and the links to the other Locales of a page. */
export function pageHead(c: Context, title: MessageDescriptor, description: MessageDescriptor) {
  const { locale, messages, page } = c.get('shared');
  const i18n = createI18n(locale, messages);
  const url = SITE + localePath(locale, page);
  return {
    title: i18n._(title),
    meta: [
      { name: 'description', content: i18n._(description) },
      { property: 'og:title', content: i18n._(title) },
      { property: 'og:description', content: i18n._(description) },
      { property: 'og:url', content: url },
    ],
    link: [
      { rel: 'canonical', href: url },
      ...locales.map((other) => ({
        rel: 'alternate',
        hreflang: other,
        href: SITE + localePath(other, page),
      })),
    ],
  };
}
