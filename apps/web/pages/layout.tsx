import { I18nProvider } from '@lingui/react';
import { useShared } from '@void/react';
import { useMemo, type ReactNode } from 'react';
import { createI18n } from '../src/i18n';
import { SiteFooter } from '../src/SiteFooter';
import { SiteHeader } from '../src/SiteHeader';
import '../src/extension.css';
import '../src/site.css';
import '../src/ui/ui.css';
import '../src/features/features.css';

export default function Layout({ children }: { children: ReactNode }) {
  const { language, messages } = useShared();
  const i18n = useMemo(() => createI18n(language, messages), [language, messages]);
  return (
    <I18nProvider i18n={i18n}>
      <div className="root">
        <SiteHeader />
        {children}
        <SiteFooter />
      </div>
    </I18nProvider>
  );
}
