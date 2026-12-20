import { I18nProvider } from '@lingui/react';
import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { useMemo, type ReactNode } from 'react';
import { createI18n, localePath } from '../src/i18n';
import { SiteHeader } from '../src/SiteHeader';
import '../src/extension.css';
import '../src/site.css';
import '../src/ui/ui.css';

export default function Layout({ children }: { children: ReactNode }) {
  const { locale, language, messages } = useShared();
  const i18n = useMemo(() => createI18n(language, messages), [language, messages]);
  const links = [
    { path: '/about/', label: <Trans>About</Trans> },
    { path: '/partners/', label: <Trans>Partners</Trans> },
    { path: '/downloads/', label: <Trans>Downloads</Trans> },
    { path: '/support/', label: <Trans>Support</Trans> },
    { path: '/privacy/', label: <Trans>Privacy</Trans> },
    { path: '/terms/', label: <Trans>Terms</Trans> },
  ];
  return (
    <I18nProvider i18n={i18n}>
      <div className="root">
        <SiteHeader />
        {children}
        <footer className="site-footer">
          <nav>
            {links.map(({ path, label }) => (
              <a key={path} href={localePath(locale, path)}>
                {label}
              </a>
            ))}
          </nav>
          <p>
            <Trans>
              EuroBonus Finder is an independent project, not affiliated with SAS or EuroBonus.
            </Trans>
          </p>
        </footer>
      </div>
    </I18nProvider>
  );
}
