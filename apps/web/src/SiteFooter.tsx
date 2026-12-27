import { Trans, useLingui } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { localePath } from './i18n';
import { GitHubIcon, LinkedInIcon, MoonIcon, SunIcon, XIcon } from './icons';
import { gitHubUrl, linkedInUrl, xUrl } from './links';
import { toggleTheme } from './theme';
import { Button, LinkButton } from './ui';

export function SiteFooter() {
  const { t } = useLingui();
  const { locale } = useShared();
  const links = [
    { path: '/about/', label: <Trans>About</Trans> },
    { path: '/partners/', label: <Trans>Partners</Trans> },
    { path: '/downloads/', label: <Trans>Downloads</Trans> },
    { path: '/platforms/', label: <Trans>Where it runs</Trans> },
    { path: '/support/', label: <Trans>Support</Trans> },
    { path: '/privacy/', label: <Trans>Privacy</Trans> },
    { path: '/terms/', label: <Trans>Terms</Trans> },
  ];
  const social = [
    { name: 'GitHub', href: gitHubUrl, icon: <GitHubIcon /> },
    { name: 'X', href: xUrl, icon: <XIcon /> },
    { name: 'LinkedIn', href: linkedInUrl, icon: <LinkedInIcon /> },
  ];
  return (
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
      <div className="footer-icons">
        {social.map(({ name, href, icon }) => (
          <LinkButton key={name} className="btn-icon" href={href} aria-label={name}>
            {icon}
          </LinkButton>
        ))}
        <Button
          className="btn-icon theme-toggle"
          aria-label={t`Switch between light and dark mode`}
          onClick={toggleTheme}
        >
          {/* The theme the button switches to. */}
          <span className="light-only">
            <MoonIcon />
          </span>
          <span className="dark-only">
            <SunIcon />
          </span>
        </Button>
      </div>
    </footer>
  );
}
