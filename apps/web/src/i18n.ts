import { type Messages, setupI18n } from '@lingui/core';

/** Locales are language codes (`nb`, `da`), not Market codes (`no`, `dk`). `lingui.config.ts` reads this list. */
export const locales = ['en', 'sv', 'nb', 'da', 'fi'] as const;
export type Locale = (typeof locales)[number];
export const sourceLocale = 'en';

/** The Locales with a translation. A page in another Locale shows English. */
export const languages = ['en', 'sv', 'nb', 'da', 'fi'] as const;
export type Language = (typeof languages)[number];

export function isLocale(value: string): value is Locale {
  return locales.includes(value as Locale);
}

/** The language a Locale's pages are written in. */
export function pageLanguage(locale: Locale): Language {
  return languages.includes(locale as Language) ? (locale as Language) : sourceLocale;
}

// One chunk per language. `@lingui/vite-plugin` compiles each `.po` file when it is imported.
const catalogs = {
  en: () => import('./locales/en/messages.po'),
  sv: () => import('./locales/sv/messages.po'),
  nb: () => import('./locales/nb/messages.po'),
  da: () => import('./locales/da/messages.po'),
  fi: () => import('./locales/fi/messages.po'),
};

export async function loadMessages(language: Language) {
  const { messages } = await catalogs[language]();
  return messages;
}

/** One instance per render: the Worker serves many Locales at the same time, so a global `i18n` is not safe. */
export function createI18n(language: Language, messages: Messages) {
  return setupI18n({ locale: language, messages: { [language]: messages } });
}

/** `/privacy/` in Swedish is `/sv/privacy/`. English has no prefix. */
export function localePath(locale: Locale, pathname: string) {
  return locale === sourceLocale ? pathname : `/${locale}${pathname}`;
}
