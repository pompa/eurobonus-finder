import type { MessageDescriptor } from '@lingui/core';
import type { Context } from 'hono';
import { createI18n, languages, localePath, sourceLocale } from './i18n';

const siteUrl = 'https://eurobonus.pompa.se';

/**
 * Title, description, canonical URL and the links to the translations of a page.
 * A Locale without a translation points to the page of its language.
 * @param search a query the page depends on, such as `?market=no`
 */
export function pageHead(
  c: Context,
  title: MessageDescriptor,
  description: MessageDescriptor,
  search = '',
) {
  const { language, messages, pathname } = c.get('shared');
  const i18n = createI18n(language, messages);
  const url = siteUrl + localePath(language, pathname) + search;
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
      ...languages.map((other) => ({
        rel: 'alternate',
        hreflang: other,
        href: siteUrl + localePath(other, pathname) + search,
      })),
      {
        rel: 'alternate',
        hreflang: 'x-default',
        href: siteUrl + localePath(sourceLocale, pathname) + search,
      },
    ],
  };
}
