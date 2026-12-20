import { msg } from '@lingui/core/macro';
import { I18nProvider } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { useMemo, type ReactNode } from 'react';
import { createI18n, localePath, locales } from '../src/i18n';
import '../src/site.css';

// Each language in its own words. The Norwegian Locale is `nb`; people look for "NO".
const languageNames = {
  en: { code: 'EN', name: 'English' },
  sv: { code: 'SV', name: 'Svenska' },
  nb: { code: 'NO', name: 'Norsk' },
  da: { code: 'DA', name: 'Dansk' },
  fi: { code: 'FI', name: 'Suomi' },
};

export default function Layout({ children }: { children: ReactNode }) {
  const { locale: currentLocale, language, messages, pathname } = useShared();
  const i18n = useMemo(() => createI18n(language, messages), [language, messages]);
  return (
    <I18nProvider i18n={i18n}>
      <header>
        <nav className="languages" aria-label={i18n._(msg`Language`)}>
          {locales.map((locale) => (
            <a
              key={locale}
              href={localePath(locale, pathname)}
              hrefLang={locale}
              lang={locale}
              title={languageNames[locale].name}
              aria-label={languageNames[locale].name}
              aria-current={locale === currentLocale ? 'page' : undefined}
            >
              {languageNames[locale].code}
            </a>
          ))}
        </nav>
      </header>
      {children}
      <footer>
        <a href={localePath(currentLocale, '/')}>EuroBonus Finder</a>
        <a href={localePath(currentLocale, '/partners/')}>
          <Trans>Partners</Trans>
        </a>
        <a href={localePath(currentLocale, '/privacy/')}>
          <Trans>Privacy</Trans>
        </a>
        <a href={localePath(currentLocale, '/disclaimer/')}>
          <Trans>Disclaimer</Trans>
        </a>
      </footer>
    </I18nProvider>
  );
}
