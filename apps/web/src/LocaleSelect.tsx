import { useLingui } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { type Locale, localePath, locales } from './i18n';
import { GlobeIcon } from './icons';
import { Select } from './ui';

// Each language in its own words. The Norwegian Locale is `nb`; people look for "NO".
const languageNames: Record<Locale, { code: string; name: string }> = {
  en: { code: 'EN', name: 'English' },
  sv: { code: 'SV', name: 'Svenska' },
  nb: { code: 'NO', name: 'Norsk' },
  da: { code: 'DA', name: 'Dansk' },
  fi: { code: 'FI', name: 'Suomi' },
};

/** Opens the same page in another Locale. The page's `hreflang` links do the same for search engines. */
export function LocaleSelect() {
  const { t } = useLingui();
  const { locale, pathname } = useShared();
  return (
    <Select
      label={t`Language`}
      icon={<GlobeIcon />}
      value={locale}
      items={locales.map((value) => ({
        value,
        label: languageNames[value].name,
        short: languageNames[value].code,
        lang: value,
      }))}
      onValueChange={(next) => {
        location.href = localePath(next, pathname) + location.search;
      }}
    />
  );
}
