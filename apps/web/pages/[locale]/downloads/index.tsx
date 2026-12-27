import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import { testFlightAppUrl, testFlightUrl } from '../../../src/links';
import { GetTheApp } from '../../../src/SiteHeader';
import { AppStoreIcon, TestFlightIcon } from '../../../src/storeIcons';
import { Card, CardActions, LinkButton } from '../../../src/ui';

export default function DownloadsPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title={<Trans>Downloads</Trans>}>
        <p>
          <Trans>EuroBonus Finder is free, for iPhone, iPad and Mac.</Trans>
        </p>
        <div className="download">
          <AppStoreIcon />
          <GetTheApp size="xl" />
          <a className="app-store-only" href={localePath(locale, '/platforms/')}>
            <Trans>Where it runs</Trans>
          </a>
        </div>
      </Hero>

      <Card icon={<TestFlightIcon />} title={<Trans>TestFlight beta</Trans>}>
        <p>
          <Trans>
            For testers: try new features before they are released, and tell us what breaks. Beta
            versions can have bugs.
          </Trans>
        </p>
        <ol className="compact-steps">
          <li>
            <Trans>
              Install <a href={testFlightAppUrl}>TestFlight</a> from the App Store.
            </Trans>
          </li>
          <li>
            <Trans>Open the invitation below on the same device.</Trans>
          </li>
          <li>
            <Trans>Tap Accept, then Install.</Trans>
          </li>
        </ol>
        <CardActions>
          <LinkButton variant="secondary" href={testFlightUrl}>
            <Trans>Join the beta</Trans>
          </LinkButton>
        </CardActions>
      </Card>
    </main>
  );
}
