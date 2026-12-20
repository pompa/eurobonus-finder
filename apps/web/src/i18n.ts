import { type I18n, type Messages, setupI18n } from '@lingui/core';

/** Locales are language codes (`nb`, `da`), not Market codes (`no`, `dk`). Keep in step with `lingui.config.ts`. */
export const locales = ['en', 'sv', 'nb', 'da', 'fi'] as const;
export type Locale = (typeof locales)[number];
export const sourceLocale: Locale = 'en';

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

// One chunk per Locale. `@lingui/vite-plugin` compiles each `.po` file when it is imported.
const catalogs: Record<Locale, () => Promise<{ messages: Messages }>> = {
  en: () => import('./locales/en/messages.po'),
  sv: () => import('./locales/sv/messages.po'),
  nb: () => import('./locales/nb/messages.po'),
  da: () => import('./locales/da/messages.po'),
  fi: () => import('./locales/fi/messages.po'),
};

export async function loadMessages(locale: Locale): Promise<Messages> {
  const { messages } = await catalogs[locale]();
  return messages;
}

/** One instance per render: the Worker serves many Locales at the same time, so a global `i18n` is not safe. */
export function createI18n(locale: Locale, messages: Messages): I18n {
  return setupI18n({ locale, messages: { [locale]: messages } });
}

/** `/privacy/` in Swedish is `/sv/privacy/`. English has no prefix. */
export function localePath(locale: Locale, page: string): string {
  return locale === sourceLocale ? page : `/${locale}${page}`;
}
