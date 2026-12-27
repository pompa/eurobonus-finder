import { Trans } from '@lingui/react/macro';
import { useShared } from '@void/react';
import { Hero } from '../../../src/Hero';
import { localePath } from '../../../src/i18n';
import { CheckIcon, DownloadIcon } from '../../../src/icons';
import {
  appStoreUrl,
  chromeExtensionUrl,
  testFlightAppUrl,
  testFlightUrl,
} from '../../../src/links';
import { AppStoreIcon, TestFlightIcon } from '../../../src/storeIcons';
import { Card, CardActions, LinkButton } from '../../../src/ui';
import { minimumIos } from '../../../src/verify/platform';

export default function DownloadsPage() {
  const { locale } = useShared();
  return (
    <main>
      <Hero title={<Trans>Downloads</Trans>}>
        <p>
          <Trans>EuroBonus Finder is free, for iPhone, iPad and Mac.</Trans>
        </p>
      </Hero>

      <Card
        className="highlight no-app-store-only"
        title={<Trans>Open this page on your iPhone, iPad or Mac</Trans>}
      >
        <p>
          <Trans>
            EuroBonus Finder is a Safari extension for iPhone, iPad and Mac. The App Store and
            TestFlight links below install it on those devices only.
          </Trans>
        </p>
      </Card>

      <div className="features">
        <Card icon={<AppStoreIcon />} title={<Trans>App Store</Trans>} className="app-store-card">
          <p>
            <Trans>The released version, for everyone. Updates arrive by themselves.</Trans>
          </p>
          <CardActions>
            <LinkButton variant="primary" href={appStoreUrl}>
              <DownloadIcon />
              <Trans>Get the app</Trans>
            </LinkButton>
          </CardActions>
        </Card>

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
      </div>

      <Card title={<Trans>Where it runs</Trans>}>
        <ul className="availability">
          <li data-available="yes">
            <strong>iPhone, iPad</strong>
            <span>
              <Trans>Safari, iOS {minimumIos} or later</Trans>
            </span>
          </li>
          <li data-available="yes">
            <strong>Mac</strong>
            <span>
              <Trans>Safari, on a Mac with Apple silicon</Trans>
            </span>
          </li>
          <li data-available="no">
            <strong>Android</strong>
            <span>
              <Trans>Not available</Trans>
            </span>
          </li>
          <li data-available="other">
            <strong>
              <Trans>Chrome on a computer</Trans>
            </strong>
            <span>
              <Trans>
                Use SAS's own <a href={chromeExtensionUrl}>EuroBonus Finder for Chrome</a>
              </Trans>
            </span>
          </li>
        </ul>
      </Card>

      <Card title={<Trans>What you need</Trans>}>
        <ul className="checklist">
          <li>
            <CheckIcon />
            <Trans>
              An iPhone or iPad with iOS {minimumIos} or later, or a Mac with Apple silicon
            </Trans>
          </li>
          <li>
            <CheckIcon />
            <Trans>Safari: the extension doesn't run in other browsers</Trans>
          </li>
          <li>
            <CheckIcon />
            <Trans>A EuroBonus account, to log in via SAS when you shop</Trans>
          </li>
        </ul>
      </Card>

      <Card title={<Trans>After installing</Trans>}>
        <p>
          <Trans>
            Open the app: it walks you through turning on the extension. Then check it on the{' '}
            <a href={localePath(locale, '/verify/')}>Verify page</a>.
          </Trans>
        </p>
      </Card>
    </main>
  );
}
