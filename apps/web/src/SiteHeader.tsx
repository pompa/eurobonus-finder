import { Trans, useLingui } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { type ReactNode, useState } from 'react';
import { type Locale, localePath, locales } from './i18n';
import { ArrowRightIcon, DownloadIcon, GlobeIcon } from './icons';
import { appStoreUrl } from './links';
import { type ButtonSize, LinkButton, Select, Separator, Sheet } from './ui';

// Each language in its own words. The Norwegian Locale is `nb`; people look for "NO".
const languageNames: Record<Locale, { code: string; name: string }> = {
  en: { code: 'EN', name: 'English' },
  sv: { code: 'SV', name: 'Svenska' },
  nb: { code: 'NO', name: 'Norsk' },
  da: { code: 'DA', name: 'Dansk' },
  fi: { code: 'FI', name: 'Suomi' },
};

/**
 * The navigation banner. Wide: the links in a row. Narrow: a menu button that opens a bottom
 * sheet. The header is a size container, so the switch follows the space the header has
 * (`@container site-header` in site.css), not the window.
 */
export function SiteHeader() {
  const { t } = useLingui();
  const { locale, pathname } = useShared();
  const [menuOpen, setMenuOpen] = useState(false);
  const links = [
    { path: '/downloads/', label: t`Downloads` },
    { path: '/support/', label: t`Support` },
    { path: '/about/', label: t`About` },
  ];
  const current = (path: string) => (pathname.startsWith(path) ? 'page' : undefined);

  return (
    <header className="site-header">
      <div className="site-header-bar">
        <a className="brand" href={localePath(locale, '/')}>
          <img className="eb-icon" src="/icon-64.png" width="32" height="32" alt="" />
          <span>EuroBonus Finder</span>
        </a>

        <nav className="site-nav" aria-label={t`Main`}>
          {links.map(({ path, label }) => (
            <a key={path} href={localePath(locale, path)} aria-current={current(path)}>
              {label}
            </a>
          ))}
        </nav>

        <div className="site-actions">
          <LocaleSelect className="wide-only" />
          <GetTheApp size="small" hideElsewhere short />
          <Sheet
            open={menuOpen}
            onOpenChange={setMenuOpen}
            title={<Trans>Menu</Trans>}
            closeLabel={t`Close`}
            trigger={
              <button
                type="button"
                className="btn btn-secondary btn-icon menu-trigger"
                aria-label={t`Menu`}
              >
                <MenuIcon />
              </button>
            }
          >
            <nav className="sheet-nav" aria-label={t`Main`}>
              <SheetLink href={localePath(locale, '/')} current={pathname === '/'}>
                <Trans>Home</Trans>
              </SheetLink>
              {links.map(({ path, label }) => (
                <SheetLink key={path} href={localePath(locale, path)} current={!!current(path)}>
                  {label}
                </SheetLink>
              ))}
            </nav>
            <div className="sheet-row">
              <span>
                <Trans>Language</Trans>
              </span>
              <LocaleSelect />
            </div>
            <Separator />
            <GetTheApp size="large" block short />
          </Sheet>
        </div>
      </div>
    </header>
  );
}

function SheetLink({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: ReactNode;
}) {
  return (
    <a href={href} aria-current={current ? 'page' : undefined}>
      <span>{children}</span>
      <ArrowRightIcon />
    </a>
  );
}

/**
 * The App Store button where the App Store link works (Apple devices); elsewhere, a link to the
 * Downloads page. Both are in the page; `data-app-store` on `<html>` shows one (src/appStore.ts).
 */
export function GetTheApp({
  size,
  block,
  hideElsewhere,
  short,
}: {
  size?: ButtonSize;
  block?: boolean;
  /** Show nothing where the App Store can't help, instead of that link. */
  hideElsewhere?: boolean;
  /** "Download" instead of "Get the app", where space is tight (the header). */
  short?: boolean;
}) {
  const { locale } = useShared();
  return (
    <>
      <LinkButton
        variant="primary"
        size={size}
        block={block}
        className="app-store-only"
        href={appStoreUrl}
      >
        <DownloadIcon />
        {short ? <Trans>Download</Trans> : <Trans>Get the app</Trans>}
      </LinkButton>
      {!hideElsewhere && (
        <LinkButton
          variant="primary"
          size={size}
          block={block}
          className="no-app-store-only"
          href={localePath(locale, '/downloads/')}
        >
          {short ? <Trans>Download</Trans> : <Trans>Get the app</Trans>}
        </LinkButton>
      )}
    </>
  );
}

/** Opens the same page in another Locale. The page's `hreflang` links do the same for search engines. */
function LocaleSelect({ className }: { className?: string }) {
  const { t } = useLingui();
  const { locale, pathname } = useShared();
  return (
    <Select
      className={className}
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

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
