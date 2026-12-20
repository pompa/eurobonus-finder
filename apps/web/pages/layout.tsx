import { I18nProvider } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { useMemo, type ReactNode } from 'react';
import { createI18n, localePath, locales } from '../src/i18n';
import '../src/site.css';

// The Norwegian Locale is `nb`; people look for "NO".
const labels = { en: 'EN', sv: 'SV', nb: 'NO', da: 'DA', fi: 'FI' };

export default function Layout({ children }: { children: ReactNode }) {
  const { locale, messages, page } = useShared();
  const i18n = useMemo(() => createI18n(locale, messages), [locale, messages]);
  return (
    <I18nProvider i18n={i18n}>
      <nav className="lang-switch" aria-label="Language">
        {locales.map((other) => (
          <a
            key={other}
            href={localePath(other, page)}
            hrefLang={other}
            aria-current={other === locale ? 'page' : undefined}
          >
            {labels[other]}
          </a>
        ))}
      </nav>
      {children}
      <footer>
        <a href={localePath(locale, '/')}>EuroBonus Finder</a>
        <a href={localePath(locale, '/partners/')}>
          <Trans>Partners</Trans>
        </a>
        <a href={localePath(locale, '/privacy/')}>
          <Trans>Privacy</Trans>
        </a>
        <a href={localePath(locale, '/disclaimer/')}>
          <Trans>Disclaimer</Trans>
        </a>
      </footer>
    </I18nProvider>
  );
}
