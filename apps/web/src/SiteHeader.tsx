import { Trans, useLingui } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { type ReactNode, useState } from 'react';
import { localePath } from './i18n';
import { ArrowRightIcon, DownloadIcon } from './icons';
import { type ButtonSize, LinkButton, Sheet } from './ui';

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
    { path: '/features/', label: t`Features` },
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
          <GetTheApp size="small" short />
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

/** The main action across the site: it leads to the "Get app" page (downloads). */
export function GetTheApp({
  size,
  block,
  short,
}: {
  size?: ButtonSize;
  block?: boolean;
  /** "Get app" instead of "Get the app", where space is tight (the navigation). */
  short?: boolean;
}) {
  const { locale, pathname } = useShared();
  return (
    <LinkButton
      variant="primary"
      size={size}
      block={block}
      href={localePath(locale, '/downloads/')}
      aria-current={pathname.startsWith('/downloads/') ? 'page' : undefined}
    >
      <DownloadIcon />
      {short ? <Trans>Get app</Trans> : <Trans>Get the app</Trans>}
    </LinkButton>
  );
}

function MenuIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}
