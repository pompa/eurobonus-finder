import { setupI18n } from '@lingui/core';
import { I18nProvider } from '@lingui/react';
import { useShared } from '@void/react';
import { useMemo, type ReactNode } from 'react';

export default function Layout({ children }: { children: ReactNode }) {
  const { locale, messages } = useShared();
  // One instance per render tree: the Worker serves many Locales at the same time,
  // so a global `i18n` is not safe. The browser builds the same instance from the same props.
  const i18n = useMemo(
    () => setupI18n({ locale, messages: { [locale]: messages } }),
    [locale, messages],
  );
  return <I18nProvider i18n={i18n}>{children}</I18nProvider>;
}
