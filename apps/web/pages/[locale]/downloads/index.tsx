import { Trans } from '@lingui/react/macro';
import { Hero } from '../../../src/Hero';
import { DownloadIcon } from '../../../src/icons';
import { appStoreUrl, testFlightAppUrl, testFlightUrl } from '../../../src/links';
import { AppStoreIcon, TestFlightIcon } from '../../../src/storeIcons';
import { Card, CardActions, LinkButton } from '../../../src/ui';

export default function DownloadsPage() {
  return (
    <main>
      <Hero title={<Trans>Downloads</Trans>} icon={<AppStoreIcon />}>
        <p>
          <Trans>EuroBonus Finder is free, for iPhone, iPad and Mac.</Trans>
        </p>
        <p className="hero-actions">
          <LinkButton variant="primary" size="large" href={appStoreUrl}>
            <DownloadIcon />
            <Trans>Download from App Store</Trans>
          </LinkButton>
        </p>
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
